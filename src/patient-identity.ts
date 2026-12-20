import type {
  QueueBoardEntryOut,
  ReceptionCashBackOut,
} from "./generated/queue_management";
import type { InvoiceListItemOut } from "./generated/receivables";
import type { ApprovalOut } from "./generated/approval_queue";

export interface FormattedQueueEntry {
  tokenNo: number;
  ticketNumber: string;
  patientName: string;
  mrn: string;
}

export function formatQueueBoardEntry(
  entry: Pick<QueueBoardEntryOut, "token_no" | "ticket_number" | "patient_name" | "mrn">,
): FormattedQueueEntry {
  return {
    tokenNo: entry.token_no,
    ticketNumber: entry.ticket_number,
    patientName: entry.patient_name,
    mrn: entry.mrn,
  };
}

export interface FormattedCashBackRow {
  ticketNumber: string;
  patientName: string;
  mrn: string;
  amountText: string;
  kind: ReceptionCashBackOut["kind"];
}

export function formatCashBackRow(
  prompt: Pick<ReceptionCashBackOut, "ticket_number" | "patient_name" | "mrn" | "amount" | "kind">,
  currency?: string,
): FormattedCashBackRow {
  return {
    ticketNumber: prompt.ticket_number,
    patientName: prompt.patient_name,
    mrn: prompt.mrn,
    amountText: currency ? `${currency} ${prompt.amount}` : String(prompt.amount),
    kind: prompt.kind,
  };
}

export interface FormattedInvoiceParty {
  kind: "patient" | "walkin";
  primary: string;
  mrn: string | null;
  mobile: string | null;
  fallbackLabel: "Walk-in" | null;
}

/**
 * Formats whom an invoice bills using only the server-resolved identity fields
 * (patient_name / mrn — already the master's after a merge — or the walk-in's
 * walkin_customer_name / walkin_customer_mobile). Never uses patient_id as identity.
 */
export function formatInvoiceBillingParty(
  invoice: Pick<
    InvoiceListItemOut,
    "patient_id" | "patient_name" | "mrn" | "walkin_customer_name" | "walkin_customer_mobile"
  >,
): FormattedInvoiceParty {
  const patientName = invoice.patient_name?.trim() || null;
  const mrn = invoice.mrn?.trim() || null;
  if (invoice.patient_id !== null || patientName || mrn) {
    return {
      kind: "patient",
      primary: patientName || "Patient",
      mrn,
      mobile: null,
      fallbackLabel: null,
    };
  }
  const walkinName = invoice.walkin_customer_name?.trim() || null;
  const walkinMobile = invoice.walkin_customer_mobile?.trim() || null;
  if (walkinName && walkinMobile) {
    return {
      kind: "walkin",
      primary: walkinName,
      mrn: null,
      mobile: walkinMobile,
      fallbackLabel: null,
    };
  }
  if (walkinName) {
    return {
      kind: "walkin",
      primary: walkinName,
      mrn: null,
      mobile: null,
      fallbackLabel: "Walk-in",
    };
  }
  return {
    kind: "walkin",
    primary: "Walk-in",
    mrn: null,
    mobile: walkinMobile,
    fallbackLabel: null,
  };
}

export interface FormattedApprovalPatient {
  patientName: string | null;
  mrn: string | null;
}

/**
 * Returns patient identity for an approval request only when patient_id is set.
 * Non-patient requests (cash drops, payables, ward indents, policy changes) return null.
 */
export function formatApprovalPatient(
  row: Pick<ApprovalOut, "patient_id" | "patient_name" | "mrn">,
): FormattedApprovalPatient | null {
  if (row.patient_id === null) return null;
  const patientName = row.patient_name?.trim() || null;
  const mrn = row.mrn?.trim() || null;
  if (!patientName && !mrn) return null;
  return { patientName, mrn };
}

export const QUEUE_BOARD_REFRESH_EVENTS = new Set([
  "opd.queue.updated",
  "opd.ticket.status_changed",
  "ticket.forfeited",
  "refund.ready",
  "waiver.refund_order.ready",
]);

export function isQueueBoardRefreshEvent(eventType: string): boolean {
  return QUEUE_BOARD_REFRESH_EVENTS.has(eventType);
}
