import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { appendFileSync, writeFileSync } from 'node:fs';
import { mkdtemp, mkdir, readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { parseArgs, promisify } from 'node:util';
import { expect } from 'playwright/test';
import { analyze, minimumTrendSpanMs } from './soak-trends.mjs';
import {
  root, terminalUrl, navigation, within, devSetup, redactError,
  openTerminal, signInCredentials, signOut, closeTerminal,
} from './terminal-stress.mjs';

const usage = 'npm run test:soak -- [--minutes 125] [--sample-seconds 60] [--modal-repeats 2] [--routes id,id]';
const sidebar = `${navigation} button[data-screen-target]`;
const dialogs = '[role="dialog"]:visible, dialog[open]:visible';
const exec = promisify(execFile);

function positive(value, minimum, maximum, label) {
  const number = Number(value);
  assert(number >= minimum && number <= maximum, `${label} must be between ${minimum} and ${maximum}`);
  return number;
}

async function osHandles(pids) {
  if (!pids.length) return new Map();
  if (process.platform === 'win32') {
    const { stdout } = await exec('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command',
      `Get-Process -Id ${pids.join(',')} -ErrorAction SilentlyContinue | ForEach-Object { '{0} {1}' -f $_.Id,$_.HandleCount }`],
    { timeout: 8_000, windowsHide: true });
    return new Map(stdout.trim().split(/\r?\n/).filter(Boolean).map(line => line.trim().split(/\s+/).map(Number)));
  }
  if (process.platform === 'linux') {
    const counts = await Promise.all(pids.map(async pid => [pid, await readdir(`/proc/${pid}/fd`).then(fds => fds.length, () => null)]));
    return new Map(counts);
  }
  return new Map();
}

function probes(app) {
  const sessions = new WeakMap();
  async function renderer(page, collectGarbage) {
    let cdp = sessions.get(page);
    if (!cdp) {
      cdp = app.context().newCDPSession(page);
      sessions.set(page, cdp);
    }
    const session = await cdp;
    const win = await app.browserWindow(page);
    try {
      const { pid, windowId } = await win.evaluate(window => ({ pid: window.webContents.getOSProcessId(), windowId: window.id }));
      if (collectGarbage) await session.send('HeapProfiler.collectGarbage');
      const [{ nodes, documents, jsEventListeners }, { usedSize }, liveNodes] = await Promise.all([
        session.send('Memory.getDOMCounters'), session.send('Runtime.getHeapUsage'),
        page.evaluate(() => document.getElementsByTagName('*').length),
      ]);
      return { pid, windowId, nodes, documents, listeners: jsEventListeners, heapBytes: usedSize, liveNodes };
    } finally { await win.dispose(); }
  }
  return async (page = null) => within(18_000, 'Soak metric probe', async () => {
    const pages = page ? [page] : app.windows().filter(window => !window.isClosed() && window.url().split('#')[0] === terminalUrl);
    const readNative = () => app.evaluate(({ app: nativeApp, BrowserWindow }) => ({
        rows: nativeApp.getAppMetrics(), pid: process.pid, heapBytes: process.memoryUsage().heapUsed,
        activeResources: process.getActiveResourcesInfo().length,
        mainListeners: [process, nativeApp, ...BrowserWindow.getAllWindows().flatMap(window => [window, window.webContents])]
          .reduce((count, emitter) => count + emitter.eventNames()
          .reduce((total, event) => total + emitter.listenerCount(event), 0), 0),
        failure: globalThis.stressTest.failure,
      }));
    const readRenderers = () => Promise.allSettled(pages.map(window => renderer(window, Boolean(page))));
    // For paired probes collect renderer garbage before sampling native process memory.
    const [native, renderers] = page
      ? (await readRenderers().then(async snapshots => [await readNative(), snapshots]))
      : await Promise.all([readNative(), readRenderers()]);
    const { rows, pid, heapBytes, activeResources, mainListeners, failure } = native;
    assert(!failure, failure);
    if (page && renderers[0].status === 'rejected') throw renderers[0].reason;
    const processes = rows.filter(row => Number.isSafeInteger(row.pid) && row.pid > 0 && (row.pid === pid || row.type === 'Tab'));
    const handles = await osHandles(processes.map(row => row.pid));
    const details = processes.map(row => ({
      pid: row.pid,
      identity: `${row.pid}@${row.creationTime}`,
      component: row.pid === pid ? 'main' : 'renderer',
      workingSetBytes: row.memory.workingSetSize * 1024,
      privateBytes: row.memory.privateBytes == null ? null : row.memory.privateBytes * 1024,
      handles: handles.get(row.pid) ?? null,
    }));
    const main = details.find(row => row.pid === pid);
    assert(main, 'Electron did not return main-process metrics');
    Object.assign(main, { heapBytes, activeResources, mainListeners });
    const windowMetrics = renderers.flatMap(result => result.status === 'fulfilled' ? [result.value] : []);
    const metrics = page ? details.filter(row => row.pid === pid || row.pid === windowMetrics[0].pid) : details;
    for (const row of metrics.filter(row => row.component === 'renderer')) {
      const matching = windowMetrics.filter(window => window.pid === row.pid);
      // Renderers can host more than one window. CDP may report process-wide counters,
      // so use one session per PID for those counters and list the individual windows.
      if (matching.length) Object.assign(row, matching[0], { windows: matching.map(window => window.windowId) });
    }
    return { metrics, unavailableRenderers: renderers.length - windowMetrics.length };
  });
}

