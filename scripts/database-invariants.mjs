import assert from 'node:assert/strict';
import { execFile, spawn } from 'node:child_process';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs, promisify } from 'node:util';

const root = path.resolve(import.meta.dirname, '..');
const columns = {
  bills: ['bill_id', 'gross_total'],
  bill_lines: ['bill_id', 'line_total'],
  stock: ['stock_id', 'quantity'],
  patients: ['patient_id', 'mrn'],
  doctors: ['doctor_id'],
  prescriptions: ['prescription_id', 'patient_id', 'prescriber_id'],
};
const validId = value => typeof value === 'string' && value.trim().length > 0;
const zero = { coefficient: 0n, scale: 0 };

function decimal(value) {
  if (typeof value !== 'string' || !/^-?\d+(?:\.\d+)?$/.test(value)) return null;
  const [whole, fraction = ''] = value.split('.');
  return { coefficient: BigInt(whole + fraction), scale: fraction.length };
}

function add(left, right) {
  const scale = Math.max(left.scale, right.scale);
  return { scale, coefficient: left.coefficient * 10n ** BigInt(scale - left.scale) +
    right.coefficient * 10n ** BigInt(scale - right.scale) };
}

function format({ coefficient, scale }) {
  const digits = String(coefficient < 0n ? -coefficient : coefficient).padStart(scale + 1, '0');
  const width = digits.length - scale;
  return (coefficient < 0n ? '-' : '') + digits.slice(0, width) + (scale ? '.' + digits.slice(width) : '');
}

export function checkSnapshot(snapshot) {
  assert(snapshot?.version === 1, 'Expected database invariant snapshot version 1');
  assert(typeof snapshot.captured_at === 'string' && Number.isFinite(Date.parse(snapshot.captured_at)),
    'Snapshot needs a valid captured_at timestamp');
  for (const [table, fields] of Object.entries(columns)) {
    assert(Array.isArray(snapshot[table]), `Snapshot is missing the ${table} array`);
    snapshot[table].forEach((row, index) => {
      assert(row && typeof row === 'object' && fields.every(field => Object.hasOwn(row, field)),
        `Snapshot ${table} row ${index + 1} is missing required columns`);
      assert(fields.every(field => row[field] === null || typeof row[field] === 'string'),
        `Snapshot ${table} row ${index + 1} must use text or null for audit fields`);
    });
  }

  const violations = [];
  const report = (invariant, row, code, detail = {}) => violations.push({ invariant, row: row + 1, code, ...detail });
  const { bills, bill_lines: lines, stock, patients, doctors, prescriptions } = snapshot;
  const billIds = new Set();
  bills.forEach(({ bill_id: id }, index) => {
    if (!validId(id)) report('bill_total', index, 'missing_bill_id');
    else if (billIds.has(id)) report('bill_total', index, 'duplicate_bill_id', { bill_id: id });
    else billIds.add(id);
  });
  const sums = new Map();
  const invalidBills = new Set();
  lines.forEach(({ bill_id: id, line_total: value }, index) => {
    if (!billIds.has(id)) report('bill_total', index, 'orphan_bill_line', { bill_id: id });
    const amount = decimal(value);
    if (amount) sums.set(id, add(sums.get(id) ?? zero, amount));
    else {
      invalidBills.add(id);
      report('bill_total', index, 'invalid_line_total', { bill_id: id });
    }
  });
  bills.forEach(({ bill_id: id, gross_total: value }, index) => {
    const actual = decimal(value);
    if (!actual) report('bill_total', index, 'invalid_bill_total', { bill_id: id });
    else if (validId(id) && !invalidBills.has(id)) {
      const expected = sums.get(id) ?? zero;
      if (add(expected, { ...actual, coefficient: -actual.coefficient }).coefficient !== 0n) {
        report('bill_total', index, 'bill_total_mismatch', { bill_id: id, expected: format(expected), actual: format(actual) });
      }
    }
  });
  stock.forEach(({ stock_id: id, quantity }, index) => {
    const balance = decimal(quantity);
    if (!balance) report('nonnegative_stock', index, 'invalid_stock_quantity', { stock_id: id });
    else if (balance.coefficient < 0n) report('nonnegative_stock', index, 'negative_stock', { stock_id: id, quantity });
  });
  const patientIds = new Set();
  const mrns = new Map();
  patients.forEach(({ patient_id: id, mrn }, index) => {
    if (!validId(id)) report('unique_patient_ids', index, 'missing_patient_id');
    else if (patientIds.has(id)) report('unique_patient_ids', index, 'duplicate_patient_id', { patient_id: id });
    else patientIds.add(id);
    if (!validId(mrn)) report('unique_patient_ids', index, 'missing_mrn', { patient_id: id });
    else if (mrns.has(mrn)) report('unique_patient_ids', index, 'duplicate_mrn', { patient_id: id, first_row: mrns.get(mrn) });
    else mrns.set(mrn, index + 1);
  });
  const doctorIds = new Set(doctors.map(row => row.doctor_id).filter(validId));
  prescriptions.forEach(({ prescription_id: id, patient_id: patient, prescriber_id: doctor }, index) => {
    if (!patientIds.has(patient)) report('prescription_links', index, 'missing_prescription_patient', { prescription_id: id, patient_id: patient });
    if (!doctorIds.has(doctor)) report('prescription_links', index, 'missing_prescription_prescriber', { prescription_id: id, prescriber_id: doctor });
  });

  const checked = {
    bill_total: bills.length + lines.length,
    nonnegative_stock: stock.length,
    unique_patient_ids: patients.length,
    prescription_links: prescriptions.length,
  };
  const checks = Object.entries(checked).map(([invariant, rows]) => {
    const failures = violations.filter(v => v.invariant === invariant).length;
    return { invariant, rows, violations: failures, status: failures ? 'failed' : rows ? 'passed' : 'no_records' };
  });
  return { captured_at: snapshot.captured_at, status: violations.length ? 'failed' :
    checks.every(check => check.status === 'no_records') ? 'incomplete' : 'passed', checks, violations };
}

