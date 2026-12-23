import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { _electron as electron } from 'playwright';
import { expect } from 'playwright/test';
import { terminalPage } from './terminal-page.mjs';

const root = path.resolve(import.meta.dirname, '..');
const output = path.join(root, 'artifacts', 'electron-qa');
const run = new Date().toISOString().replace(/[:.]/g, '-');
const report = { run, results: [], coverage: { mode: 'offline', screens: [], blocked: [] } };
const catalogue = JSON.parse(await fs.readFile(path.join(root, 'src', 'foundation-catalogue.json'), 'utf8'));
const visited = new Set();
const require = createRequire(import.meta.url);
const update = process.argv.includes('--update-baselines');
const signedInOnly = process.argv.includes('--signed-in-only');
const oncePerRoute = process.argv.includes('--once-per-route');
const requestedRoutes = new Set(JSON.parse(process.env.HASPATAAL_QA_ONLY_ROUTES ?? '[]'));
const covered = new Set(JSON.parse(process.env.HASPATAAL_QA_COVERED_ROUTES ?? '[]'));
const authenticated = process.argv.includes('--synthetic-dev');
const config = process.env.HASPATAAL_QA_DEV_CONFIG;
const accounts = authenticated
  ? JSON.parse(process.env.HASPATAAL_QA_ACCOUNTS ?? '[]') : [];
if (authenticated && (!config || !Array.isArray(accounts) || !accounts.length ||
    accounts.some(a => !/^demo\.[a-z0-9_]+$/i.test(a?.username) ||
      typeof a.password !== 'string' || !a.password))) {
  throw new Error('Synthetic DEV requires HASPATAAL_QA_DEV_CONFIG and HASPATAAL_QA_ACCOUNTS; see docs/ELECTRON_QA.md');
}
const sizes = [[1024, 700], [1366, 768], [1920, 1080], 'maximized'];
let profiles = 0;
const slug = v => v.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'screen';
const runOutput = path.join(output, run);
await fs.mkdir(runOutput, { recursive: true });
const progressFile = path.join(runOutput, 'progress.json');
const progress = () => writeFileSync(progressFile, JSON.stringify({ ...report, visitedRoutes: [...visited] }, null, 2));
progress();
console.log('QA run directory: ' + runOutput);
await fs.access(path.join(root, 'dist', 'index.html'));
if (authenticated) await fs.access(path.resolve(config));
const provision = await require('../electron/provisioning.cjs').selectConfiguration({
  programData: path.join(output, run, 'no-machine-provisioning'),
});
if (provision?.source === 'policy') {
  throw new Error('Managed terminal policy overrides the isolated profile. Run this suite on an unmanaged QA workstation.');
}
const snapshotExpect = expect.configure({ timeout: 6000 });
const redact = value => accounts.reduce((message, account) =>
  message.replaceAll(account.password, '[redacted]'), String(value));

async function against(profile, dev, fn) {
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) =>
    !/^(electron_run_as_node|programdata|haspataal_dev_config|haspataal_qa_dev_config|haspataal_qa_accounts|haspataal_test_data|haspataal_test)$/i.test(key)));
  Object.assign(env, {
    HASPATAAL_TEST: '1',
    HASPATAAL_TEST_DATA: profile,
    ProgramData: path.join(profile, 'unprovisioned-machine'),
  });
  if (dev) env.HASPATAAL_DEV_CONFIG = path.resolve(config);
  const app = await electron.launch({ args: ['.'], cwd: root, env, timeout: 35000 });
  const logs = [];
  const ctx = app.context();
  ctx.on('console', message => {
    if (['warning', 'error', 'warn', 'assert'].includes(message.type())) logs.push(message.type() + ': ' + redact(message.text()));
  });
  ctx.on('weberror', error => logs.push('uncaught: ' + redact(error.error().message)));
  try {
    // Install on the context before opening any further workspace windows.
    await ctx.addInitScript(() => {
      if (Object.hasOwn(window, '__haspataalQaLogs')) return;
      const entries = [];
      Object.defineProperty(window, '__haspataalQaLogs', { value: entries });
      for (const level of ['warn', 'error', 'assert']) {
        const original = console[level].bind(console);
        console[level] = (...args) => {
          if (level !== 'assert' || !args[0]) entries.push(level + ': ' + args.map(String).join(' '));
          return original(...args);
        };
      }
      window.addEventListener('error', e => entries.push('error: ' + e.message));
      window.addEventListener('unhandledrejection', e => entries.push('rejection: ' + String(e.reason)));
    });
    const p = await terminalPage(app);
    assert.equal(await app.evaluate(({ app }) => app.getPath('userData')), profile);
    p.setDefaultTimeout(15000);
    // Reload once to observe startup with listeners already installed.
    await p.reload({ waitUntil: 'domcontentloaded' });
    return await fn(app, p, logs);
  } finally {
    await app.close();
    if (logs.length && !report.results.some(r => r.name === 'renderer diagnostics' && r.profile === profile)) {
      record('renderer diagnostics', false, { profile, detail: [...new Set(logs)] });
    }
  }
}