async function waitForModules(page, includePicker = false) {
  const retry = page.getByRole('button', { name: 'Retry loading workspace', exact: true });
  let retries = 0;
  await expect.poll(async () => {
    if (await page.locator(`${sidebar}:visible`).first().isVisible() ||
        (includePicker && await page.locator('.workspace-card:visible').first().isVisible())) return true;
    if (retries < 3 && await retry.isVisible()) { retries++; await retry.click(); }
    return false;
  }, { timeout: 65_000, intervals: [250, 500, 1000], message: 'No ready workspace navigation' }).toBe(true);
}

async function openWorkspace(app, button) {
  const [page] = await Promise.all([app.waitForEvent('window', { timeout: 20_000 }), button.click()]);
  try {
    await page.waitForURL(`${terminalUrl}*`, { timeout: 15_000 });
    await waitForModules(page);
    return page;
  } catch (error) {
    if (!page.isClosed()) await page.close();
    throw error;
  }
}

async function* workspaces(app, launcher) {
  const cards = launcher.locator('.workspace-card');
  const picker = launcher.locator(`${sidebar}[data-screen-target="workspace_picker"]`);
  if (!(await cards.first().isVisible()) && await picker.isVisible()) {
    await picker.click();
    await cards.first().waitFor({ timeout: 6_000 }).catch(() => {});
  }
  if (await cards.first().isVisible()) {
    for (const title of await cards.locator('h2').allTextContents()) {
      const card = cards.filter({ has: launcher.getByRole('heading', { name: title, exact: true }) });
      try { yield { page: await openWorkspace(app, card.locator('button[data-help="workspace.open"]').last()), title }; }
      catch (error) { yield { title, error }; }
    }
    return;
  }
  yield { page: launcher, title: 'Default workspace' };
  const accountMenu = launcher.locator('header [data-help="shell.logout"]');
  if (!(await accountMenu.isVisible())) return;
  await accountMenu.click();
  const employee = launcher.locator(`${dialogs}`).locator('button[data-help="workspace.open"]');
  for (const title of await employee.allTextContents()) {
    if (!(await employee.first().isVisible())) await accountMenu.click();
    const button = employee.filter({ hasText: title.trim() });
    try { yield { page: await openWorkspace(app, button), title: title.trim() }; }
    catch (error) { yield { title: title.trim(), error }; }
  }
  if (await launcher.locator(dialogs).first().isVisible()) await launcher.keyboard.press('Escape');
}

async function navigate(page, route) {
  const button = page.locator(`${sidebar}[data-screen-target=${JSON.stringify(route)}]`);
  if ((await button.getAttribute('aria-current')) !== 'page') await button.click();
  await expect(button).toHaveAttribute('aria-current', 'page', { timeout: 8_000 });
  const content = page.locator('#content');
  await content.waitFor({ state: 'visible', timeout: 8_000 });
  const pending = content.locator('[aria-busy="true"]:visible').or(content.getByText(
    /^(?:Loading(?:\s+[^.…\n]{1,100})?[.…]*|Preparing (?:your )?workspace[.…]*|روسٹر لوڈ ہو رہا ہے[.…]*)$/i,
  ).filter({ visible: true }));
  await pending.first().waitFor({ state: 'hidden', timeout: 3_000 }).catch(() => {});
}

