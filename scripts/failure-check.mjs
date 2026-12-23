import assert from 'node:assert/strict';
import { execFile, spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { promisify } from 'node:util';
import { _electron as electron } from 'playwright';
import { expect } from 'playwright/test';
import {
  root, terminalUrl, navigation, within, openTerminal,
  devSetup, redactError, signInCredentials,
} from './terminal-stress.mjs';

const { values } = parseArgs({ options: {
  local: { type: 'boolean' }, case: { type: 'string', multiple: true }, help: { type: 'boolean' },
} });
if (values.help) {
  console.log('npm run test:failures -- [--local] [--case <case-id>]');
  process.exit(0);
}
const localOnly = values.local;
const selected = new Set(values.case ?? []);
const output = path.join(root, 'artifacts', 'failure-qa');
await mkdir(output, { recursive: true });
const run = await mkdtemp(path.join(output, 'run-'));
const report = { cases: [] };
const require = createRequire(import.meta.url);
const provision = await require('../electron/provisioning.cjs').selectConfiguration({ programData: path.join(run, 'no-machine-policy') });
assert(provision?.source !== 'policy', 'Run fault injection on an unmanaged QA workstation');
const safeEnv = Object.fromEntries(Object.entries(process.env).filter(([key]) =>
  !/^(electron_run_as_node|programdata|haspataal_(qa_.*|dev_config|test|test_data)|PG[A-Z].*)$/i.test(key)));
const exec = promisify(execFile);
let accounts = [];
const save = () => writeFile(path.join(run, 'report.json'), JSON.stringify(report, null, 2) + '\n');
console.log(`Failure scenarios: ${run}`);

async function killTerminal(app) {
  const child = app.process();
  if (child.exitCode !== null || child.signalCode !== null) return;
  const exited = once(child, 'exit');
  if (process.platform === 'win32') await exec('taskkill.exe', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true });
  else assert(child.kill('SIGKILL'));
  await within(8_000, 'Forced Electron exit', () => exited);
}

async function closeTerminal(app) {
  try { await within(5_000, 'Electron close', () => app.close()); }
  catch { await killTerminal(app); }
}

async function scenario(id, work) {
  if (selected.size && !selected.has(id)) return;
  const dir = path.join(run, id);
  await mkdir(dir, { recursive: true });
  const item = { id, status: 'running', observations: {} };
  report.cases.push(item);
  await save();
  try {
    await work(dir, item.observations);
    item.status = 'passed';
  } catch (error) {
    item.status = 'failed';
    item.error = redactError(error.message, accounts);
  }
  console.log(`${item.status.toUpperCase()} ${id}${item.error ? ' — ' + item.error.split('\n')[0] : ''}`);
  await save();
}

async function offline(profile) {
  const app = await electron.launch({ cwd: root, args: ['.'], timeout: 25_000, env: {
    ...safeEnv, HASPATAAL_TEST: '1', HASPATAAL_TEST_DATA: profile, ProgramData: path.join(run, 'no-machine-policy'),
  } });
  const errors = [];
  app.process().stderr?.on('data', bytes => {
    if (/SyntaxError|JSON\.parse/i.test(String(bytes))) errors.push('JSON parse error in startup');
  });
  try {
    let page;
    await expect.poll(() => {
      page = app.windows().find(window => window.url().split('#')[0] === terminalUrl);
      return Boolean(page);
    }, { timeout: 12_000, message: 'Terminal window did not open' }).toBe(true);
    await page.getByRole('heading', { name: /Connect to your hospital/ }).waitFor({ timeout: 10_000 });
    assert.equal(await app.evaluate(({ app }) => app.getPath('userData')), profile);
    return { app, page };
  } catch (error) {
    await closeTerminal(app);
    if (errors.length) throw new Error(errors[0], { cause: error });
    throw error;
  }
}