function record(name, pass, evidence = {}) {
  report.results.push({ name, pass, ...evidence });
  console.log((pass ? 'PASS ' : 'FAIL ') + name);
  progress();
}
function failure(name, e) { record(name, false, { detail: redact(e.message) }); }

async function resize(w, dimensions) {
  return w.evaluate((win, size) => {
    if (size === 'maximized') { if (!win.isVisible()) win.showInactive(); win.maximize(); }
    else { if (win.isMaximized()) win.unmaximize(); win.setSize(...size); }
  }, dimensions);
}
async function settle(p) {
  await p.evaluate(async () => {
    if (document.fonts) await document.fonts.ready;
    await Promise.race([new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))), new Promise(resolve => setTimeout(resolve, 250))]);
  });
}

async function waitForScreen(p) {
  const content = p.locator('#content');
  const loading = content.getByText(
    /^(?:Loading(?:\s+[^.…\n]{1,100})?[.…]*|Preparing (?:your )?workspace[.…]*|روسٹر لوڈ ہو رہا ہے[.…]*)$/i,
  );
  await expect.poll(async () => {
    const busy = await content.locator('[aria-busy="true"]:visible').count();
    return busy + await loading.filter({ visible: true }).count();
  }, { timeout: 20000, message: 'Screen should finish loading before capture' }).toBe(0);
}
async function overflow(p) {
  return p.evaluate(() => {
    const result = [];
    const EPS = 2;
    const label = e => e.getAttribute('data-help') || e.id || e.className?.toString().split(' ')[0] || e.tagName;
    const rect = e => e.getBoundingClientRect();
    const shown = e => {
      const b = rect(e), style = getComputedStyle(e);
      return b.width > 1 && b.height > 1 && style.visibility === 'visible' &&
        !e.closest('[aria-hidden="true"],[inert],.skip,.sr-only,.visually-hidden');
    };
    const doc = document.documentElement, scroll = document.scrollingElement;
    if (scroll.scrollWidth > doc.clientWidth + EPS) result.push({ kind: 'page horizontal scrollbar', extra: scroll.scrollWidth - doc.clientWidth });
    const containers = [...document.body.querySelectorAll('*')];
    const tableScrollers = new Set();
    for (const e of containers.filter(shown)) {
      const s = getComputedStyle(e);
      if (/auto|scroll/.test(s.overflowX) && e.scrollWidth > e.clientWidth + EPS) {
        const b = rect(e);
        const intentionallyScrollable = s.overflowX === 'auto' &&
          b.left >= -EPS && b.right <= doc.clientWidth + EPS &&
          Array.from(e.children).some(child => child.matches('table'));
        if (intentionallyScrollable) tableScrollers.add(e);
        else result.push({ kind: 'unexpected horizontal scrollbar', at: label(e), extra: e.scrollWidth - e.clientWidth });
      }
      if (s.overflowY === 'scroll' && e.scrollHeight <= e.clientHeight + EPS)
        result.push({ kind: 'forced empty vertical scrollbar', at: label(e) });
    }
    const interactive = 'button,a[href],input:not([type=hidden]),select,textarea,[role=button]';
    const controls = [...document.querySelectorAll(interactive + ',h1,h2,h3,h4,h5,h6,label,[role=heading]')].filter(shown);
    const withinTableScroller = e => {
      for (let parent = e.parentElement; parent; parent = parent.parentElement) {
        if (tableScrollers.has(parent)) return true;
      }
      return false;
    };
    const paintedBounds = (e, rect) => {
      let { top, right, bottom, left } = rect;
      for (let parent = e.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
        const style = getComputedStyle(parent);
        if (style.overflowX === 'visible' && style.overflowY === 'visible') continue;
        const box = parent.getBoundingClientRect();
        const clipLeft = box.left + parent.clientLeft;
        const clipTop = box.top + parent.clientTop;
        if (style.overflowX !== 'visible') {
          left = Math.max(left, clipLeft);
          right = Math.min(right, clipLeft + parent.clientWidth);
        }
        if (style.overflowY !== 'visible') {
          top = Math.max(top, clipTop);
          bottom = Math.min(bottom, clipTop + parent.clientHeight);
        }
      }
      return { top, right, bottom, left };
    };
    const boxes = [];
    for (const e of controls) {
      const b = rect(e), style = getComputedStyle(e);
      if ((b.left < -EPS || b.right > doc.clientWidth + EPS) && !withinTableScroller(e))
        result.push({ kind: 'element outside viewport horizontally', at: label(e) });
      if (!e.matches('input,textarea,select') && !e.querySelector('input,textarea,select') &&
          ((/hidden|clip/.test(style.overflowX) && e.scrollWidth > e.clientWidth + EPS) ||
           (/hidden|clip/.test(style.overflowY) && e.scrollHeight > e.clientHeight + EPS)))
        result.push({ kind: 'clipped text/control', at: label(e) });
      // Range geometry detects text hidden by an ancestor with overflow: hidden/clip,
      // while deliberate scroll regions and explicit ellipsis are left alone.
      if (style.textOverflow !== 'ellipsis') {
        const walker = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
        let n;
        clip: while ((n = walker.nextNode())) {
          if (!n.textContent.trim() || n.parentElement.closest('[aria-hidden=true],.sr-only,.visually-hidden')) continue;
          const range = document.createRange();
          range.selectNodeContents(n);
          for (const r of range.getClientRects()) {
            for (let a = n.parentElement; a && a !== document.body; a = a.parentElement) {
              const s = getComputedStyle(a), v = rect(a);
              if (s.textOverflow === 'ellipsis') break;
              const horizontal = /hidden|clip/.test(s.overflowX) && (r.left < v.left - EPS || r.right > v.right + EPS);
              const vertical = /hidden|clip/.test(s.overflowY) && (r.top < v.top - EPS || r.bottom > v.bottom + EPS);
              if (horizontal || vertical) { result.push({ kind: 'clipped text range', at: label(e), by: label(a) }); break clip; }
            }
          }
        }
      }
      if (e.matches(interactive)) {
        const painted = paintedBounds(e, b);
        if (painted.bottom - painted.top > EPS && painted.right - painted.left > EPS) {
          boxes.push({ e, b: painted, layer: e.closest('dialog,[role=dialog],[role=alertdialog]') });
        }
      }
    }
    boxes.sort((a, b) => a.b.top - b.b.top);
    for (const [index, { e, b, layer }] of boxes.entries()) {
      for (let next = index + 1; next < boxes.length; next++) {
        const { e: other, b: a, layer: otherLayer } = boxes[next];
        if (a.top >= b.bottom - EPS) break;
        if (layer !== otherLayer || e.contains(other) || other.contains(e)) continue;
        if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > EPS &&
            Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > EPS)
          result.push({ kind: 'overlapping controls', at: label(e), with: label(other) });
      }
    }
    return { viewport: [window.innerWidth, window.innerHeight], issues: result.slice(0, 80) };
  });
}

