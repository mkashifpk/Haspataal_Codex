import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { _electron as electron } from 'playwright';
import { terminalPage } from './terminal-page.mjs';

export const root = path.resolve(import.meta.dirname, '..');
export const terminalUrl = 'app://terminal/index.html';
export const navigation = 'nav[aria-label="Main navigation"]';

export function within(ms, label, work) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${typeof label === 'function' ? label() : label} exceeded ${ms} ms`)), ms);
  });
  return Promise.race([Promise.resolve().then(work), timeout]).finally(() => clearTimeout(timer));
}

async function installMainGuards(app, profile) {
  await app.evaluate(({ app: nativeApp, BrowserWindow, dialog }, expectedProfile) => {
    if (nativeApp.isPackaged || nativeApp.getPath('userData') !== expectedProfile) {
      throw new Error('Stress testing requires the isolated unpackaged DEV profile');
    }
    const state = globalThis.stressTest = { failure: null, login: true, logout: false, blockedWrites: 0 };
    process.on('uncaughtExceptionMonitor', error => { state.failure ??= `Main exception: ${error.message}`; });
    nativeApp.on('render-process-gone', (_, contents, details) => {
      if (contents.getURL().startsWith('app://terminal/') && details.reason !== 'clean-exit') {
        state.failure ??= `Renderer exited: ${details.reason} (${details.exitCode})`;
      }
    });

    // The native transport uses Node HTTP(S), outside of Playwright request routing.
    // Use a transport failure for blocked writes. All permitted traffic remains real.
    for (const protocol of ['node:http', 'node:https']) {
      const transport = process.getBuiltinModule(protocol);
      const request = transport.request;
      transport.request = function (target, optionsOrCallback, callback) {
        const options = target instanceof URL || typeof target === 'string' ? optionsOrCallback : target;
        const pathname = target instanceof URL || typeof target === 'string'
          ? new URL(target).pathname : options?.path?.split('?')[0];
        const method = String(options?.method ?? 'GET').toUpperCase();
        const authentication = method === 'POST' && (
          pathname === '/api/v1/auth/refresh' ||
          (state.login && pathname === '/api/v1/auth/login') ||
          (state.logout && pathname === '/api/v1/auth/logout')
        );
        if (Object.keys(options?.headers ?? {}).some(name => name.toLowerCase() === 'x-haspataal-review')) {
          state.failure ??= 'Unexpected DEV Review header';
          throw new Error(state.failure);
        }
        if (!['GET', 'HEAD', 'OPTIONS'].includes(method) && !authentication) {
          state.blockedWrites++;
          throw new Error('Stress test blocked a shared DEV mutation');
        }
        return request.apply(this, arguments);
      };
    }

    // Cancel OS-level file and print dialogs so they cannot operate on the host.
    dialog.showOpenDialog = async () => ({ canceled: true, filePaths: [] });
    dialog.showSaveDialog = async () => ({ canceled: true, filePath: undefined });
    const sessions = new Set();
    function cancelDownload(event) { event.preventDefault(); }
    function watchContents(contents) {
      if (!sessions.has(contents.session)) {
        sessions.add(contents.session);
        contents.session.on('will-download', cancelDownload);
      }
      contents.setBackgroundThrottling(false);
      contents.on('unresponsive', () => {
        if (contents.getURL().startsWith('app://terminal/')) state.failure ??= 'Electron reported an unresponsive terminal renderer';
      });
      contents.print = (_, done) => done?.(false, 'Print canceled by the stress test');
    }
    for (const win of BrowserWindow.getAllWindows()) watchContents(win.webContents);
    nativeApp.on('web-contents-created', (_, contents) => watchContents(contents));
    nativeApp.on('browser-window-created', (_, win) => {
      win.webContents.on('did-finish-load', () => {
        if (win.webContents.getURL().split('#')[0] === 'app://terminal/index.html') win.showInactive();
      });
    });
  }, profile);
}

function watchApp(app, fail) {
  const context = app.context();
  context.on('console', message => {
    if (message.type() === 'error') fail(`Renderer console error: ${message.text()}`);
  });
  context.on('weberror', event => {
    const url = event.page()?.url() ?? '';
    const source = url.startsWith('app://terminal/') ? 'terminal' : url.split(':', 1)[0] || 'unknown';
    const error = event.error();
    const location = error.stack?.split('\n').slice(1, 4).filter(frame => !frame.includes('data:') && !frame.includes('blob:')).join('\n');
    fail(`Uncaught renderer exception (${source}): ${error.message}${location ? `\n${location}` : ''}`);
  });
  const watch = page => {
    page.on('crash', () => fail('Renderer crashed'));
    page.on('filechooser', () => {}); // Intercept Chromium's native file picker.
  };
  for (const page of context.pages()) watch(page);
  context.on('page', watch);
  app.on('close', () => fail('Electron main process disconnected'));
  app.process().on('exit', (code, signal) => fail(`Electron main process exited (${code ?? signal})`));
  app.process().on('error', error => fail(`Electron process error: ${error.message}`));
  return context.addInitScript(() => {
    window.addEventListener('unhandledrejection', event => {
      console.error('Unhandled renderer rejection', event.reason);
    });
  });
}

export function devSetup() {
  const accounts = JSON.parse(process.env.HASPATAAL_QA_ACCOUNTS ?? '[]');
  const configuration = process.env.HASPATAAL_QA_DEV_CONFIG;
  assert(configuration && Array.isArray(accounts) && accounts.length && accounts.every(account =>
    /^demo\.[a-z0-9_]+$/i.test(account?.username) && typeof account.password === 'string' && account.password),
  'Set HASPATAAL_QA_DEV_CONFIG and HASPATAAL_QA_ACCOUNTS to authorized synthetic DEV provisioning and demo credentials');
  return { accounts, configuration: path.resolve(configuration) };
}

export function redactError(value, accounts) {
  return accounts.reduce((message, account) => message.replaceAll(account.password, '[redacted]'), String(value))
    .replace(/Bearer\s+\S+|eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/gi, '[redacted]');
}

export async function openTerminal(runDir, configuration, fail) {
  const profile = path.join(runDir, 'profile');
  const programData = path.join(runDir, 'no-machine-provisioning');
  await Promise.all([access(configuration), access(path.join(root, 'dist', 'index.html'))]);
  const provision = await createRequire(import.meta.url)('../electron/provisioning.cjs').selectConfiguration({ programData });
  assert(provision?.source !== 'policy', 'Managed terminal policy overrides the isolated DEV provisioning');
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) =>
    !/^(electron_run_as_node|programdata|haspataal_(qa_.*|dev_config|test|test_data))$/i.test(key)));
  Object.assign(env, { HASPATAAL_TEST: '1', HASPATAAL_TEST_DATA: profile,
    HASPATAAL_DEV_CONFIG: configuration, ProgramData: programData });
  const app = await electron.launch({ args: ['.'], cwd: root, env, timeout: 35_000 });
  try {
    await within(65_000, 'Terminal initialization', async () => {
      await watchApp(app, fail);
      await installMainGuards(app, profile);
    });
    const launcher = await terminalPage(app);
    await launcher.reload({ waitUntil: 'domcontentloaded' });
    return { app, launcher };
  } catch (error) {
    await closeTerminal(app);
    throw error;
  }
}

export async function signInCredentials(app, launcher, account) {
  await app.evaluate(() => { globalThis.stressTest.login = true; });
  try {
    await launcher.getByText('Hospital server ready.', { exact: true }).waitFor({ timeout: 60_000 });
    await launcher.getByLabel('Username', { exact: true }).fill(account.username);
    await launcher.getByLabel('Password', { exact: true }).fill(account.password);
    await launcher.locator('button[data-help="login.credentials"]').click();
    await launcher.getByLabel('Username', { exact: true }).waitFor({ state: 'hidden', timeout: 60_000 });
  } finally {
    await app.evaluate(() => { globalThis.stressTest.login = false; });
  }
}

export async function signOut(app, launcher) {
  await app.evaluate(() => { globalThis.stressTest.logout = true; });
  try {
    return await launcher.evaluate(async () => {
      const state = await window.terminal.call('state');
      if (state.ok && !state.data?.user) return true;
      return (await window.terminal.call('logout', { all: false })).ok === true;
    });
  } finally {
    await app.evaluate(() => { globalThis.stressTest.logout = false; });
  }
}

export async function closeTerminal(app) {
  try { await within(5_000, 'Electron close', () => app.close()); }
  catch { app.process().kill(); }
}