async function roundTripLists(page) {
  return page.evaluate(async () => {
    const area = document.querySelector('#content');
    const selectors = 'table,[role="table"],[role="grid"],[role="list"],ul,ol,.results-list,.service-grid';
    const visible = element => element.checkVisibility({ visibilityProperty: true });
    const lists = Array.from(area.querySelectorAll(selectors)).filter(visible);
    const largestList = Math.max(0, ...lists.map(element => element.matches('.results-list,.service-grid')
      ? Array.from(element.children).filter(visible).length
      : Array.from(element.querySelectorAll('tbody tr,[role="row"],[role="listitem"],li')).filter(visible).length));
    const scrolling = Array.from(area.querySelectorAll('*')).filter(element => visible(element) &&
      element.clientHeight >= 80 && element.scrollHeight - element.clientHeight > 40 &&
      /auto|scroll/.test(getComputedStyle(element).overflowY));
    scrolling.sort((a, b) => b.scrollHeight - a.scrollHeight);
    const targets = [...new Set([...scrolling.slice(0, 2), area, document.scrollingElement])].filter(element =>
      element && element.scrollHeight - element.clientHeight > 40);
    let scrolled = 0;
    for (const target of targets) {
      const initial = target.scrollTop;
      target.scrollTop = target.scrollHeight;
      await new Promise(resolve => setTimeout(resolve, 40));
      if (target.scrollTop !== initial) scrolled++;
      target.scrollTop = initial;
    }
    return { lists: lists.length, largestList, scrolled };
  });
}

async function modalCycles(page, repeats) {
  const dialog = page.locator(dialogs).first();
  let contextual = 0, screenSpecific = 0, account = 0;
  const screenButton = page.locator('#content button:is([aria-haspopup="dialog"],[data-help$=".details_button"]):visible:enabled').first();
  const accountButton = page.locator('header [data-help="shell.logout"]');
  const close = async () => {
    await page.keyboard.press('Escape');
    if (await dialog.isVisible()) {
      const closeButton = dialog.getByRole('button', { name: /^(?:Close|Cancel|بند کریں|منسوخ کریں)$/i }).first();
      if (await closeButton.isVisible()) await closeButton.click();
    }
    await dialog.waitFor({ state: 'hidden', timeout: 4_000 });
  };
  for (let i = 0; i < repeats; i++) {
    let openedScreenDialog = false;
    if (await screenButton.isVisible()) {
      await screenButton.click();
      if (await dialog.waitFor({ timeout: 1_500 }).then(() => true, () => false)) {
        await close(); screenSpecific++; openedScreenDialog = true;
      }
    }
    if (!openedScreenDialog && await accountButton.isVisible()) {
      await accountButton.click();
      await dialog.waitFor({ timeout: 4_000 });
      await close(); account++;
    }
    await page.keyboard.press('F1');
    await dialog.waitFor({ timeout: 4_000 });
    await close(); contextual++;
  }
  return { contextual, screenSpecific, account };
}