async function comparePixels(p, baseline, current) {
  if (baseline.equals(current)) return { changedPixels: 0 };
  return p.evaluate(async ({ oldPng, newPng }) => {
    const decode = b64 => createImageBitmap(new Blob([Uint8Array.from(atob(b64), c => c.charCodeAt(0))], { type: 'image/png' }));
    const [a, b] = await Promise.all([decode(oldPng), decode(newPng)]);
    try {
      if (a.width !== b.width || a.height !== b.height) {
        return { baselineSize: [a.width, a.height], screenshotSize: [b.width, b.height] };
      }
      const canvas = new OffscreenCanvas(a.width, a.height);
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      const pixels = bitmap => {
        ctx.clearRect(0, 0, a.width, a.height);
        ctx.drawImage(bitmap, 0, 0);
        return ctx.getImageData(0, 0, a.width, a.height).data;
      };
      const old = pixels(a), current = pixels(b);
      const liveBadge = document.querySelector('nav [data-screen-target="notifications"] b');
      const badge = liveBadge?.getBoundingClientRect();
      const overLiveCount = pixel => {
        if (!badge?.width) return false;
        const x = pixel % a.width, y = Math.floor(pixel / a.width);
        return x >= badge.right - Math.max(badge.width, 32) - 2 && x <= badge.right + 2 &&
          y >= badge.top - 2 && y <= badge.bottom + 2;
      };
      let changedPixels = 0, faintPixels = 0;
      for (let i = 0; i < old.length; i += 4) {
        const delta = Math.max(
          Math.abs(old[i] - current[i]), Math.abs(old[i + 1] - current[i + 1]),
          Math.abs(old[i + 2] - current[i + 2]),
        );
        const alphaChanged = old[i + 3] !== current[i + 3];
        if ((delta <= 1 && !alphaChanged) || overLiveCount(i / 4)) continue;
        if (delta > 6 || alphaChanged) changedPixels++;
        else faintPixels++;
      }
      return { changedPixels, faintPixels };
    } finally { a.close(); b.close(); }
  }, { oldPng: baseline.toString('base64'), newPng: current.toString('base64') });
}

