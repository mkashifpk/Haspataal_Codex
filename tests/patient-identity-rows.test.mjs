import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  formatApprovalPatient,
  formatCashBackRow,
  formatInvoiceBillingParty,
  formatQueueBoardEntry,
  isQueueBoardRefreshEvent,
} from "../src/patient-identity.ts";

test("queue_management rule:d4bd408dfb formats queue entries and cash-back rows directly from board payload", () => {
  const mockedBoard = {
    queues: [
      {
        queue_group: "department:1",
        doctor_id: null,
        doctor_name: null,
        department_id: 1,
        department_name: "General Medicine",
        waiting: 1,
        in_consultation: 0,
        entries: [
          {
            queue_id: 21,
            ticket_id: 201,
            ticket_number: "OPD-2026-000201",
            token_no: 4,
            patient_id: 301,
            mrn: "MRN-2026-000301",
            patient_name: "Ayesha Siddiqui",
            status: "Waiting",
            priority: 0,
            payment_status: "Paid",
            approval_lock: "None",
          },
        ],
      },
    ],
    deferred: [],
    awaiting_approval: [],
    // Cash-back row whose ticket_id (999) is in NO queue, deferred, or awaiting_approval array.
    cash_back_prompts: [
      {
        ticket_id: 999,
        ticket_number: "OPD-2026-000999",
        patient_id: 405,
        mrn: "MRN-2026-000405",
        patient_name: "Usman Tariq",
        kind: "Refund",
        id: 77,
        amount: 1200,
      },
    ],
  };

  const entryRow = formatQueueBoardEntry(mockedBoard.queues[0].entries[0]);
  assert.deepEqual(entryRow, {
    tokenNo: 4,
    ticketNumber: "OPD-2026-000201",
    patientName: "Ayesha Siddiqui",
    mrn: "MRN-2026-000301",
  });

  // Confirm the cash-back ticket is absent from every other board list.
  const otherTicketIds = new Set([
    ...mockedBoard.queues.flatMap((q) => q.entries.map((e) => e.ticket_id)),
    ...mockedBoard.deferred.map((s) => s.ticket_id),
    ...mockedBoard.awaiting_approval.map((s) => s.ticket_id),
  ]);
  assert.equal(otherTicketIds.has(999), false);

  const cashBackRow = formatCashBackRow(mockedBoard.cash_back_prompts[0], "PKR");
  assert.deepEqual(cashBackRow, {
    ticketNumber: "OPD-2026-000999",
    patientName: "Usman Tariq",
    mrn: "MRN-2026-000405",
    amountText: "PKR 1200",
    kind: "Refund",
  });

  // Realtime events listed in get_event refreshes for GET /opd-queues/reception-dashboard.
  assert.equal(isQueueBoardRefreshEvent("refund.ready"), true);
  assert.equal(isQueueBoardRefreshEvent("waiver.refund_order.ready"), true);
  assert.equal(isQueueBoardRefreshEvent("opd.queue.updated"), true);
  assert.equal(isQueueBoardRefreshEvent("opd.ticket.status_changed"), true);
  assert.equal(isQueueBoardRefreshEvent("unrelated.event"), false);

  const qmSource = fs.readFileSync(
    new URL("../src/screens/QueueManagement.tsx", import.meta.url),
    "utf8",
  );
  assert.doesNotMatch(qmSource, /deferred\.find\(/);
  assert.doesNotMatch(qmSource, /awaiting_approval\.find\(/);
  assert.doesNotMatch(qmSource, /\/opd-tickets\/\$\{p\.ticket_id\}/);
  assert.match(qmSource, /formatQueueBoardEntry\(e\)/);
  assert.match(qmSource, /formatCashBackRow\(p,\s*currency\)/);

  const appSource = fs.readFileSync(
    new URL("../src/App.tsx", import.meta.url),
    "utf8",
  );
  assert.match(appSource, /if\s*\(e\.type === "event"\)\s*\{\s*setRevision\(\(n\) => n \+ 1\);/);
});

test("receivables rule:5376bd4565 handles OPD invoice, merged patient invoice, and walk-in OTC sales without patient_id identity", () => {
  const opdInvoice = {
    invoice_id: 1,
    invoice_no: "INV-2026-000001",
    invoice_type: "OPD",
    patient_id: 10,
    mrn: "MRN-2026-000010",
    patient_name: "Amina Bibi",
    walkin_customer_name: null,
    walkin_customer_mobile: null,
    status: "Open",
    net_payable: 1000,
    amount_paid: 0,
    amount_refunded: 0,
    waiver_amount: 0,
    waiver_dispensed_amount: 0,
    credit_amount: 0,
    balance_due: 1000,
    created_at: "2026-12-20T09:00:00Z",
    admission_id: null,
    ticket_id: 10,
  };
  assert.deepEqual(formatInvoiceBillingParty(opdInvoice), {
    kind: "patient",
    primary: "Amina Bibi",
    mrn: "MRN-2026-000010",
    mobile: null,
    fallbackLabel: null,
  });

  // After a merge, patient_id stays the old merged profile ID while name/MRN are the master's.
  const mergedInvoice = {
    ...opdInvoice,
    invoice_id: 2,
    invoice_no: "INV-2026-000002",
    patient_id: 101,
    mrn: "MRN-2026-000005",
    patient_name: "Master Record",
  };
  const mergedParty = formatInvoiceBillingParty(mergedInvoice);
  assert.deepEqual(mergedParty, {
    kind: "patient",
    primary: "Master Record",
    mrn: "MRN-2026-000005",
    mobile: null,
    fallbackLabel: null,
  });
  assert.equal(JSON.stringify(mergedParty).includes("101"), false);

  // Walk-in OTC sale with name and mobile
  const otcFull = {
    ...opdInvoice,
    invoice_id: 3,
    invoice_no: "INV-2026-000003",
    invoice_type: "OTC",
    patient_id: null,
    mrn: null,
    patient_name: null,
    walkin_customer_name: "Tariq Mehmood",
    walkin_customer_mobile: "03001234567",
    ticket_id: null,
  };
  assert.deepEqual(formatInvoiceBillingParty(otcFull), {
    kind: "walkin",
    primary: "Tariq Mehmood",
    mrn: null,
    mobile: "03001234567",
    fallbackLabel: null,
  });

  // Walk-in OTC sale with mobile only
  assert.deepEqual(
    formatInvoiceBillingParty({ ...otcFull, walkin_customer_name: null }),
    {
      kind: "walkin",
      primary: "Walk-in",
      mrn: null,
      mobile: "03001234567",
      fallbackLabel: null,
    },
  );

  // Walk-in OTC sale with name only
  assert.deepEqual(
    formatInvoiceBillingParty({ ...otcFull, walkin_customer_mobile: null }),
    {
      kind: "walkin",
      primary: "Tariq Mehmood",
      mrn: null,
      mobile: null,
      fallbackLabel: "Walk-in",
    },
  );

  // Walk-in OTC sale with neither name nor mobile
  assert.deepEqual(
    formatInvoiceBillingParty({
      ...otcFull,
      walkin_customer_name: null,
      walkin_customer_mobile: null,
    }),
    {
      kind: "walkin",
      primary: "Walk-in",
      mrn: null,
      mobile: null,
      fallbackLabel: null,
    },
  );

  const recSource = fs.readFileSync(
    new URL("../src/screens/Receivables.tsx", import.meta.url),
    "utf8",
  );
  assert.doesNotMatch(recSource, /\bgetPatient\b/);
  assert.doesNotMatch(recSource, /\/patients\//);
  assert.doesNotMatch(recSource, /Patient #\$\{/);
  assert.equal((recSource.match(/formatInvoiceBillingParty\(/g) || []).length, 3);
});

test("approval_queue & charity_approvals rule:110bbdd0d3 show patient identity only when patient_id is set", () => {
  const refundRequest = {
    request_id: 50,
    approval_type: "Refund",
    required_permission: "opd.refund.approve",
    requester_id: 3,
    requester_name: "Receptionist",
    subject_type: "opd_ticket",
    subject_id: 12,
    patient_id: 12,
    mrn: "MRN-2026-000012",
    patient_name: "Bilal Ahmed",
    amount: 500,
    summary: "OPD refund request",
    payload_jsonb: {},
    is_elevated: false,
    status: "Pending",
    decided_by: null,
    decided_by_name: null,
    decided_at: null,
    decision_note: null,
    solo_self_approved: false,
    requested_at: "2026-12-20T09:00:00Z",
    can_decide: true,
    decide_blocked: null,
    self_decision: null,
  };
  assert.deepEqual(formatApprovalPatient(refundRequest), {
    patientName: "Bilal Ahmed",
    mrn: "MRN-2026-000012",
  });

  const charityRequest = {
    ...refundRequest,
    request_id: 51,
    approval_type: "PharmacyCharityOverride",
    patient_id: 14,
    mrn: "MRN-2026-000014",
    patient_name: "Zainab Noor",
  };
  assert.deepEqual(formatApprovalPatient(charityRequest), {
    patientName: "Zainab Noor",
    mrn: "MRN-2026-000014",
  });

  // Non-patient requests return null (show nothing).
  const cashDropRequest = {
    ...refundRequest,
    request_id: 52,
    approval_type: "LargeCashDrop",
    subject_type: "cash_shift",
    subject_id: 4,
    patient_id: null,
    mrn: null,
    patient_name: null,
    amount: 120000,
    summary: "Large cash drop",
  };
  assert.equal(formatApprovalPatient(cashDropRequest), null);

  const payableRequest = {
    ...cashDropRequest,
    request_id: 53,
    approval_type: "APPayment",
    subject_type: "ap_payable",
    subject_id: 9,
  };
  assert.equal(formatApprovalPatient(payableRequest), null);

  const approvalsSource = fs.readFileSync(
    new URL("../src/screens/Approvals.tsx", import.meta.url),
    "utf8",
  );
  assert.equal((approvalsSource.match(/formatApprovalPatient\(/g) || []).length, 3);
});