const prefsFile = profile => path.join(profile, 'login-display.json');
const readPrefs = async profile => JSON.parse(await readFile(prefsFile(profile), 'utf8'));
const call = (page, action, args = {}) => page.evaluate(({ action, args }) => window.terminal.call(action, args), { action, args });
const prefs = (page, value) => call(page, 'prefs', value);
const head = { theme: 'Light', language: 'en', ui_scale_pct: 100 };

async function writeFault(app, details) {
  await app.evaluate(({ app: nativeApp }, { mode, marker, profile }) => {
    if (nativeApp.getPath('userData') !== profile) throw new Error('Unexpected fault profile');
    const fs = process.getBuiltinModule('node:fs');
    const path = process.getBuiltinModule('node:path');
    const target = path.join(profile, 'login-display.json');
    const write = fs.writeFileSync;
    fs.writeFileSync = function (file, data, ...rest) {
      if (file !== target) return write.call(this, file, data, ...rest);
      fs.writeFileSync = write;
      write.call(this, file, String(data).slice(0, 12));
      write(marker, 'partial write reached');
      if (mode === 'kill') Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 15_000);
      throw Object.assign(new Error('ENOSPC: no space left on device'), { code: 'ENOSPC' });
    };
  }, details);
}

await scenario('kill-during-local-save', async (dir, result) => {
  const profile = path.join(dir, 'profile');
  const original = await offline(profile);
  const marker = path.join(dir, 'partial.marker');
  let stopped = false;
  try {
    assert((await prefs(original.page, head)).ok);
    await writeFault(original.app, { mode: 'kill', marker, profile });
    void prefs(original.page, { ui_scale_pct: 130 }).catch(() => {});
    await expect.poll(() => readFile(marker, 'utf8').catch(() => ''), { timeout: 7_000 }).toBe('partial write reached');
    await killTerminal(original.app);
    stopped = true;
    result.killedAfterPartialWrite = true;
  } finally { if (!stopped) await closeTerminal(original.app); }
  result.lastCommittedPreferencesReadable = await readPrefs(profile).then(p => p.ui_scale_pct === 100, () => false);
  let restarted;
  try { restarted = await offline(profile); result.automaticRestart = true; }
  catch (error) { result.automaticRestart = false; result.startupError = error.message.split('\n')[0]; }
  finally { if (restarted) await closeTerminal(restarted.app); }
  if (!result.automaticRestart) {
    await writeFile(prefsFile(profile), JSON.stringify(head));
    const repaired = await offline(profile);
    result.restartAfterRestoringFixture = true;
    await closeTerminal(repaired.app);
  }
  assert(result.lastCommittedPreferencesReadable && result.automaticRestart, 'Interrupted preference save damaged the last committed file and prevented automatic restart');
});

await scenario('disk-full-during-local-save', async (dir, result) => {
  const profile = path.join(dir, 'profile');
  const { app, page } = await offline(profile);
  try {
    assert((await prefs(page, head)).ok);
    await writeFault(app, { mode: 'disk-full', marker: path.join(dir, 'partial.marker'), profile });
    const failed = await prefs(page, { ui_scale_pct: 130 });
    result.message = failed.error?.message;
    assert(!failed.ok && /ENOSPC|no space/i.test(result.message));
    result.previousFilePreserved = await readPrefs(profile).then(p => p.ui_scale_pct === 100, () => false);
    assert((await prefs(page, { ui_scale_pct: 130 })).ok);
    result.retrySaved = (await readPrefs(profile)).ui_scale_pct === 130;
    assert(result.previousFilePreserved && result.retrySaved, 'Disk-full failure returned an error and retry worked, but the prior file was damaged');
  } finally { await closeTerminal(app); }
});