async function capture(app, p, logs, screen, route) {
  const w = await app.browserWindow(p);
  const id = slug(screen);
  report.coverage.screens.push(screen);
  if (route) visited.add(route);
  for (const dim of sizes) {
    const size = Array.isArray(dim) ? dim.join('x') : dim;
    const name = screen + ' / ' + size;
    try {
      await resize(w, dim);
      await snapshotExpect.poll(() => w.evaluate((win, wanted) => {
        const [width, height] = win.getSize();
        return wanted === 'maximized' ? win.isMaximized() : !win.isMaximized() && width === wanted[0] && height === wanted[1];
      }, dim)).toBe(true);
      await waitForScreen(p);
      // Keep hover styles independent of the control used to reach this screen.
      await p.mouse.move(1, 1);
      await settle(p);
      const layout = await overflow(p);
      const native = await w.evaluate(win => ({ bounds: win.getBounds(), content: win.getContentBounds() }));
      const file = id + '--' + size + '.png';
      const current = path.join(output, run, 'screenshots', file);
      const baseline = path.join(output, 'baselines', file);
      await fs.mkdir(path.dirname(current), { recursive: true });
      const bytes = await p.screenshot({ path: current, animations: 'disabled', caret: 'hide', scale: 'css' });
      const seen = (await p.evaluate(() => window.__haspataalQaLogs ?? [])).map(redact);
      const issues = [...layout.issues];
      let comparison;
      if (logs.length || seen.length) issues.push({ kind: 'renderer diagnostics', detail: [...new Set([...logs, ...seen])] });
      // Keep failed screenshots for diagnosis. Never bless them as a baseline.
      if (update && issues.length === 0) {
        await fs.mkdir(path.dirname(baseline), { recursive: true });
        await fs.writeFile(baseline, bytes);
      } else if (!update) {
        const expected = await fs.readFile(baseline).catch(error => {
          if (error.code !== 'ENOENT') throw error;
          return null;
        });
        if (!expected) issues.push({ kind: 'missing baseline', action: 'Review, then run with --update-baselines' });
        else {
          comparison = await comparePixels(p, expected, bytes);
          // Allow only a few rasterization pixels, not a percentage of the screen.
          if (comparison.changedPixels === undefined || comparison.changedPixels > 8 || comparison.faintPixels > 100)
            issues.push({ kind: 'screenshot differs from baseline', ...comparison });
        }
      }
      record(name, issues.length === 0, { ...layout, native, issues, comparison, screenshot: path.relative(output, current) });
    } catch (e) { failure(name, e); }
  }
}