function runSuite(name, args) {
  return new Promise(resolve => {
    const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^PG[A-Z]/i.test(key)));
    const child = spawn(process.execPath, [process.env.npm_execpath, 'run', name, '--', ...args],
      { cwd: root, env, stdio: 'inherit' });
    child.once('error', error => resolve({ name, error: error.code ?? 'spawn_failed' }));
    child.once('close', (exitCode, signal) => resolve({ name, exitCode, signal }));
  });
}

async function readSnapshot(file) {
  if (file) return JSON.parse(await readFile(path.resolve(file), 'utf8'));
  const exec = promisify(execFile);
  // Credentials and connection settings come from libpq, never from command arguments.
  const result = await exec('psql', ['-X', '-qAtw', '-v', 'ON_ERROR_STOP=1', '-f',
    path.join(import.meta.dirname, 'database-invariants.sql')], {
    cwd: root, env: { ...process.env, PGCLIENTENCODING: 'UTF8' }, timeout: 120_000, maxBuffer: 128 * 1024 * 1024,
  })
    .catch(error => {
      if (error.code === 'ENOENT') throw new Error('psql is unavailable. Install the client or audit a backend snapshot with --snapshot.');
      throw new Error('PostgreSQL snapshot failed. Check the read-only connection and qa_invariants views.');
    });
  return JSON.parse(result.stdout);
}

async function main() {
  const args = process.argv.slice(2);
  const separator = args.indexOf('--');
  const suiteArgs = separator === -1 ? [] : args.splice(separator).slice(1);
  const { values } = parseArgs({ args, options: {
    database: { type: 'boolean' }, snapshot: { type: 'string' }, after: { type: 'string' }, help: { type: 'boolean' },
  } });
  if (values.help) {
    console.log('npm run test:invariants -- (--database | --snapshot <file>) [--after <suite> -- <suite arguments>]');
    return;
  }
  assert(Boolean(values.database) !== Boolean(values.snapshot), 'Choose --database or --snapshot <file>');
  assert(!suiteArgs.length || values.after, 'Suite arguments require --after');
  if (values.database) assert(process.env.PGSERVICE || process.env.PGDATABASE,
    'Set PGSERVICE or PGDATABASE for the read-only DEV database connection');
  if (values.after) {
    assert(values.database, '--after requires --database so the snapshot is captured after the suite');
    assert(['test:ui', 'test:electron', 'test:foundation', 'test:registration', 'test:monkey', 'test:soak'].includes(values.after),
      'Unknown Electron test suite');
    assert(process.env.npm_execpath, 'Run --after through npm run test:invariants');
  }

  const dir = path.join(root, 'artifacts', 'database-invariants');
  await mkdir(dir, { recursive: true });
  const run = await mkdtemp(path.join(dir, 'run-'));
  const suite = values.after ? await runSuite(values.after, suiteArgs) : null;
  let audit;
  try { audit = checkSnapshot(await readSnapshot(values.snapshot)); }
  catch (error) {
    // JSON parser messages can echo snapshot contents.
    audit = { status: 'incomplete', checks: [], violations: [], error: error instanceof SyntaxError ? 'Invalid snapshot JSON' : error.message };
  }
  const file = path.join(run, 'report.json');
  await writeFile(file, JSON.stringify({ source: values.database ? 'postgresql' : 'snapshot', suite, ...audit }, null, 2) + '\n');
  for (const check of audit.checks) console.log(`${check.invariant}: ${check.status} (${check.rows} rows, ${check.violations} violations)`);
  if (audit.error) console.error(audit.error);
  for (const violation of audit.violations) console.error(JSON.stringify(violation));
  console.log(`Database audit ${audit.status}. Report: ${file}`);
  if (suite && suite.exitCode !== 0) console.error(`${suite.name} failed (${suite.exitCode ?? suite.signal ?? suite.error})`);
  process.exitCode = audit.status === 'incomplete' ? 2 : audit.status === 'failed' || (suite && suite.exitCode !== 0) ? 1 : 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main().catch(error => { console.error(error.message); process.exitCode = 2; });
}
