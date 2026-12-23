import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';

const { values } = parseArgs({ options: {
  local: { type: 'boolean' }, smoke: { type: 'boolean' }, plan: { type: 'boolean' }, help: { type: 'boolean' },
} });
if (values.help) {
  console.log('npm run test:release -- [--local | --smoke] [--plan]');
  process.exit(0);
}
assert(!(values.local && values.smoke), 'Choose either --local or --smoke');
const root = path.resolve(import.meta.dirname, '..');
const mode = values.local ? 'local' : values.smoke ? 'smoke' : 'release';
const dev = Boolean(process.env.HASPATAAL_QA_DEV_CONFIG && process.env.HASPATAAL_QA_ACCOUNTS);
const db = Boolean(process.env.PGSERVICE || process.env.PGDATABASE);
const needDev = 'Authorized HASPATAAL_QA_DEV_CONFIG and HASPATAAL_QA_ACCOUNTS are required';
const needDb = 'Authorized read-only PGSERVICE or PGDATABASE and qa_invariants views are required';
const stage = (id, script, args = [], blocked) => ({ id, script, args, blocked, status: 'pending' });
const stages = [stage('DEV build', 'build'), stage('Unit and contract tests', 'test')];
if (mode === 'release') stages.push(stage('Complete handbook media', 'check:help', ['--require-complete-media']));
const faultArgs = values.local || !dev ? ['--local'] : [];
stages.push(stage('Fault and restart scenarios', 'test:failures', faultArgs));
if (!values.local) {
  if (!dev) stages.push(stage('Authenticated fault scenarios', 'test:failures', [], needDev));
  stages.push(
    stage('Electron E2E', 'test:electron', ['--synthetic-dev', '--once-per-route'], dev ? undefined : needDev),
    stage('Database audit after E2E', 'test:invariants', ['--database'], dev && db ? undefined : [!dev && needDev, !db && needDb].filter(Boolean).join('. ')),
    stage('Seeded monkey', 'test:monkey', ['--seed', '20261206', ...(values.smoke ? ['--actions', '50'] : [])], dev ? undefined : needDev),
    stage('Database audit after monkey', 'test:invariants', ['--database'], dev && db ? undefined : [!dev && needDev, !db && needDb].filter(Boolean).join('. ')),
    stage('Electron soak', 'test:soak', values.smoke ? ['--minutes', '0.6', '--sample-seconds', '5'] : [], dev ? undefined : needDev),
  );
}

const command = ({ script, args }) => ['npm', 'run', script, ...(args.length ? ['--', ...args] : [])].join(' ');
if (values.plan) {
  for (const item of stages) console.log(`${command(item)}${item.blocked ? ' [blocked: ' + item.blocked + ']' : ''}`);
  process.exit(0);
}
assert(process.env.npm_execpath, 'Start through npm run test:release');
const directory = path.join(root, 'artifacts', 'release-check');
await mkdir(directory, { recursive: true });
const run = await mkdtemp(path.join(directory, `${mode}-`));
const resultFile = path.join(run, 'report.json');
const report = { mode, startedAt: new Date().toISOString(), stages };
const save = () => writeFile(resultFile, JSON.stringify(report, null, 2) + '\n');
const terminalEnv = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^PG[A-Z]/i.test(key)));

function runStage(item) {
  const { script, args } = item;
  const env = script === 'test:invariants' ? process.env : { ...terminalEnv };
  if (values.smoke && script === 'test:electron') {
    env.HASPATAAL_QA_ONLY_ROUTES ??= '["registration","patient_search","report_incident"]';
  }
  return new Promise(resolve => {
    const child = spawn(process.execPath, [process.env.npm_execpath, 'run', script, ...(args.length ? ['--', ...args] : [])],
      { cwd: root, env, stdio: 'inherit' });
    child.once('error', error => resolve({ error: error.code ?? 'spawn_failed' }));
    child.once('close', (exitCode, signal) => resolve({ exitCode, signal }));
  });
}

await save();
for (const item of stages) {
  if (!item.blocked && item.script !== 'build' && item.script !== 'test' && item.script !== 'check:help' &&
      stages[0].status !== 'passed') item.blocked = 'DEV build failed';
  if (item.blocked) item.status = 'blocked';
  else {
    item.status = 'running';
    await save();
    console.log(`\n${command(item)}`);
    Object.assign(item, await runStage(item));
    item.status = item.exitCode === 0 ? 'passed' : item.script === 'test:invariants' && item.exitCode === 2 ? 'blocked' : 'failed';
  }
  console.log(`${item.status.toUpperCase()} ${item.id}${item.blocked ? ' — ' + item.blocked : ''}`);
  await save();
}
report.finishedAt = new Date().toISOString();
report.status = stages.some(item => item.status === 'failed') ? 'failed' : stages.some(item => item.status === 'blocked') ? 'blocked' : 'passed';
await save();
console.log(`Release test summary: ${resultFile}`);
process.exitCode = { passed: 0, failed: 1, blocked: 2 }[report.status];