const offline = path.join(output, run, 'profiles', 'offline');
if (!signedInOnly) try {
  await against(offline, false, async (app, p, logs) => {
    await p.getByRole('heading', { name: /connect to your hospital/i }).waitFor();
    await capture(app, p, logs, 'Connect server', 'connect_server');
    try {
      await p.locator('[data-help="shell.help"]').click();
      const help = p.getByRole('dialog').filter({ has: p.locator('.help-layout') });
      await help.waitFor();
      await capture(app, p, logs, 'Public help', 'help_center');
      await help.getByRole('button', { name: 'Close', exact: true }).click();
    } catch (e) { failure('Public help', e); }
    const w = await app.browserWindow(p);
    await resize(w, [1024, 700]);
    try {
      const min = await w.evaluate(win => win.getMinimumSize());
      assert.deepEqual(min, [640, 480]);
      for (const attempted of [[320, 700], [1024, 240], [320, 240]]) {
        const clamped = attempted.map((size, index) => Math.max(size, min[index]));
        await w.evaluate((win, size) => win.setSize(...size), attempted);
        await snapshotExpect.poll(async () => {
          const actual = await w.evaluate(win => win.getSize());
          // Windows may round upward when converting between physical and logical pixels.
          return actual.every((size, index) => size >= clamped[index] && size <= clamped[index] + 2) || actual;
        }, {
          message: 'Window bounds after resize to ' + attempted.join('×'),
        }).toBe(true);
      }
      record('Minimum window size 640x480', logs.length === 0, { detail: [...new Set(logs)] });
    } catch (e) { failure('Minimum window size 640x480', e); }
    const workArea = await app.evaluate(({ screen }) => screen.getPrimaryDisplay().workArea);
    const requested = {
      x: workArea.x + 37, y: workArea.y + 29,
      width: Math.min(1025, workArea.width - 37),
      height: Math.min(701, workArea.height - 29),
    };
    const saved = await w.evaluate((win, bounds) => {
      win.setBounds(bounds);
      return win.getBounds();
    }, requested);
    for (const key of ['x', 'y', 'width', 'height'])
      assert(Math.abs(saved[key] - requested[key]) <= 2, 'Could not set restart test bounds: ' + key);
    report.restart = { saved };
  });
  await against(offline, false, async (app, p, logs) => {
    await p.getByRole('heading', { name: /connect to your hospital/i }).waitFor();
    const w = await app.browserWindow(p);
    const restored = await w.evaluate(win => win.getBounds());
    const saved = report.restart.saved;
    const maximized = await w.evaluate(win => win.isMaximized());
    record('Window size and position restore after restart', logs.length === 0 && !maximized &&
      ['x', 'y', 'width', 'height'].every(key => Math.abs(restored[key] - saved[key]) <= 2),
      { saved, restored, detail: [...new Set(logs)] });
    await resize(w, 'maximized');
    await snapshotExpect.poll(() => w.evaluate(win => win.isMaximized())).toBe(true);
  });
  await against(offline, false, async (app, p, logs) => {
    await p.getByRole('heading', { name: /connect to your hospital/i }).waitFor();
    const w = await app.browserWindow(p);
    const maximized = await w.evaluate(win => win.isMaximized());
    await w.evaluate(win => win.unmaximize());
    await snapshotExpect.poll(() => w.evaluate(win => win.isMaximized())).toBe(false);
    const restored = await w.evaluate(win => win.getBounds());
    const saved = report.restart.saved;
    record('Maximized state and normal bounds restore after restart', logs.length === 0 && maximized &&
      ['x', 'y', 'width', 'height'].every(key => Math.abs(restored[key] - saved[key]) <= 2),
      { maximized, saved, restored, detail: [...new Set(logs)] });
  });
} catch (e) { failure('Offline Electron suite', e); }

