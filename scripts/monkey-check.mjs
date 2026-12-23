import assert from 'node:assert/strict';
import { readFile, mkdtemp } from 'node:fs/promises';
import { appendFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { expect } from 'playwright/test';
import {
  root, terminalUrl, navigation, within, devSetup, redactError,
  openTerminal, signInCredentials, signOut, closeTerminal,
} from './terminal-stress.mjs';

const deadline = 2_000;
const variants = ['click', 'type', 'Tab', 'Escape', 'Enter', 'resize', 'navigate', 'doubleClick'];
const defaultSeed = 20261206;
const usage = 'npm run test:monkey -- [--seed <uint32>] [--actions <1–5000>] [--replay <actions.jsonl>]';

function uint(value, min, max) {
  assert(/^\d+$/.test(value) && Number(value) >= min && Number(value) <= max,
    `Expected an integer from ${min} to ${max}`);
  return Number(value);
}

function options(args) {
  const result = { seed: defaultSeed, actions: 5_000 };
  for (let i = 0; i < args.length; i += 2) {
    const [flag, value] = args.slice(i, i + 2);
    assert(value && !value.startsWith('--'), usage);
    if (flag === '--seed') result.seed = uint(value, 0, 0xffffffff);
    else if (flag === '--actions') result.actions = uint(value, 1, 5_000);
    else if (flag === '--replay') result.replay = path.resolve(value);
    else throw new Error(usage);
  }
  assert(!result.replay || args.length === 2, 'Use --replay by itself');
  return result;
}

// Mulberry32, with explicit 32-bit arithmetic so a seed survives process restarts.
function randomFrom(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let value = Math.imul(seed ^ (seed >>> 15), seed | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 0x100000000;
  };
}

async function resize(app, page, width, height) {
  const win = await app.browserWindow(page);
  try {
    await win.evaluate((nativeWindow, size) => {
      nativeWindow.setSize(...size);
      if (!nativeWindow.isVisible()) nativeWindow.showInactive();
    }, [width, height]);
  } finally {
    await win.dispose();
  }
}

async function signIn(app, launcher, account, workspace, setup) {
  await signInCredentials(app, launcher, account);
  const cards = launcher.locator('.workspace-card');
  const route = launcher.locator(`${navigation} button[data-screen-target]:visible`).first();
  const retry = launcher.getByRole('button', { name: 'Retry loading workspace', exact: true });
  let retries = 0;
  await expect.poll(async () => {
    if (await cards.first().isVisible() || await route.isVisible()) return true;
    if (retries < 3 && await retry.isVisible()) {
      retries++;
      await retry.click();
    }
    return false;
  }, { timeout: 75_000, intervals: [250, 500, 1000], message: 'Workspace did not finish loading after sign-in' }).toBe(true);
  if (workspace && !(await cards.first().isVisible())) {
    await launcher.locator(`${navigation} button[data-screen-target="workspace_picker"]`).click();
    await cards.first().waitFor({ timeout: 8_000 });
  }
  if (await cards.count()) {
    const card = workspace ? cards.filter({ has: launcher.getByRole('heading', { name: workspace, exact: true }) }) : cards.first();
    setup.workspace = await card.locator('h2').innerText();
    await card.getByRole('button', { name: 'Open workspace →', exact: true }).click();
  }
  const end = Date.now() + 30_000;
  do {
    for (const page of app.windows().reverse()) {
      if (!page.isClosed() && page.url().split('#')[0] === terminalUrl &&
          await page.locator(`${navigation} button[data-screen-target]`).first().isVisible()) {
        return page;
      }
    }
    await new Promise(resolve => setTimeout(resolve, 100));
  } while (Date.now() < end);
  throw new Error('No signed-in workspace navigation became visible');
}

async function rendererHealth(window) {
  const until = performance.now() + 1_500;
  // The round trip must run on the renderer thread. Retry timing stays outside Chromium
  // because Windows can throttle frames and timers for occluded Electron windows.
  do {
    const blank = await window.evaluate(() => {
      const visible = element => {
        const rect = element.getBoundingClientRect();
        return rect.width > 2 && rect.height > 2 && rect.right > 0 && rect.bottom > 0 &&
          rect.left < innerWidth && rect.top < innerHeight &&
          element.checkVisibility({ opacityProperty: true, visibilityProperty: true });
      };
      const selector = 'h1,h2,h3,h4,p,label,button,input,textarea,select,a,small,strong,li,td,th,svg,[role="status"],img,canvas';
      const root = document.querySelector('#root');
      const dialog = Array.from(root?.querySelectorAll('[role="dialog"],dialog[open]') ?? []).find(visible);
      const candidates = (dialog ?? root)?.querySelectorAll(selector);
      const stalledStartup = Boolean(root?.querySelector('[data-terminal-starting]')) && performance.now() > 15_000;
      if (!stalledStartup && Array.from(candidates ?? []).some(element => !element.closest('.sr-only,.visually-hidden') && visible(element))) {
        return null;
      }
      return {
        route: document.querySelector('nav [aria-current="page"]')?.dataset.screenTarget,
        viewport: [innerWidth, innerHeight], scroll: [scrollX, scrollY],
        rootChildren: root?.childElementCount ?? 0, candidates: candidates?.length ?? 0,
        dialog: Boolean(dialog), state: document.visibilityState, stalledStartup,
      };
    });
    if (!blank || performance.now() >= until) return blank;
    await sleep(50);
  } while (true);
}

async function checkHealth(app, page, pending = new Set()) {
  const windows = app.windows().filter(p => p.url().split('#')[0] === terminalUrl);
  assert(windows.includes(page) && !page.isClosed(), 'The test workspace window closed');
  const track = (name, probe) => {
    pending.add(name);
    return probe.finally(() => pending.delete(name));
  };
  const probes = await Promise.all([
    track('main process heartbeat', app.evaluate(() => globalThis.stressTest.failure)),
    ...windows.map((win, i) => track(`renderer ${i + 1} heartbeat and content`, rendererHealth(win))),
  ]);
  assert(!probes[0], probes[0]);
  const blank = probes.slice(1).findIndex(Boolean);
  if (blank !== -1) throw new Error(`Blank screen in renderer ${blank + 1}: ${JSON.stringify(probes[blank + 1])}`);
}

function actionGenerator(seed) {
  const random = randomFrom(seed);
  const integer = max => Math.floor(random() * max);
  const pick = values => values[integer(values.length)];
  const planSelection = async (page, action) => {
    const select = await page.evaluate(({ x, y }) => {
      const hit = x === undefined ? document.activeElement : document.elementFromPoint(x, y);
      const control = hit?.closest('select') ?? hit?.closest('label')?.control;
      if (!(control instanceof HTMLSelectElement) || control.matches(':disabled')) return null;
      return {
        index: Array.from(document.querySelectorAll('select')).indexOf(control),
        help: control.getAttribute('data-help'), field: control.getAttribute('data-field'), name: control.getAttribute('name'),
        options: Array.from(control.options).filter(option => !option.disabled && !option.closest('optgroup:disabled'))
          .map(option => option.index),
      };
    }, action);
    if (!select) return action;
    const { options, ...target } = select;
    // Chromium's Windows dropdown runs outside the page and can block CDP input.
    // Record the option choice itself so replay never needs that native popup.
    return { kind: 'select', target, option: options.length ? pick(options) : null };
  };
  const bag = [];
  return async page => {
    if (!bag.length) bag.push(...variants);
    const kind = bag.splice(integer(bag.length), 1)[0];
    if (kind === 'resize') return { kind, width: 720 + integer(800), height: 520 + integer(440) };
    if (kind === 'Enter') return planSelection(page, { kind: 'key', key: kind });
    if (['Tab', 'Escape'].includes(kind)) return { kind: 'key', key: kind };
    const state = await page.evaluate(navSelector => {
      const input = 'input:not([type]),input:is([type="text"],[type="search"],[type="tel"],[type="email"],[type="number"]),textarea,[contenteditable="true"]';
      const point = element => {
        const rect = element.getBoundingClientRect();
        const x = Math.floor((Math.max(0, rect.left) + Math.min(innerWidth, rect.right)) / 2);
        const y = Math.floor((Math.max(0, rect.top) + Math.min(innerHeight, rect.bottom)) / 2);
        return element.contains(document.elementFromPoint(x, y)) ? { x, y } : null;
      };
      const buttons = [...document.querySelectorAll('button:not(:disabled), a[href], select, input, textarea, [role="button"]')];
      const routes = [...document.querySelectorAll(`${navSelector} button[data-screen-target]:not(:disabled)`)];
      return {
        width: innerWidth, height: innerHeight,
        targets: buttons.map(point).filter(Boolean),
        fields: [...document.querySelectorAll(input)]
          .filter(e => !e.disabled && !e.readOnly && !e.closest('[data-help="settings.review-code"]'))
          .map(point).filter(Boolean),
        routes: routes.some(point) ? routes
          .filter(e => e.dataset.screenTarget !== 'workspace_picker' && e.getAttribute('aria-current') !== 'page')
          .map(e => e.dataset.screenTarget) : [],
      };
    }, navigation);
    if (kind === 'navigate' && state.routes.length) return { kind, route: pick(state.routes), discardDraft: true };
    if (kind === 'type') {
      const alphabet = [...'abcXYZ019 !?"<>[]{}%+\\/éپک🙂'];
      const length = pick([1, 8, 32, 100, 512]);
      return { kind, point: pick(state.fields) ?? null, text: Array.from({ length }, () => pick(alphabet)).join('') };
    }
    const point = (random() < 0.65 && state.targets.length ? pick(state.targets) : null) ??
      { x: integer(state.width), y: integer(state.height) };
    return planSelection(page, { kind: kind === 'doubleClick' ? kind : 'click', ...point });
  };
}

async function perform(app, page, action) {
  switch (action.kind) {
    case 'click': return page.mouse.click(action.x, action.y);
    case 'doubleClick': return page.mouse.dblclick(action.x, action.y, { delay: 0 });
    case 'key': return page.keyboard.press(action.key);
    case 'resize': return resize(app, page, action.width, action.height);
    case 'navigate': return page.locator(`${navigation} button[data-screen-target=${JSON.stringify(action.route)}]`).click();
    case 'select': {
      const control = page.locator('select').nth(action.target.index);
      const actual = await control.evaluate(element => ({
        help: element.getAttribute('data-help'), field: element.getAttribute('data-field'), name: element.getAttribute('name'),
      }));
      const { index, ...expected } = action.target;
      assert.deepEqual(actual, expected, `Dropdown ${index} changed since the action was selected`);
      if (action.option === null) await control.focus();
      else await control.selectOption({ index: action.option });
      return;
    }
    case 'type':
      if (action.point) await page.mouse.click(action.point.x, action.point.y);
      if (await page.evaluate(() => !document.activeElement?.closest('[data-help="settings.review-code"]'))) {
        await page.keyboard.insertText(action.text);
      }
      return;
    default: throw new Error(`Unknown monkey action ${action.kind}`);
  }
}

async function run() {
  if (process.argv.includes('--help')) { console.log(usage); return; }
  const args = options(process.argv.slice(2));
  const replay = args.replay && (await readFile(args.replay, 'utf8')).trim().split('\n').map(line => JSON.parse(line));
  const start = replay?.[0];
  const steps = replay && replay.filter(entry => entry.type === 'action');
  assert(!replay || (start?.type === 'start' && start.version === 1 && steps.length), 'Expected a version 1 monkey journal with actions');
  const seed = start?.seed ?? args.seed;
  const count = steps?.length ?? args.actions;
  const { accounts, configuration } = devSetup();
  const account = start ? accounts.find(entry => entry.username === start.account) : accounts[0];
  assert(account, 'Provide the recorded demo account to replay this run');
  const output = path.join(root, 'artifacts', 'monkey');
  mkdirSync(output, { recursive: true });
  const runDir = await mkdtemp(path.join(output, `seed-${seed}-`));
  const journal = path.join(runDir, 'actions.jsonl');
  const record = entry => appendFileSync(journal, JSON.stringify(entry) + '\n');
  const generate = actionGenerator(seed);
  const setup = { type: 'workspace', workspace: null, width: 1100, height: 800 };
  let app, launcher, completed = 0, index = 0, fatal, stopping = false, signedOut = false;
  const failure = new AbortController();
  const redact = value => redactError(value, accounts);
  const fail = message => { if (!stopping && !fatal) { fatal = redact(message); failure.abort(new Error(fatal)); } };
  const guarded = async (ms, label, work) => {
    if (fatal) throw new Error(fatal);
    let rejectOnCrash;
    const crashed = new Promise((_, reject) => { rejectOnCrash = () => reject(failure.signal.reason); });
    failure.signal.addEventListener('abort', rejectOnCrash, { once: true });
    try {
      return await within(ms, label, () => Promise.race([crashed, work()]));
    } finally {
      failure.signal.removeEventListener('abort', rejectOnCrash);
    }
  };
  record({ type: 'start', version: 1, seed, count, account: account.username });
  console.log(`Monkey seed ${seed}, ${count} actions. Journal: ${journal}`);
  try {
    ({ app, launcher } = await openTerminal(runDir, configuration, fail));
    await resize(app, launcher, setup.width, setup.height);
    const page = await signIn(app, launcher, account, replay?.find(e => e.type === 'workspace')?.workspace, setup);
    page.setDefaultTimeout(deadline);
    await resize(app, page, setup.width, setup.height);
    record(setup);
    await guarded(deadline, 'Initial health check', () => checkHealth(app, page));
    for (index = 1; index <= count; index++) {
      const action = steps?.[index - 1].action ?? await guarded(deadline, `Action ${index} selection`, () => generate(page));
      record({ type: 'action', index, action });
      const pending = new Set(['input dispatch']);
      const handleDialog = async dialog => {
        const accept = action.kind === 'navigate' && action.discardDraft && dialog.type() === 'confirm' &&
          dialog.message() === 'Leave this screen and discard unsaved input?';
        record({ type: 'dialog', index, kind: dialog.type(), decision: accept ? 'discard draft' : 'dismiss' });
        try {
          if (accept) await dialog.accept();
          else await dialog.dismiss();
        } catch (error) { fail(`Could not close renderer dialog: ${error.message}`); }
      };
      page.on('dialog', handleDialog);
      try {
        await guarded(deadline, () => `Action ${index} (${action.kind}): ${[...pending].join(', ')}`, async () => {
          await perform(app, page, action);
          pending.clear();
          await checkHealth(app, page, pending);
        });
      } finally {
        page.off('dialog', handleDialog);
      }
      completed++;
      if (completed % 500 === 0) console.log(`Passed ${completed}/${count} actions`);
    }
  } catch (error) {
    const message = fatal ?? redact(error.message);
    record({ type: 'failure', index, completed, message });
    console.error(`Failed after ${completed}/${count} actions: ${message}\nReplay: npm run test:monkey -- --replay "${journal}"`);
    process.exitCode = 1;
  } finally {
    stopping = true;
    let blockedWrites;
    if (app) {
      try {
        await within(12_000, 'Session sign-out', async () => {
          blockedWrites = await app.evaluate(() => globalThis.stressTest.blockedWrites);
          if (launcher && !launcher.isClosed()) signedOut = await signOut(app, launcher);
        });
      } catch { /* The process or renderer may be the failed component. */ }
      await closeTerminal(app);
    }
    record({ type: 'result', completed, signedOut, blockedWrites, passed: !process.exitCode });
    if (!process.exitCode) console.log(`Passed all ${completed} actions`);
  }
}

run().catch(error => { console.error(error.message); process.exitCode = 1; });