await scenario('exclusive-file-lock', async (dir, result) => {
  if (process.platform !== 'win32') throw new Error('Windows exclusive sharing mode is required for this fixture');
  const profile = path.join(dir, 'profile');
  const { app, page } = await offline(profile);
  let holder;
  try {
    assert((await prefs(page, head)).ok);
    holder = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command',
      "$file=[IO.File]::Open($env:HASPATAAL_QA_LOCK_FILE,'Open','ReadWrite','None'); try { [Console]::WriteLine('LOCKED'); [void][Console]::ReadLine() } finally { $file.Dispose() }"],
    { windowsHide: true, env: { ...safeEnv, HASPATAAL_QA_LOCK_FILE: prefsFile(profile) } });
    const exited = once(holder, 'close');
    try {
      const [notice] = await within(10_000, 'Exclusive file lock', () => once(holder.stdout, 'data'));
      assert.match(String(notice), /LOCKED/);
      const failed = await prefs(page, { ui_scale_pct: 130 });
      result.message = failed.error?.message;
      assert(!failed.ok && /EBUSY|EPERM|EACCES|locked|denied|busy/i.test(result.message));
    } finally {
      holder.stdin.end('\n');
      try { await within(5_000, 'File unlock', () => exited); } catch { holder.kill(); }
    }
    result.previousFilePreserved = (await readPrefs(profile)).ui_scale_pct === 100;
    assert((await prefs(page, { ui_scale_pct: 130 })).ok);
    result.retrySaved = (await readPrefs(profile)).ui_scale_pct === 130;
    assert(result.previousFilePreserved && result.retrySaved);
  } finally { await closeTerminal(app); }
});

await scenario('two-instances-one-profile', async (dir, result) => {
  const profile = path.join(dir, 'profile');
  const first = await offline(profile);
  let second;
  try {
    assert((await prefs(first.page, head)).ok);
    second = await offline(profile);
    result.twoIndependentProcesses = first.app.process().pid !== second.app.process().pid;
    assert(result.twoIndependentProcesses);
    assert((await prefs(first.page, { ui_scale_pct: 130 })).ok);
    assert((await prefs(second.page, { theme: 'DarkHighContrast' })).ok);
    result.saved = await readPrefs(profile);
  } finally {
    if (second) await closeTerminal(second.app);
    await closeTerminal(first.app);
  }
  const restarted = await offline(profile);
  try {
    result.restartZoom = (await call(restarted.page, 'state')).data.prefs.ui_scale_pct;
    assert(result.saved.ui_scale_pct === 130 && result.saved.theme === 'DarkHighContrast',
      'Two instances sharing one profile lost the first instance’s saved zoom when the second saved its theme');
  } finally { await closeTerminal(restarted.app); }
});

async function liveFixture(dir, result, work) {
  const { accounts: configured, configuration } = devSetup();
  accounts = configured;
  const account = accounts.find(entry => entry.username === 'demo.reception');
  assert(account, 'Failure scenarios need the synthetic Reception demo account');
  const { app, launcher } = await openTerminal(dir, configuration, () => {});
  try {
    await signInCredentials(app, launcher, account);
    const registration = launcher.locator(navigation + ' [data-screen-target="registration"]');
    const retry = launcher.getByRole('button', { name: 'Retry loading workspace', exact: true });
    const reception = launcher.locator('.workspace-card').filter({ has: launcher.getByRole('heading', { name: /reception/i }) }).first();
    let retries = 0, picked = false;
    await expect.poll(async () => {
      if (await registration.isVisible()) return true;
      if (!picked && await reception.isVisible()) {
        picked = true;
        await reception.getByRole('button', { name: 'Open workspace →', exact: true }).click();
      } else if (retries < 2 && await retry.isVisible()) {
        retries++;
        await retry.click();
      }
      return false;
    }, { timeout: 45_000, intervals: [250, 500, 1000], message: 'Registration workspace did not become available' }).toBe(true);
    await registration.click();
    const name = launcher.getByLabel('Full name', { exact: true });
    const draft = 'Synthetic failure-verification draft';
    await name.fill(draft);
    await expect(name).toHaveValue(draft);
    result.draftEntered = true;
    await app.evaluate(() => {
      const net = process.getBuiltinModule('node:https');
      const request = net.request;
      const now = Date.now;
      const state = globalThis.qaFault = { network: false, renewal: false, expiryOffset: false, hits: 0 };
      Date.now = () => now() + (state.expiryOffset ? 86_400_000 : 0);
      net.request = function (url, options, callback) {
        if (url instanceof URL && (state.network || (state.renewal && url.pathname === '/api/v1/auth/refresh'))) {
          state.hits++;
          throw Object.assign(new Error('QA network interruption'), { code: 'ENETDOWN' });
        }
        return request.call(this, url, options, callback);
      };
    });
    await work({ app, page: launcher, account, name, draft });
  } finally {
    await app.evaluate(() => {
      if (globalThis.qaFault) Object.assign(globalThis.qaFault, { network: false, renewal: false, expiryOffset: false });
      globalThis.stressTest.logout = true;
    }).catch(() => {});
    try {
      const reply = await within(12_000, 'DEV sign-out', async () => {
        const state = await call(launcher, 'state');
        return state.ok && !state.data.user ? { ok: true } : call(launcher, 'logout', { all: false });
      });
      result.signedOut = reply.ok;
      if (!reply.ok) result.signOutError = redactError(reply.error?.code ?? 'not confirmed', accounts);
    } catch (error) { result.signOutError = redactError(error.message, accounts); }
    finally { await closeTerminal(app); }
  }
  assert(result.signedOut, 'Could not verify sign-out of the demo session');
}