if (authenticated) {
  report.coverage.mode = 'synthetic DEV';
  let consecutiveReadinessFailures = 0;
  for (const [index, account] of accounts.entries()) {
    const profile = path.join(output, run, 'profiles', 'dev-' + (++profiles));
    const role = account.label ?? account.username.toLowerCase();
    let sessionWasOpen = false;
    const status = async (p) => p.evaluate(async () => {
      const s = await window.terminal.call('state');
      return { loggedIn: Boolean(s.data?.user), workspace: s.data?.workspace ?? null, mustChangePassword: Boolean(s.data?.user?.must_change_password) };
    });
    try {
      await against(profile, true, async (app, p, logs) => {
        try {
          await p.getByText('Hospital server ready.', { exact: true }).waitFor({ timeout: 25000 });
          consecutiveReadinessFailures = 0;
        } catch {
          consecutiveReadinessFailures++;
          throw new Error('DEV did not reach the login readiness state; no credentials submitted.');
        }
        if (index === 0 && !signedInOnly) {
          await capture(app, p, logs, 'Sign in', 'login');
          for (const [control, title, route] of [
            ['shell.settings', 'Signed-out settings', 'settings'],
            ['shell.kiosk', 'Badge station kiosk', 'badge_station_kiosk'],
          ]) {
            try {
              const link = p.locator('header [data-help="' + control + '"]');
              await link.click();
              await snapshotExpect(p.getByLabel('Username', { exact: true })).toBeHidden();
              await capture(app, p, logs, title, route);
              const kioskSetup = p.locator('dialog[open][data-help="badge_station_kiosk.setup_modal"]');
              if (await kioskSetup.isVisible()) {
                await p.keyboard.press('Escape');
                await snapshotExpect(kioskSetup).toBeHidden();
              }
              await link.click();
              await p.getByLabel('Username', { exact: true }).waitFor();
            } catch (e) {
              failure(title + ' navigation', e);
              await p.reload({ waitUntil: 'domcontentloaded' });
              await p.getByLabel('Username', { exact: true }).waitFor({ timeout: 30000 });
            }
          }
        }
        await p.getByLabel('Username', { exact: true }).fill(account.username);
        await p.getByLabel('Password', { exact: true }).fill(account.password);
        try {
          await p.locator('button[data-help="login.credentials"]').click({ timeout: 25000 });
          const navWait = p.locator('nav [data-screen-target]').first();
          const cards = p.locator('.workspace-card');
          try {
            await expect.poll(async () => {
              const s = await status(p);
              if (s.loggedIn) sessionWasOpen = true;
              if (s.mustChangePassword) throw new Error('Demo account requires a password change; not performed.');
              return s.loggedIn;
            }, { timeout: 35000, intervals: [300, 1000, 2500] }).toBe(true);
            await cards.first().or(navWait).first().waitFor({ timeout: 65000 });
          } catch (err) {
            const signInNotice = await p.locator('#content [role="alert"]').allTextContents().catch(() => []);
            const shellHeadings = await p.locator('#content :is(h1,h2)').allTextContents().catch(() => []);
            throw new Error('No ready signed-in workspace. ' + signInNotice.join(' ').slice(0, 250) + ' ' + shellHeadings.join(' ').slice(0, 100) + ' ' + err.message.split('\n')[0]);
          }
          console.log('Signed in: ' + role);

          const shouldCapture = id =>
            (!requestedRoutes.size || requestedRoutes.has(id)) &&
            (!oncePerRoute || !visited.has(id) && !covered.has(id));
          const walk = async (target, selector) => {
            const nav = target.locator('nav [data-screen-target]');
            await nav.first().waitFor();
            const assignedRoutes = ['my_actions', 'my_committees', 'my_complaint_investigations', 'my_investigations'];
            const requestedAssignments = assignedRoutes.filter(id => requestedRoutes.has(id));
            if (requestedAssignments.length && (await status(target)).workspace === 'self_service') {
              await Promise.allSettled(requestedAssignments.map(id =>
                target.locator('nav [data-screen-target="' + id + '"]').waitFor({ timeout: 8000 }),
              ));
            }
            const targets = await nav.evaluateAll(nodes => nodes.map(n => n.dataset.screenTarget));
            for (const id of new Set(targets)) {
              if (!/^[a-z0-9_]+$/.test(id) || id === 'workspace_picker') continue;
              const captureRoute = shouldCapture(id);
              const setupId = 'preventive_programmes_setup';
              const checkFacilitySetup = id === 'facility_profile' && shouldCapture(setupId);
              if (!captureRoute && !checkFacilitySetup) continue;
              try {
                const link = target.locator('nav [data-screen-target="' + id + '"]');
                await link.click();
                await snapshotExpect(link).toHaveAttribute('aria-current', 'page');
                await waitForScreen(target);
                await snapshotExpect(target.locator('#content')).not.toBeEmpty();
                if (captureRoute) await capture(app, target, logs, selector + ' / ' + id, id);
                if (checkFacilitySetup) {
                  const title = /^(?:Preventive programmes offered|پیش کردہ احتیاطی پروگرام)$/;
                  const entry = target.locator('button[data-help="facility.service-setup"]').filter({ hasText: title });
                  if (await entry.waitFor({ timeout: 4000 }).then(() => true, () => false)) {
                    await entry.click();
                    await target.locator('#content').getByRole('heading', { name: title }).first().waitFor();
                    await capture(app, target, logs, selector + ' / ' + setupId, setupId);
                  }
                }
              } catch (e) { failure(selector + ' / ' + id, e); }
            }
          };
          const openWorkspace = async (button, selector) => {
            let target;
            try {
              [target] = await Promise.all([
                app.waitForEvent('window', { timeout: 15000 }),
                button.click(),
              ]);
              await target.waitForURL('app://terminal/index.html*');
              await walk(target, selector);
            } catch (e) { failure(selector, e); }
            finally { if (target && !target.isClosed()) await target.close(); }
          };

          if (await cards.count() === 0) {
            const picker = p.locator('nav [data-screen-target="workspace_picker"]');
            if (await picker.isVisible()) {
              await picker.click({ timeout: 8000 });
              await cards.first().waitFor({ timeout: 6500 }).catch(() => {});
            }
          }
          if (await cards.count() === 0) {
            await walk(p, role + ' / default workspace');
            // Accounts with a single staff workspace can still open employee
            // workspaces from the account dialog.
            const accountMenu = p.locator('header [data-help="shell.logout"]');
            const accountDialog = p.getByRole('dialog').filter({ has: p.locator('[data-help="shell.logout"]') });
            await accountMenu.click();
            await accountDialog.waitFor();
            const employeeWorkspaces = accountDialog.locator('button[data-help="workspace.open"]');
            const labels = await employeeWorkspaces.allTextContents();
            for (const [index, label] of labels.entries()) {
              if (!(await accountDialog.isVisible())) await accountMenu.click();
              await openWorkspace(employeeWorkspaces.nth(index), role + ' / ' + label.trim());
            }
            if (await accountDialog.isVisible()) await p.keyboard.press('Escape');
            return;
          }
          if (!oncePerRoute || !visited.has('workspace_picker') && !covered.has('workspace_picker'))
            await capture(app, p, logs, role + ' / workspace picker', 'workspace_picker');
          for (let i = 0, count = await cards.count(); i < count; i++) {
            const card = cards.nth(i);
            const workspace = await card.locator('h2').innerText();
            await openWorkspace(card.getByRole('button', { name: /open in new window/i }), role + ' / ' + workspace);
          }
        } finally {
          if (!sessionWasOpen && !p.isClosed()) {
            sessionWasOpen = await status(p).then(s => s.loggedIn, () => false);
          }
          if (sessionWasOpen && !p.isClosed()) {
            const signedOut = await p.evaluate(async () => {
              const result = await window.terminal.call('logout', { all: false });
              if (result.ok) return true;
              const state = await window.terminal.call('state');
              return state.ok && !state.data?.user;
            }).catch(() => false);
            if (!signedOut) record(role + ' / test session sign-out', false, { detail: 'Could not verify sign-out. No business records were submitted.' });
          }
        }
      });
    } catch (e) { failure(role, e); }
    if (consecutiveReadinessFailures >= 2) {
      report.coverage.blocked.push('Stopped after two consecutive DEV login-readiness failures without submitting credentials.');
      break;
    }
  }
  report.coverage.blocked.push('Routes outside the supplied demo accounts, record-specific/admin gates, and modal-only screens are not implicitly covered.');
} else {
  report.coverage.blocked.push('Sign-in and authenticated workspaces require a verified synthetic DEV configuration and demo accounts.');
}

