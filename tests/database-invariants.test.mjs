import assert from 'node:assert/strict';
import test from 'node:test';
import { checkSnapshot } from '../scripts/database-invariants.mjs';

function snapshot(overrides = {}) {
  return {
    version: 1, captured_at: '2026-12-06T00:00:00Z',
    bills: [{ bill_id: 'ipd:1', gross_total: '9007199254740993.000' }],
    bill_lines: [
      { bill_id: 'ipd:1', line_total: '9007199254740992.01' },
      { bill_id: 'ipd:1', line_total: '1.00' },
      { bill_id: 'ipd:1', line_total: '-0.010' },
    ],
    stock: [{ stock_id: 'batch:1', quantity: '0.000' }],
    patients: [{ patient_id: '1', mrn: 'SYNTHETIC-1' }],
    doctors: [{ doctor_id: '2' }],
    prescriptions: [{ prescription_id: '3', patient_id: '1', prescriber_id: '2' }],
    ...overrides,
  };
}

test('exact decimal sums, zero stock and linked prescriptions pass', () => {
  const report = checkSnapshot(snapshot());
  assert.equal(report.status, 'passed');
  assert.deepEqual(report.violations, []);
  assert(report.checks.every(check => check.status === 'passed'));
});

test('reports every violated invariant without echoing MRNs', () => {
  const report = checkSnapshot(snapshot({
    bills: [{ bill_id: 'ipd:1', gross_total: '10.01' }],
    bill_lines: [
      { bill_id: 'ipd:1', line_total: '10.00' },
      { bill_id: 'ipd:5', line_total: '100.00' },
    ],
    stock: [{ stock_id: 'batch:1', quantity: '-0.0001' }, { stock_id: 'batch:2', quantity: 'NaN' }],
    patients: [
      { patient_id: '1', mrn: 'SYNTHETIC-1' },
      { patient_id: '1', mrn: 'SYNTHETIC-2' },
      { patient_id: '2', mrn: 'SYNTHETIC-1' },
    ],
    prescriptions: [{ prescription_id: '3', patient_id: '999', prescriber_id: null }],
  }));
  assert.equal(report.status, 'failed');
  assert.deepEqual(report.violations.map(item => item.code).sort(), [
    'bill_total_mismatch', 'duplicate_mrn', 'duplicate_patient_id', 'invalid_stock_quantity',
    'missing_prescription_patient', 'missing_prescription_prescriber', 'negative_stock', 'orphan_bill_line',
  ]);
  assert.deepEqual(report.violations.find(item => item.code === 'bill_total_mismatch'), {
    invariant: 'bill_total', row: 1, code: 'bill_total_mismatch', bill_id: 'ipd:1', expected: '10.00', actual: '10.01',
  });
  assert(!JSON.stringify(report).includes('SYNTHETIC-1'));
});

test('invalid totals, missing collections and empty coverage cannot silently pass', () => {
  const badLine = checkSnapshot(snapshot({ bill_lines: [{ bill_id: 'ipd:1', line_total: null }] }));
  assert.deepEqual(badLine.violations.map(item => item.code), ['invalid_line_total']);
  assert.throws(() => checkSnapshot(snapshot({ stock: undefined })), /missing the stock array/);
  assert.throws(() => checkSnapshot(snapshot({ bills: [{ bill_id: 'ipd:1', gross_total: 100 }] })), /text or null/);
  const empty = checkSnapshot(snapshot({ bills: [], bill_lines: [], stock: [], patients: [], doctors: [], prescriptions: [] }));
  assert.equal(empty.status, 'incomplete');
  assert(empty.checks.every(check => check.status === 'no_records'));
});