async function run() {
  const { values } = parseArgs({ options: {
    help: { type: 'boolean' }, minutes: { type: 'string', default: '125' },
    'sample-seconds': { type: 'string', default: '60' }, 'modal-repeats': { type: 'string', default: '2' },
    routes: { type: 'string', default: '' },
  } });
  if (values.help) { console.log(usage); return; }
  const duration = positive(values.minutes, 0.05, 24 * 60, 'Minutes') * 60_000;
  const interval = positive(values['sample-seconds'], 1, 60, 'Sample interval') * 1000;
  const repeats = positive(values['modal-repeats'], 1, 20, 'Modal repetitions');
  assert(Number.isInteger(repeats), 'Modal repetitions must be an integer');
  const selected = new Set(values.routes.split(',').filter(Boolean));
  const { accounts, configuration } = devSetup();
  const catalogue = JSON.parse(await readFile(path.join(root, 'src', 'foundation-catalogue.json'), 'utf8'));
  const knownRoutes = Object.keys(catalogue.screens);
  assert([...selected].every(route => knownRoutes.includes(route)), 'Every --routes id must exist in the screen catalogue');
  const output = path.join(root, 'artifacts', 'soak');
  await mkdir(output, { recursive: true });
  const runDir = await mkdtemp(path.join(output, 'run-'));
  const record = event => appendFileSync(path.join(runDir, 'samples.jsonl'), JSON.stringify(event) + '\n');
  const clean = error => redactError(error?.message ?? error, accounts);
  const samples = [], visits = [], errors = [], discovered = new Set(), terminals = [];
  let active, started, nextSample, timer, sampling, fatal, ending = false;
  let missedSamples = 0, completedLaps = 0;
  const elapsed = () => started == null ? 0 : Math.round(performance.now() - started);
  const logError = (phase, cause, context = active) => {
    const entry = { phase, context, elapsedMs: elapsed(), message: clean(cause) };
    errors.push(entry); record({ type: 'error', ...entry });
  };
  record({ type: 'start', duration, interval, repeats, routes: [...selected], accounts: accounts.map(account => account.username) });
  console.log(`Soak ${values.minutes} min, samples every ${values['sample-seconds']} s. Output: ${runDir}`);
  try {
    for (const [index, account] of accounts.entries()) {
      active = { account: account.username, stage: 'sign-in' };
      try {
        const { app, launcher } = await openTerminal(path.join(runDir, `terminal-${index + 1}`), configuration,
          message => { if (!ending) fatal ??= clean(message); });
        const terminal = { app, launcher, account: account.username, measure: probes(app), windows: [] };
        terminals.push(terminal);
        launcher.setDefaultTimeout(8_000);
        await signInCredentials(app, launcher, account);
        await waitForModules(launcher, true);
        for await (const window of workspaces(app, launcher)) {
          if (window.error) logError('workspace setup', window.error, { ...active, workspace: window.title });
          else {
            terminal.windows.push(window);
            const routes = await window.page.locator(sidebar).evaluateAll(buttons => buttons.map(button => button.dataset.screenTarget));
            routes.forEach(route => discovered.add(route));
          }
        }
      } catch (error) { logError('account/workspace setup', error); }
    }
    assert(terminals.some(terminal => terminal.windows.length), 'No account opened a workspace');
    const sample = async () => {
      const context = active && { ...active };
      const elapsedMs = elapsed();
      try {
        const measurements = await Promise.all(terminals.map(async terminal => {
          const measurement = await terminal.measure();
          return { ...measurement, metrics: measurement.metrics.map(row => ({ ...row, account: terminal.account })) };
        }));
        const result = { context, elapsedMs, metrics: measurements.flatMap(measurement => measurement.metrics),
          unavailableRenderers: measurements.reduce((sum, measurement) => sum + measurement.unavailableRenderers, 0) };
        samples.push(result); record({ type: 'sample', ...result });
        if (samples.length === 1 || samples.length % 5 === 0) console.log(`${samples.length} samples, ${visits.length} module visits`);
      } catch (error) { logError('sampling', error, context); }
    };
    function schedule() {
      if (ending) return;
      timer = setTimeout(() => {
        if (sampling) { missedSamples++; record({ type: 'missed-sample', elapsedMs: elapsed() }); }
        else {
          sampling = sample().finally(() => { sampling = undefined; });
        }
        nextSample += interval;
        schedule();
      }, Math.max(0, nextSample - performance.now()));
    }
    const assertHealthy = () => assert(!fatal, fatal);
    started = performance.now();
    nextSample = started + interval;
    sampling = sample().finally(() => { sampling = undefined; });
    schedule();
    do {
      const lapStart = visits.length;
      let finishedLap = true;
      accountPass: for (const { account, windows, measure } of terminals) {
        for (const { page, title } of windows) {
          page.setDefaultTimeout(8_000);
          const routes = await page.locator(sidebar).evaluateAll(buttons => buttons.map(button => button.dataset.screenTarget));
          routes.forEach(route => discovered.add(route));
          for (const route of new Set(routes)) {
            if (selected.size && !selected.has(route)) continue;
            if (elapsed() >= duration && visits.length) { finishedLap = false; break accountPass; }
            assertHealthy();
            active = { account, workspace: title, route, stage: 'module' };
            const baseline = routes.includes('app_shell') && route !== 'app_shell' ? 'app_shell' : routes.find(other => other !== route);
            try {
              if (baseline) await navigate(page, baseline);
              const before = (await measure(page)).metrics;
              await navigate(page, route);
              const lists = await within(5_000, 'List scrolling', () => roundTripLists(page));
              const modals = await modalCycles(page, repeats);
              if (baseline) await navigate(page, baseline);
              await sleep(150);
              const after = (await measure(page)).metrics;
              const visit = { ...active, elapsedMs: elapsed(), baseline: baseline ?? route, lists, modals, before, after };
              visits.push(visit); record({ type: 'visit', ...visit });
            } catch (error) {
              logError('module visit', error);
              if (await page.locator(dialogs).first().isVisible()) await page.keyboard.press('Escape').catch(() => {});
            }
          }
        }
      }
      if (finishedLap) completedLaps++;
      assertHealthy();
      assert(visits.length > lapStart || elapsed() >= duration, 'No module visits completed in this account pass');
    } while (elapsed() < duration);
  } catch (error) { logError('run', error); }
  finally {
    ending = true;
    clearTimeout(timer);
    await sampling;
    const runtimeMs = elapsed();
    const sessions = await Promise.all(terminals.map(async ({ app, launcher, account }) => {
      const signedOut = await within(15_000, 'Session sign-out', () => signOut(app, launcher)).catch(error => {
        logError('sign-out', error, { account }); return false;
      });
      await closeTerminal(app);
      return { account, signedOut };
    }));
    const signedOut = sessions.length > 0 && sessions.every(session => session.signedOut);
    const visited = new Set(visits.map(visit => visit.route));
    const unavailable = (selected.size ? [...selected] : knownRoutes).filter(route => !visited.has(route));
    const discoveredUnvisited = [...(selected.size ? selected : discovered)].filter(route => !visited.has(route)).sort();
    const trends = analyze(samples, visits);
    const coverage = { discovered: [...discovered].sort(), visited: [...visited].sort(), unavailable, discoveredUnvisited,
      visits: visits.length, completedLaps, contextualModalCycles: visits.reduce((n, visit) => n + visit.modals.contextual, 0),
      screenModalCycles: visits.reduce((n, visit) => n + visit.modals.screenSpecific, 0),
      accountModalCycles: visits.reduce((n, visit) => n + visit.modals.account, 0),
      listScrolls: visits.reduce((n, visit) => n + visit.lists.scrolled, 0),
      largeListVisits: visits.filter(visit => visit.lists.largestList >= 25).length,
      largestList: Math.max(0, ...visits.map(visit => visit.lists.largestList)) };
    const trendWindowReached = runtimeMs >= minimumTrendSpanMs;
    const passed = runtimeMs >= duration && visits.length > 0 && samples.length > 0 && signedOut &&
      !errors.length && !fatal && !missedSamples && !trends.steadyGrowth.length && !trends.suspects.length &&
      !discoveredUnvisited.length;
    const report = { passed, trendWindowReached, runtimeMs, duration, interval, signedOut, sessions, fatal, samples: samples.length,
      missedSamples, coverage, errors, ...trends };
    writeFileSync(path.join(runDir, 'report.json'), JSON.stringify(report, null, 2) + '\n');
    writeFileSync(path.join(runDir, 'report.md'), [
      '# Electron soak test', '',
      `Ran ${(runtimeMs / 60_000).toFixed(2)} minutes. Collected ${samples.length} samples and completed ${visits.length} module visits.`,
      `Visited ${visited.size} unique screens. ${unavailable.length} requested or catalogue screens were not reached.`,
      `Opened and closed ${coverage.contextualModalCycles} Help, ${coverage.accountModalCycles} account and ${coverage.screenModalCycles} screen-owned modals. Scrolled ${coverage.listScrolls} list or page containers. Largest rendered list had ${coverage.largestList} rows.`, '',
      ...(trendWindowReached ? [] : ['Short verification run. There was insufficient elapsed time to assess trends.', '']),
      '## Sustained process growth', '',
      ...(trends.steadyGrowth.length ? trends.steadyGrowth.map(item => `- ${item.account} ${item.component} ${item.process} ${item.metric} grew by ${item.growth} across ${item.observations} observations.`)
        : ['No process series crossed the sustained-growth thresholds. A trend requires at least five samples from the same process, including warm-up, with at least 15 minutes of post-warm-up observations.']), '',
      '## Screens with repeatable retention', '',
      ...(trends.suspects.length ? trends.suspects.map(item => `- ${item.screen} retained a median of ${item.medianRetained} ${item.component} ${item.metric} over ${item.deltas.length} visits. The baseline rose by ${item.baselineGrowth}.`)
        : ['No screen crossed the repeatable-retention thresholds. Attribution requires at least four paired visits in one process and at least 15 minutes of post-warm-up observations.']), '',
      '## Coverage and failures', '',
      `Missed samples: ${missedSamples}. Confirmed sign-out: ${Boolean(signedOut)}.`,
      ...(discoveredUnvisited.length ? [`Discovered/requested routes without a completed visit: ${discoveredUnvisited.join(', ')}.`] : []),
      ...(unavailable.length ? [`Unreached screens: ${unavailable.join(', ')}.`] : []),
      ...errors.map(error => `- ${error.phase} at ${Math.round(error.elapsedMs / 1000)} s (${error.context?.route ?? error.context?.account ?? 'launcher'}): ${error.message.split('\n')[0]}`),
      ...(fatal ? [`- Electron health failure: ${fatal}`] : []), '',
      'Increases are leak candidates. Cache warming, live data and renderer replacement can affect the measurements. See `samples.jsonl` for raw probes.', '',
    ].join('\n'));
    record({ type: 'result', ...report });
    console.log(`${passed ? 'Completed' : 'Soak flagged findings or incomplete checks'}. Report: ${path.join(runDir, 'report.md')}`);
    if (!passed) process.exitCode = 1;
  }
}

run().catch(error => { console.error(error.message); process.exitCode = 1; });