report.coverage.catalogueTotal = Object.keys(catalogue.screens).length;
report.coverage.visitedRoutes = [...visited].sort();
report.coverage.previouslyVisitedRoutes = [...covered].sort();
report.coverage.unvisitedRoutes = Object.keys(catalogue.screens).filter(id => !visited.has(id) && !covered.has(id)).sort();
if (authenticated && !requestedRoutes.size && report.coverage.unvisitedRoutes.length) {
  record('Full screen catalogue coverage', false, {
    detail: report.coverage.unvisitedRoutes.length + ' routes not visited; see coverage.unvisitedRoutes.',
  });
}
if (authenticated && requestedRoutes.size) {
  const missing = [...requestedRoutes].filter(id => !visited.has(id));
  if (missing.length) record('Requested screen coverage', false, { detail: missing });
}
const reportFile = path.join(output, run, 'report.json');
await fs.mkdir(path.dirname(reportFile), { recursive: true });
await fs.writeFile(reportFile, JSON.stringify(report, null, 2));
const exitCode = report.results.some(r => !r.pass) ? 1 : 0;
// Electron apps are closed by this point. Release leftover debugger handles
// after the report path has been flushed to the caller.
process.stdout.write('Report: ' + reportFile + '\n', () => process.exit(exitCode));