if (!localOnly) {
  await scenario('network-interrupted-with-draft', async (dir, result) => liveFixture(dir, result, async ({ app, page, name, draft }) => {
    await app.evaluate(() => { globalThis.qaFault.network = true; });
    const read = await call(page, 'api', { method: 'GET', path: '/auth/me' });
    assert(!read.ok);
    await page.getByText('Server unreachable — retrying.', { exact: false }).waitFor({ timeout: 15_000 });
    await expect(name).toHaveValue(draft);
    result.draftPreservedOffline = true;
    await app.evaluate(() => { globalThis.qaFault.network = false; });
    assert((await call(page, 'api', { method: 'GET', path: '/auth/me' })).ok);
    await expect(page.locator('.offline-banner')).toBeHidden();
    await expect(name).toHaveValue(draft);
    result.draftPreservedAfterReconnect = true;
  }));
  await scenario('expired-session-renewal-interrupted', async (dir, result) => liveFixture(dir, result, async ({ app, page, account, name, draft }) => {
    await app.evaluate(() => Object.assign(globalThis.qaFault, { expiryOffset: true, renewal: true }));
    const read = await call(page, 'api', { method: 'GET', path: '/auth/me' });
    assert(!read.ok);
    const dialog = page.getByRole('dialog', { name: 'Confirm your session' });
    await dialog.getByText(/unsaved input is preserved/i).waitFor({ timeout: 15_000 });
    result.recoveryPromptDisplayed = true;
    await expect(name).toHaveValue(draft);
    result.draftPreservedWhilePromptOpen = true;
    await app.evaluate(() => {
      Object.assign(globalThis.qaFault, { expiryOffset: false, renewal: false });
      globalThis.stressTest.login = true;
    });
    await dialog.getByLabel('Password').fill(account.password);
    await dialog.getByRole('button', { name: 'Confirm your session' }).click({ timeout: 30_000 });
    await expect(dialog).toBeHidden({ timeout: 20_000 });
    result.reauthenticationCompleted = true;
    await name.waitFor({ timeout: 30_000 });
    result.draftPresentAfterReload = (await name.inputValue()) === draft;
    assert(result.draftPresentAfterReload, 'Reauthentication completed, but the reloaded registration form lost its unsaved draft');
    result.draftPreservedAfterReauthentication = true;
  }));
}

assert(report.cases.length > 0, 'No matching failure case in the selected scope');

report.outsideScope = ['Direct PostgreSQL file corruption/locking', 'Interrupted genuine clinical save and definitive server token revocation'];
if (localOnly) report.outsideScope.push('DEV network and renewal fault cases');
await save();
console.log(`Fault evidence: ${path.join(run, 'report.json')}`);
if (report.cases.some(item => item.status !== 'passed')) process.exitCode = 1;
