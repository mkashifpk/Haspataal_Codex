import { DialogFrame } from "../components";
import { bilingual as symbolLabel } from "../i18n";
import { UiIcon } from "../UiIcon";
import { formatApprovalPatient } from "../patient-identity";
import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  glAccounts,
  glLedger,
  addVendor,
  listShifts,
  getShift,
  cashDrop,
  listApprovals,
  apQueue,
  settleAp,
  listReturnsPharmacyAdminSupplier,
  getReturn,
  returnNote,
  confirmCredit,
  refuseCredit,
  type GlAccountOut,
  type LedgerEntryOut,
  type VendorIn,
  type VendorOut,
  type CashShiftListItemOut,
  type CashShiftSummaryOut,
  type ApprovalOut,
  type PayableQueueItemOut,
  type SupplierReturnOut,
  type CashDropIn,
  type SettleApIn,
  type SupplierCreditIn,
  type SupplierRefusalIn,
} from "../generated/accountant_cockpit";
import { publicSettings } from "../generated/app_shell";
import {
  getAccountantCockpitCapabilityView,
  isDualApprovalRequiredForCashDrop,
  isDualApprovalRequiredForApSettlement,
  validateDualApprover,
  validateCashDrop,
  validateApSettlement,
  validateSupplierCreditConfirmation,
  validateSupplierRefusal,
  ACCOUNTANT_ERROR_MESSAGES,
  DEFAULT_LARGE_CASH_THRESHOLD,
} from "../accountant-cockpit-policy";

export interface AccountantCockpitProps {
  user?: {
    username?: string;
    name?: string;
    user_id?: number;
    roles?: string[];
    permissions?: string[];
  } | null;
  establishment?: any;
  connected?: boolean;
  timeZone?: string;
  onNavigate?: (screenId: string) => void;
  onNavigateScreen?: (screenId: string) => void;
}

type ActivePane = "gl" | "shifts" | "ap" | "approvals";

export const AccountantCockpit: React.FC<AccountantCockpitProps> = ({
  user,
  establishment,
  connected = true,
  timeZone = "Asia/Karachi",
  onNavigate,
  onNavigateScreen,
}) => {
  const capabilityView = useMemo(
    () => getAccountantCockpitCapabilityView(establishment),
    [establishment]
  );

  const currentUser = useMemo(
    () => ({
      username: user?.username || "demo.accountant",
      user_id: user?.user_id,
      name: user?.name || user?.username || "Accountant",
    }),
    [user]
  );

  // Settings & Threshold
  const [largeCashThreshold, setLargeCashThreshold] = useState<number>(DEFAULT_LARGE_CASH_THRESHOLD);

  // Navigation / Panes
  const [activePane, setActivePane] = useState<ActivePane>("gl");

  // Realtime Status
  const [realtimeState, setRealtimeState] = useState<"Live" | "Reconnecting">("Live");
  const [globalError, setGlobalError] = useState<{ code?: string; message: string; messageUr?: string } | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  // -------------------------------------------------------------
  // Pane 1: General Ledger & Chart of Accounts & Vendors
  // -------------------------------------------------------------
  const [accounts, setAccounts] = useState<GlAccountOut[]>([]);
  const [ledgerEntries, setLedgerEntries] = useState<LedgerEntryOut[]>([]);
  const [selectedAccountFilter, setSelectedAccountFilter] = useState<string>("");
  const [glDateFrom, setGlDateFrom] = useState<string>("");
  const [glDateTo, setGlDateTo] = useState<string>("");
  const [isLoadingLedger, setIsLoadingLedger] = useState<boolean>(false);

  // Add Vendor Modal
  const [showAddVendorModal, setShowAddVendorModal] = useState<boolean>(false);
  const [vendorForm, setVendorForm] = useState<VendorIn>({
    name: "",
    vendor_type: "PharmacySupplier",
    contact_name: "",
    phone: "",
    address: "",
    tax_number: "",
    cnic: "",
  });
  const [isSubmittingVendor, setIsSubmittingVendor] = useState<boolean>(false);

  // -------------------------------------------------------------
  // Pane 2: Cash Shifts & Cash Drops
  // -------------------------------------------------------------
  const [shifts, setShifts] = useState<CashShiftListItemOut[]>([]);
  const [shiftStatusFilter, setShiftStatusFilter] = useState<string>("All");
  const [isLoadingShifts, setIsLoadingShifts] = useState<boolean>(false);

  // Shift Detail Modal
  const [selectedShiftSummary, setSelectedShiftSummary] = useState<CashShiftSummaryOut | null>(null);
  const [isLoadingShiftDetail, setIsLoadingShiftDetail] = useState<boolean>(false);

  // Cash Drop Modal
  const [shiftForDrop, setShiftForDrop] = useState<CashShiftListItemOut | null>(null);
  const [dropCountedCash, setDropCountedCash] = useState<string>("");
  const [dropNote, setDropNote] = useState<string>("");
  const [dropSecondUsername, setDropSecondUsername] = useState<string>("");
  const [dropSecondPassword, setDropSecondPassword] = useState<string>("");
  const [isSubmittingDrop, setIsSubmittingDrop] = useState<boolean>(false);

  // -------------------------------------------------------------
  // Pane 3: Accounts Payable & Supplier Returns
  // -------------------------------------------------------------
  const [payables, setPayables] = useState<PayableQueueItemOut[]>([]);
  const [apStatusFilter, setApStatusFilter] = useState<string>("All");
  const [isLoadingPayables, setIsLoadingPayables] = useState<boolean>(false);

  const [supplierReturns, setSupplierReturns] = useState<SupplierReturnOut[]>([]);
  const [returnStatusFilter, setReturnStatusFilter] = useState<string>("All");
  const [isLoadingReturns, setIsLoadingReturns] = useState<boolean>(false);

  // AP Settle Modal
  const [selectedPayable, setSelectedPayable] = useState<PayableQueueItemOut | null>(null);
  const [apSettleAmount, setApSettleAmount] = useState<string>("");
  const [apSettleMethod, setApSettleMethod] = useState<"Cash" | "BankTransfer" | "Cheque" | "SupplierCredit">("Cash");
  const [apCashSource, setApCashSource] = useState<"Vault" | "Shift">("Vault");
  const [apReferenceNo, setApReferenceNo] = useState<string>("");
  const [apSupplierReturnId, setApSupplierReturnId] = useState<number | null>(null);
  const [apSecondUsername, setApSecondUsername] = useState<string>("");
  const [apSecondPassword, setApSecondPassword] = useState<string>("");
  const [isSubmittingSettle, setIsSubmittingSettle] = useState<boolean>(false);

  // Supplier Return Detail & PDF Modal
  const [selectedReturnDetail, setSelectedReturnDetail] = useState<SupplierReturnOut | null>(null);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState<boolean>(false);
  const [pdfDownloadedNotice, setPdfDownloadedNotice] = useState<string | null>(null);

  // Confirm Credit Note Modal
  const [returnForCredit, setReturnForCredit] = useState<SupplierReturnOut | null>(null);
  const [creditNoteNo, setCreditNoteNo] = useState<string>("");
  const [creditNoteDate, setCreditNoteDate] = useState<string>(new Date().toISOString().split("T")[0]);
  const [creditAmount, setCreditAmount] = useState<string>("");
  const [creditNoteText, setCreditNoteText] = useState<string>("");
  const [isSubmittingCredit, setIsSubmittingCredit] = useState<boolean>(false);

  // Refuse Credit Modal
  const [returnForRefusal, setReturnForRefusal] = useState<SupplierReturnOut | null>(null);
  const [refusalNoteText, setRefusalNoteText] = useState<string>("");
  const [isSubmittingRefusal, setIsSubmittingRefusal] = useState<boolean>(false);

  // -------------------------------------------------------------
  // Pane 4: Approvals Queue
  // -------------------------------------------------------------
  const [approvals, setApprovals] = useState<ApprovalOut[]>([]);
  const [approvalStatusFilter, setApprovalStatusFilter] = useState<"Pending" | "Approved" | "Rejected" | "Cancelled">("Pending");
  const [isLoadingApprovals, setIsLoadingApprovals] = useState<boolean>(false);

  // Format Helper
  const formatMoney = (amount?: number | null) => {
    if (amount === null || amount === undefined || isNaN(amount)) return "PKR 0.00";
    return `PKR ${Number(amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const explainError = (code?: string, defaultMsg?: string) => {
    if (code && ACCOUNTANT_ERROR_MESSAGES[code]) {
      return ACCOUNTANT_ERROR_MESSAGES[code];
    }
    return {
      en: defaultMsg || "An unexpected error occurred.",
      ur: "ایک غیر متوقع خرابی پیش آئی۔",
    };
  };

  // -------------------------------------------------------------
  // Data Loaders
  // -------------------------------------------------------------
  const loadSettings = useCallback(async () => {
    try {
      const res = await publicSettings();
      if (res && res.large_cash_settlement_threshold) {
        setLargeCashThreshold(Number(res.large_cash_settlement_threshold));
      }
    } catch {
      setLargeCashThreshold(DEFAULT_LARGE_CASH_THRESHOLD);
    }
  }, []);

  const loadGLData = useCallback(async () => {
    setIsLoadingLedger(true);
    try {
      const [accs, entries] = await Promise.all([
        glAccounts().catch(() => []),
        glLedger({
          account_code: selectedAccountFilter || undefined,
          date_from: glDateFrom || undefined,
          date_to: glDateTo || undefined,
          limit: 100,
        }).catch(() => []),
      ]);
      setAccounts(accs || []);
      setLedgerEntries(entries || []);
    } catch (err: any) {
      const errInfo = explainError(err?.response?.error?.code, err?.message);
      setGlobalError({ code: err?.response?.error?.code, message: errInfo.en, messageUr: errInfo.ur });
    } finally {
      setIsLoadingLedger(false);
    }
  }, [selectedAccountFilter, glDateFrom, glDateTo]);

  const loadShifts = useCallback(async () => {
    setIsLoadingShifts(true);
    try {
      const statusQuery = shiftStatusFilter === "All" ? undefined : (shiftStatusFilter as "Open" | "PendingCollection" | "Verified");
      const list = await listShifts({ status: statusQuery, limit: 100 });
      setShifts(list || []);
    } catch (err: any) {
      const errInfo = explainError(err?.response?.error?.code, err?.message);
      setGlobalError({ code: err?.response?.error?.code, message: errInfo.en, messageUr: errInfo.ur });
    } finally {
      setIsLoadingShifts(false);
    }
  }, [shiftStatusFilter]);

  const loadPayablesAndReturns = useCallback(async () => {
    setIsLoadingPayables(true);
    setIsLoadingReturns(true);
    try {
      const apStatusQuery = apStatusFilter === "All" ? undefined : apStatusFilter;
      const retStatusQuery = returnStatusFilter === "All" ? undefined : (returnStatusFilter as "Returned" | "Credited" | "Refused");
      const [apList, retList] = await Promise.all([
        apQueue({ status: apStatusQuery }).catch(() => []),
        listReturnsPharmacyAdminSupplier({ status: retStatusQuery, limit: 100 }).catch(() => []),
      ]);
      setPayables(apList || []);
      setSupplierReturns(retList || []);
    } catch (err: any) {
      const errInfo = explainError(err?.response?.error?.code, err?.message);
      setGlobalError({ code: err?.response?.error?.code, message: errInfo.en, messageUr: errInfo.ur });
    } finally {
      setIsLoadingPayables(false);
      setIsLoadingReturns(false);
    }
  }, [apStatusFilter, returnStatusFilter]);

  const loadApprovals = useCallback(async () => {
    setIsLoadingApprovals(true);
    try {
      const res = await listApprovals({ status: approvalStatusFilter, limit: 100 });
      setApprovals(res || []);
    } catch (err: any) {
      const errInfo = explainError(err?.response?.error?.code, err?.message);
      setGlobalError({ code: err?.response?.error?.code, message: errInfo.en, messageUr: errInfo.ur });
    } finally {
      setIsLoadingApprovals(false);
    }
  }, [approvalStatusFilter]);

  const refreshAll = useCallback(() => {
    setGlobalError(null);
    setSuccessBanner(null);
    loadSettings();
    loadGLData();
    loadShifts();
    loadPayablesAndReturns();
    loadApprovals();
  }, [loadSettings, loadGLData, loadShifts, loadPayablesAndReturns, loadApprovals]);

  // Initial Load
  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  // Realtime Subscriptions
  useEffect(() => {
    if (!window.terminal?.subscribe) return;
    const unsubscribe = window.terminal.subscribe((event: any) => {
      const eventType = event?.event_type || event?.type || event?.event;
      if (
        eventType === "approval.requested" ||
        eventType === "ot.settlement.finalized" ||
        eventType === "cash_shift.closed" ||
        eventType === "ap.settled"
      ) {
        setRealtimeState("Live");
        loadGLData();
        loadShifts();
        loadPayablesAndReturns();
        loadApprovals();
      }
    });
    return () => {
      if (typeof unsubscribe === "function") unsubscribe();
    };
  }, [loadGLData, loadShifts, loadPayablesAndReturns, loadApprovals]);

  // -------------------------------------------------------------
  // Handlers: Vendor
  // -------------------------------------------------------------
  const handleSaveVendor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vendorForm.name.trim()) {
      setGlobalError({ message: "Vendor name is required.", messageUr: "سپلائر کا نام درکار ہے۔" });
      return;
    }
    setIsSubmittingVendor(true);
    setGlobalError(null);
    try {
      const created = await addVendor(vendorForm);
      setSuccessBanner(`Vendor "${created.name}" created successfully (Vendor ID: ${created.vendor_id}).`);
      setShowAddVendorModal(false);
      setVendorForm({
        name: "",
        vendor_type: "PharmacySupplier",
        contact_name: "",
        phone: "",
        address: "",
        tax_number: "",
        cnic: "",
      });
      loadPayablesAndReturns();
    } catch (err: any) {
      const errInfo = explainError(err?.response?.error?.code, err?.message);
      setGlobalError({ code: err?.response?.error?.code, message: errInfo.en, messageUr: errInfo.ur });
    } finally {
      setIsSubmittingVendor(false);
    }
  };

  // -------------------------------------------------------------
  // Handlers: Cash Drop
  // -------------------------------------------------------------
  const handleOpenCashDrop = (shift: CashShiftListItemOut) => {
    setShiftForDrop(shift);
    setDropCountedCash(shift.declared_cash !== null ? String(shift.declared_cash) : String(shift.expected_cash));
    setDropNote("");
    setDropSecondUsername("");
    setDropSecondPassword("");
    setGlobalError(null);
  };

  const handleOpenShiftDetail = async (shiftId: number) => {
    setIsLoadingShiftDetail(true);
    setGlobalError(null);
    try {
      const summary = await getShift(shiftId);
      setSelectedShiftSummary(summary);
    } catch (err: any) {
      const errInfo = explainError(err?.response?.error?.code, err?.message);
      setGlobalError({ code: err?.response?.error?.code, message: errInfo.en, messageUr: errInfo.ur });
    } finally {
      setIsLoadingShiftDetail(false);
    }
  };

  const handleSubmitCashDrop = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shiftForDrop) return;

    const inputPayload: CashDropIn = {
      counted_cash: Number(dropCountedCash),
      note: dropNote.trim() || null,
      second_approver_username: dropSecondUsername.trim() || null,
      second_approver_password: dropSecondPassword.trim() || null,
    };

    const val = validateCashDrop(shiftForDrop, inputPayload, currentUser, largeCashThreshold);
    if (!val.valid) {
      const errInfo = explainError(val.errorCode, val.errorMessage);
      setGlobalError({ code: val.errorCode, message: errInfo.en, messageUr: errInfo.ur });
      return;
    }

    setIsSubmittingDrop(true);
    setGlobalError(null);
    try {
      const res = await cashDrop(shiftForDrop.shift_id, inputPayload);
      const varMsg = val.hasVariance
        ? ` Note: Drawer variance of ${formatMoney(val.variance)} recorded for audit review.`
        : "";
      setSuccessBanner(`Cash drop for Shift #${res.shift_id} verified and moved to main vault.${varMsg}`);
      setShiftForDrop(null);
      loadShifts();
      loadGLData();
    } catch (err: any) {
      const errInfo = explainError(err?.response?.error?.code, err?.message);
      setGlobalError({ code: err?.response?.error?.code, message: errInfo.en, messageUr: errInfo.ur });
    } finally {
      setIsSubmittingDrop(false);
    }
  };

  // -------------------------------------------------------------
  // Handlers: AP Settlement
  // -------------------------------------------------------------
  const handleOpenSettleAp = (payable: PayableQueueItemOut) => {
    setSelectedPayable(payable);
    const openBal = payable.balance ?? (payable.amount - payable.amount_paid);
    setApSettleAmount(String(openBal));
    setApSettleMethod("Cash");
    setApCashSource("Vault");
    setApReferenceNo("");
    setApSupplierReturnId(null);
    setApSecondUsername("");
    setApSecondPassword("");
    setGlobalError(null);
  };

  const handleSubmitSettleAp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPayable) return;

    const inputPayload: SettleApIn = {
      amount: Number(apSettleAmount),
      method: apSettleMethod,
      cash_source: apSettleMethod === "Cash" ? apCashSource : null,
      reference_no: apReferenceNo.trim() || null,
      supplier_return_id: apSettleMethod === "SupplierCredit" ? apSupplierReturnId : null,
      second_approver_username: apSecondUsername.trim() || null,
      second_approver_password: apSecondPassword.trim() || null,
    };

    const val = validateApSettlement(
      selectedPayable,
      inputPayload,
      currentUser,
      supplierReturns,
      largeCashThreshold
    );

    if (!val.valid) {
      const errInfo = explainError(val.errorCode, val.errorMessage);
      setGlobalError({ code: val.errorCode, message: errInfo.en, messageUr: errInfo.ur });
      return;
    }

    setIsSubmittingSettle(true);
    setGlobalError(null);
    try {
      const res = await settleAp(selectedPayable.ap_id, inputPayload);
      setSuccessBanner(
        `Payment settlement of ${formatMoney(res.settlement.amount)} confirmed for AP #${res.payable.ap_id} (${res.payable.status}).`
      );
      setSelectedPayable(null);
      loadPayablesAndReturns();
      loadGLData();
    } catch (err: any) {
      const errInfo = explainError(err?.response?.error?.code, err?.message);
      setGlobalError({ code: err?.response?.error?.code, message: errInfo.en, messageUr: errInfo.ur });
    } finally {
      setIsSubmittingSettle(false);
    }
  };

  // -------------------------------------------------------------
  // Handlers: Supplier Returns & Credit Notes
  // -------------------------------------------------------------
  const handleViewReturn = async (returnId: number) => {
    setGlobalError(null);
    setPdfDownloadedNotice(null);
    try {
      const ret = await getReturn(returnId);
      setSelectedReturnDetail(ret);
    } catch (err: any) {
      const errInfo = explainError(err?.response?.error?.code, err?.message);
      setGlobalError({ code: err?.response?.error?.code, message: errInfo.en, messageUr: errInfo.ur });
    }
  };

  const handleDownloadReturnPdf = async (returnId: number) => {
    setIsDownloadingPdf(true);
    setGlobalError(null);
    try {
      await returnNote(returnId);
      setPdfDownloadedNotice(`Return Note PDF for SRN #${returnId} generated and verified.`);
    } catch (err: any) {
      const errInfo = explainError(err?.response?.error?.code, err?.message);
      setGlobalError({ code: err?.response?.error?.code, message: errInfo.en, messageUr: errInfo.ur });
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleOpenConfirmCredit = (ret: SupplierReturnOut) => {
    setReturnForCredit(ret);
    setCreditNoteNo(`CN-${ret.return_number}`);
    setCreditNoteDate(new Date().toISOString().split("T")[0]);
    setCreditAmount(String(ret.value_at_cost));
    setCreditNoteText("");
    setGlobalError(null);
  };

  const handleSubmitConfirmCredit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnForCredit) return;

    const inputPayload: SupplierCreditIn = {
      credit_note_no: creditNoteNo.trim(),
      credit_note_date: creditNoteDate,
      credit_amount: Number(creditAmount),
      note: creditNoteText.trim() || null,
    };

    const val = validateSupplierCreditConfirmation(returnForCredit, inputPayload, currentUser);
    if (!val.valid) {
      const errInfo = explainError(val.errorCode, val.errorMessage);
      setGlobalError({ code: val.errorCode, message: errInfo.en, messageUr: errInfo.ur });
      return;
    }

    setIsSubmittingCredit(true);
    setGlobalError(null);
    try {
      const updated = await confirmCredit(returnForCredit.return_id, inputPayload);
      setSuccessBanner(
        `Supplier credit note "${updated.credit_note_no}" confirmed for ${formatMoney(updated.credit_amount)}. Credit left: ${formatMoney(updated.credit_left)}.`
      );
      setReturnForCredit(null);
      loadPayablesAndReturns();
      loadGLData();
    } catch (err: any) {
      const errInfo = explainError(err?.response?.error?.code, err?.message);
      setGlobalError({ code: err?.response?.error?.code, message: errInfo.en, messageUr: errInfo.ur });
    } finally {
      setIsSubmittingCredit(false);
    }
  };

  const handleOpenRefuseCredit = (ret: SupplierReturnOut) => {
    setReturnForRefusal(ret);
    setRefusalNoteText("");
    setGlobalError(null);
  };

  const handleSubmitRefuseCredit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnForRefusal) return;

    const inputPayload: SupplierRefusalIn = {
      note: refusalNoteText.trim(),
    };

    const val = validateSupplierRefusal(returnForRefusal, inputPayload, currentUser);
    if (!val.valid) {
      const errInfo = explainError(val.errorCode, val.errorMessage);
      setGlobalError({ code: val.errorCode, message: errInfo.en, messageUr: errInfo.ur });
      return;
    }

    setIsSubmittingRefusal(true);
    setGlobalError(null);
    try {
      const updated = await refuseCredit(returnForRefusal.return_id, inputPayload);
      setSuccessBanner(`Return #${updated.return_number} credit refusal recorded. Claim written off.`);
      setReturnForRefusal(null);
      loadPayablesAndReturns();
      loadGLData();
    } catch (err: any) {
      const errInfo = explainError(err?.response?.error?.code, err?.message);
      setGlobalError({ code: err?.response?.error?.code, message: errInfo.en, messageUr: errInfo.ur });
    } finally {
      setIsSubmittingRefusal(false);
    }
  };

  // Capability View Gating
  if (capabilityView === "hidden") {
    return (
      <div className="card">
        <h2>Accountant Cockpit Unavailable</h2>
        <p>This screen is hidden under the current facility service profile.</p>
      </div>
    );
  }

  // Dual Approval Checks
  const cashDropCountedNumber = Number(dropCountedCash) || 0;
  const isCashDropDualRequired = isDualApprovalRequiredForCashDrop(cashDropCountedNumber, largeCashThreshold);

  const apPayableTotal = selectedPayable?.amount || 0;
  const isApDualRequired = isDualApprovalRequiredForApSettlement(apPayableTotal, largeCashThreshold);

  const activeDialog = showAddVendorModal || selectedShiftSummary || shiftForDrop || selectedPayable || returnForCredit || returnForRefusal || selectedReturnDetail;
  const feedback = (
    <>
      {globalError && (
        <div className="error accountant-message" role="alert">
          <div className="accountant-inline">
            <span><UiIcon name="alert" /> Error {globalError.code ? `[${globalError.code}]` : ""}:</span>
            <div>
              <p>{globalError.message}</p>
              {globalError.messageUr && <p>{globalError.messageUr}</p>}
            </div>
          </div>
          <button
            type="button"
            data-help="accountant_cockpit.dismiss_error_btn"
            onClick={() => setGlobalError(null)}
          >
            <UiIcon name="close" /> Dismiss
          </button>
        </div>
      )}

      {successBanner && (
        <div className="notice accountant-message" role="status">
          <div className="accountant-inline">
            <span><UiIcon name="check" /> Success:</span>
            <span>{successBanner}</span>
          </div>
          <button
            type="button"
            data-help="accountant_cockpit.dismiss_success_btn"
            onClick={() => setSuccessBanner(null)}
          >
            <UiIcon name="close" /> Dismiss
          </button>
        </div>
      )}
    </>
  );

  return (
    <div className="accountant-cockpit">
      {/* Top App Bar */}
      <header className="screen-heading">
        <div>
          <h1>{symbolLabel("Accountant 3-pane Cockpit", "اکاؤنٹنٹ کاک پٹ")}</h1>
          <p className="accountant-muted">
            {symbolLabel("Shift reconciliation • Approval queue • Accounts payable • General ledger",
              "کیش شفٹ کی جانچ • منظوری کی قطار • واجب الادا رقوم • جنرل لیجر")}
          </p>
        </div>

        <div className="accountant-inline">
          <div className="accountant-inline">
            <span className="badge" data-tone={realtimeState === "Live" ? "success" : "warning"}>{realtimeState}</span>
            <bdi>{currentUser.name}</bdi>
          </div>

          <button
            type="button"
            data-help="accountant_cockpit.refresh_btn"
            onClick={refreshAll}
          >
            {symbolLabel("Refresh", "ریفریش")}
          </button>
        </div>
      </header>

      {!activeDialog && feedback}

      {/* Navigation Tabs (3 Panes + Approvals) */}
      <nav className="accountant-panes" aria-label={symbolLabel("Accounting views", "اکاؤنٹنگ کے حصے")}>
        <button
          type="button"
          data-help="accountant_cockpit.pane_gl_tab"
          onClick={() => setActivePane("gl")}
          aria-pressed={activePane === "gl"}
        >
          <span>{symbolLabel("General Ledger & Vendors", "کھاتہ جات")}</span>
        </button>

        <button
          type="button"
          data-help="accountant_cockpit.pane_shifts_tab"
          onClick={() => setActivePane("shifts")}
          aria-pressed={activePane === "shifts"}
        >
          <span>{symbolLabel("Cash Shifts & Cash Drops", "کیش شفٹ اور کیش ڈراپ")}</span>
          {shifts.filter((s) => s.status === "PendingCollection").length > 0 && (
            <span className="badge" data-tone="warning">
              {shifts.filter((s) => s.status === "PendingCollection").length}
            </span>
          )}
        </button>

        <button
          type="button"
          data-help="accountant_cockpit.pane_ap_tab"
          onClick={() => setActivePane("ap")}
          aria-pressed={activePane === "ap"}
        >
          <span>{symbolLabel("Accounts Payable & Returns", "واجب الادا رقوم اور واپسی")}</span>
          {payables.filter((p) => p.status === "Approved" || p.status === "PartiallySettled").length > 0 && (
            <span className="badge" data-tone="info">
              {payables.filter((p) => p.status === "Approved" || p.status === "PartiallySettled").length}
            </span>
          )}
        </button>

        <button
          type="button"
          data-help="accountant_cockpit.pane_approvals_tab"
          onClick={() => setActivePane("approvals")}
          aria-pressed={activePane === "approvals"}
        >
          <span>{symbolLabel("Approvals Queue", "منظوری کی قطار")}</span>
          {approvals.filter((a) => a.status === "Pending").length > 0 && (
            <span className="badge" data-tone="danger">
              {approvals.filter((a) => a.status === "Pending").length}
            </span>
          )}
        </button>
      </nav>

      <div className="accountant-pane">
        {/* ========================================================= */}
        {/* PANE 1: General Ledger & Chart of Accounts & Vendors      */}
        {/* ========================================================= */}
        {activePane === "gl" && (
          <div className="accountant-stack">
            {/* Top Toolbar */}
            <div className="card accountant-toolbar">
              <div className="field-action-row accountant-ledger-filters">
                <div className="field">
                  <label htmlFor="accountant-gl-account-filter">
                    Chart of Accounts (کھاتہ منتخب کریں)
                  </label>
                  <select
                    id="accountant-gl-account-filter"
                    data-help="accountant_cockpit.gl_account_filter"
                    value={selectedAccountFilter}
                    onChange={(e) => setSelectedAccountFilter(e.target.value)}
                  >
                    <option value="">All Accounts (تمام اکاؤنٹس)</option>
                    {accounts.map((acc) => (
                      <option key={acc.account_code} value={acc.account_code}>
                        {acc.account_code} - {acc.name} ({acc.type})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label htmlFor="accountant-gl-date-from-input">Date From (شروع تاریخ)</label>
                  <input
                    type="date"
                    id="accountant-gl-date-from-input"
                    data-help="accountant_cockpit.gl_date_from_input"
                    value={glDateFrom}
                    onChange={(e) => setGlDateFrom(e.target.value)}
                  />
                </div>

                <div className="field">
                  <label htmlFor="accountant-gl-date-to-input">Date To (اختتامی تاریخ)</label>
                  <input
                    type="date"
                    id="accountant-gl-date-to-input"
                    data-help="accountant_cockpit.gl_date_to_input"
                    value={glDateTo}
                    onChange={(e) => setGlDateTo(e.target.value)}
                  />
                </div>

                <div className="accountant-inline">
                  <button
                    type="button"
                    data-help="accountant_cockpit.gl_filter_btn"
                    onClick={loadGLData}
                    className="primary"
                  >
                    Filter Entries (فلٹر کریں)
                  </button>
                  <button
                    type="button"
                    data-help="accountant_cockpit.gl_reset_btn"
                    onClick={() => {
                      setSelectedAccountFilter("");
                      setGlDateFrom("");
                      setGlDateTo("");
                      loadGLData();
                    }}
                  >
                    Reset (ری سیٹ)
                  </button>
                </div>
              </div>

              <div>
                <button
                  type="button"
                  data-help="accountant_cockpit.add_vendor_btn"
                  onClick={() => setShowAddVendorModal(true)}
                  className="primary"
                >
                  <span>+ Add Vendor / Contractor</span>
                  <span className="accountant-success">(نیا سپلائر شامل کریں)</span>
                </button>
              </div>
            </div>

            {/* General Ledger Entries Table */}
            <div className="card accountant-worklist">
              <div className="accountant-card-heading">
                <h3 id="accountant-ledger">
                  General Ledger Entries (جنرل لیجر اندراجات)
                </h3>
                <span className="accountant-muted">
                  {ledgerEntries.length} records shown
                </span>
              </div>

              <div className="table-wrap accountant-table" role="region" aria-labelledby="accountant-ledger" tabIndex={0}>
                <table className="table-hover">
                  <thead>
                    <tr>
                      <th>ID / Txn</th>
                      <th>Event / Source</th>
                      <th>Account Code & Name</th>
                      <th className="accountant-number">Debit (ڈیبٹ)</th>
                      <th className="accountant-number">Credit (کریڈٹ)</th>
                      <th>Description</th>
                      <th>Timestamp</th>
                    </tr>
                  </thead>
                  <tbody>
                    {isLoadingLedger ? (
                      <tr>
                        <td colSpan={7} className="accountant-empty">
                          Loading ledger records...
                        </td>
                      </tr>
                    ) : ledgerEntries.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="accountant-empty">
                          No ledger records match the selected filters.
                        </td>
                      </tr>
                    ) : (
                      ledgerEntries.map((row) => (
                        <tr key={row.entry_id}>
                          <td>
                            #{row.entry_id} <span className="accountant-muted">({row.txn_id})</span>
                          </td>
                          <td>
                            <span>{row.event}</span>
                            <span className="accountant-muted accountant-line">{row.source_type} #{row.source_id}</span>
                          </td>
                          <td>
                            <span>{row.account_code}</span>
                            <span className="accountant-line">{row.account_name}</span>
                          </td>
                          <td className="accountant-number">
                            {row.debit > 0 ? formatMoney(row.debit) : "—"}
                          </td>
                          <td className="accountant-number">
                            {row.credit > 0 ? formatMoney(row.credit) : "—"}
                          </td>
                          <td className="accountant-description" title={row.description || ""}>
                            {row.description || "—"}
                          </td>
                          <td>
                            {new Date(row.posted_at).toLocaleString()}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* PANE 2: Cash Shifts & Cash Drops                          */}
        {/* ========================================================= */}
        {activePane === "shifts" && (
          <div className="accountant-stack">
            {/* Shifts Toolbar */}
            <div className="card accountant-toolbar">
              <div className="field">
                <label htmlFor="accountant-shift-status-filter">Filter Shift Status:</label>
                <select
                  id="accountant-shift-status-filter"
                  data-help="accountant_cockpit.shift_status_filter"
                  value={shiftStatusFilter}
                  onChange={(e) => setShiftStatusFilter(e.target.value)}
                >
                  <option value="All">All Shifts (تمام شفٹس)</option>
                  <option value="PendingCollection">Pending Collection (ڈراپ کی منتظر)</option>
                  <option value="Open">Open (کھلی شفٹ)</option>
                  <option value="Verified">Verified (تصدیق شدہ)</option>
                </select>
                <span className="accountant-muted">
                  Dual Control Threshold: <strong>{formatMoney(largeCashThreshold)}</strong>
                </span>
              </div>
            </div>

            {/* Shifts List Table */}
            <div className="card accountant-worklist">
              <div className="accountant-card-heading">
                <h3 id="accountant-shifts">
                  Cash Counter Shifts (کیش کاؤنٹر شفٹس)
                </h3>
                <span className="accountant-muted">{shifts.length} shifts found</span>
              </div>

              <div className="table-wrap accountant-table" role="region" aria-labelledby="accountant-shifts" tabIndex={0}>
                <table className="table-hover">
                  <thead>
                    <tr>
                      <th>Shift ID</th>
                      <th>Node / Counter</th>
                      <th>Cashier</th>
                      <th>Status</th>
                      <th className="accountant-number">Opening Float</th>
                      <th className="accountant-number">Expected Cash</th>
                      <th className="accountant-number">Declared Cash</th>
                      <th className="accountant-number">Variance</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {isLoadingShifts ? (
                      <tr>
                        <td colSpan={9} className="accountant-empty">
                          Loading shifts...
                        </td>
                      </tr>
                    ) : shifts.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="accountant-empty">
                          No cash shifts found for the selected status.
                        </td>
                      </tr>
                    ) : (
                      shifts.map((s) => (
                        <tr key={s.shift_id}>
                          <td>#{s.shift_id}</td>
                          <td>{s.node}</td>
                          <td>{s.cashier_name}</td>
                          <td>
                            <span
                              className="badge"
                              data-tone={
                                s.status === "PendingCollection"
                                  ? "warning"
                                  : s.status === "Verified"
                                  ? "success"
                                  : "info"
                              }
                            >
                              {s.status}
                            </span>
                          </td>
                          <td className="accountant-number">{formatMoney(s.opening_float)}</td>
                          <td className="accountant-number">
                            {formatMoney(s.expected_cash)}
                          </td>
                          <td className="accountant-number">
                            {s.declared_cash !== null ? formatMoney(s.declared_cash) : "—"}
                          </td>
                          <td className="accountant-number">
                            {s.declared_variance !== null ? (
                              <span
                                className={
                                  Math.abs(s.declared_variance) > 0.001 ? "accountant-danger" : "accountant-success"
                                }
                              >
                                {formatMoney(s.declared_variance)}
                              </span>
                            ) : (
                              "—"
                            )}
                          </td>
                          <td>
                            <div className="actions">
                              <button
                                type="button"
                                data-help="accountant_cockpit.view_shift_btn"
                                onClick={() => handleOpenShiftDetail(s.shift_id)}
                              >
                                View Breakdown
                              </button>

                              {s.status === "PendingCollection" && (
                                <button
                                  type="button"
                                  data-help="accountant_cockpit.open_cash_drop_btn"
                                  onClick={() => handleOpenCashDrop(s)}
                                  className="primary"
                                >
                                  Verify Cash Drop
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* PANE 3: Accounts Payable & Supplier Returns               */}
        {/* ========================================================= */}
        {activePane === "ap" && (
          <div className="accountant-stack">
            {/* Accounts Payable Queue Section */}
            <div className="card accountant-worklist">
              <div className="accountant-card-heading">
                <div>
                  <h3 id="accountant-payables">
                    Accounts Payable Queue (واجب الادا بلز اور ادائیگیاں)
                  </h3>
                  <p className="accountant-muted">
                    Settle vendor invoices, contractor fees, and consultant commissions
                  </p>
                </div>

                <div className="field">
                  <label htmlFor="accountant-ap-status-filter">Status:</label>
                  <select
                    id="accountant-ap-status-filter"
                    data-help="accountant_cockpit.ap_status_filter"
                    value={apStatusFilter}
                    onChange={(e) => setApStatusFilter(e.target.value)}
                  >
                    <option value="All">All Statuses (تمام)</option>
                    <option value="Approved">Approved (منظور شدہ)</option>
                    <option value="PartiallySettled">Partially Settled (جزوی ادا شدہ)</option>
                    <option value="PendingApproval">Pending Approval (زیرِ منظوری)</option>
                    <option value="Settled">Settled (مکمل ادا شدہ)</option>
                  </select>
                </div>
              </div>

              <div className="table-wrap accountant-table" role="region" aria-labelledby="accountant-payables" tabIndex={0}>
                <table className="table-hover">
                  <thead>
                    <tr>
                      <th>AP ID</th>
                      <th>Payee / Vendor</th>
                      <th>Source Type</th>
                      <th>Description</th>
                      <th className="accountant-number">Total Amount</th>
                      <th className="accountant-number">Paid</th>
                      <th className="accountant-number">Balance</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {isLoadingPayables ? (
                      <tr>
                        <td colSpan={9} className="accountant-empty">
                          Loading payables queue...
                        </td>
                      </tr>
                    ) : payables.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="accountant-empty">
                          No accounts payable records found for the selected status.
                        </td>
                      </tr>
                    ) : (
                      payables.map((ap) => {
                        const canSettle = ap.status === "Approved" || ap.status === "PartiallySettled";
                        return (
                          <tr key={ap.ap_id}>
                            <td>#{ap.ap_id}</td>
                            <td>
                              {ap.vendor_name || ap.employee_name || ap.payee_name || "—"}
                            </td>
                            <td>
                              <span>
                                {ap.source_type} #{ap.source_id}
                              </span>
                            </td>
                            <td className="accountant-description" title={ap.description}>
                              {ap.description}
                            </td>
                            <td className="accountant-number">
                              {formatMoney(ap.amount)}
                            </td>
                            <td className="accountant-number">
                              {formatMoney(ap.amount_paid)}
                            </td>
                            <td className="accountant-number">
                              {formatMoney(ap.balance)}
                            </td>
                            <td>
                              <span
                                className="badge"
                              data-tone={
                                  ap.status === "Approved"
                                    ? "success"
                                    : ap.status === "PartiallySettled"
                                    ? "warning"
                                    : ap.status === "Settled"
                                    ? "info"
                                    : "neutral"
                                }
                              >
                                {ap.status}
                              </span>
                            </td>
                            <td>
                              {canSettle && (
                                <button
                                  type="button"
                                  data-help="accountant_cockpit.open_settle_ap_btn"
                                  onClick={() => handleOpenSettleAp(ap)}
                                  className="primary"
                                >
                                  Settle Bill
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Supplier Returns & Credit Notes Section */}
            <div className="card accountant-worklist">
              <div className="accountant-card-heading">
                <div>
                  <h3 id="accountant-returns">
                    Supplier Returns & Credit Notes (سپلائر واپسی اور کریڈٹ نوٹس)
                  </h3>
                  <p className="accountant-muted">
                    Review returns, confirm vendor credit notes, and record refusals.
                  </p>
                </div>

                <div className="field">
                  <label htmlFor="accountant-return-status-filter">Status:</label>
                  <select
                    id="accountant-return-status-filter"
                    data-help="accountant_cockpit.return_status_filter"
                    value={returnStatusFilter}
                    onChange={(e) => setReturnStatusFilter(e.target.value)}
                  >
                    <option value="All">All Returns (تمام واپسی)</option>
                    <option value="Returned">Returned (زیرِ کریڈٹ نوٹ)</option>
                    <option value="Credited">Credited (تصدیق شدہ کریڈٹ)</option>
                    <option value="Refused">Refused (مسترد شدہ)</option>
                  </select>
                </div>
              </div>

              <div className="table-wrap accountant-table" role="region" aria-labelledby="accountant-returns" tabIndex={0}>
                <table className="table-hover">
                  <thead>
                    <tr>
                      <th>Return #</th>
                      <th>Supplier</th>
                      <th>Drug / Item</th>
                      <th className="accountant-number">Qty</th>
                      <th className="accountant-number">Cost Value</th>
                      <th>Returned By</th>
                      <th>Status</th>
                      <th className="accountant-number">Credit Left</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {isLoadingReturns ? (
                      <tr>
                        <td colSpan={9} className="accountant-empty">
                          Loading supplier returns...
                        </td>
                      </tr>
                    ) : supplierReturns.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="accountant-empty">
                          No supplier returns found.
                        </td>
                      </tr>
                    ) : (
                      supplierReturns.map((ret) => (
                        <tr key={ret.return_id}>
                          <td>{ret.return_number}</td>
                          <td>{ret.vendor_name}</td>
                          <td>
                            {ret.drug_name} <span className="accountant-muted">({ret.batch_no})</span>
                          </td>
                          <td className="accountant-number">{ret.qty}</td>
                          <td className="accountant-number">
                            {formatMoney(ret.value_at_cost)}
                          </td>
                          <td>{ret.returned_by_name}</td>
                          <td>
                            <span
                              className="badge"
                              data-tone={
                                ret.status === "Returned"
                                  ? "warning"
                                  : ret.status === "Credited"
                                  ? "success"
                                  : "danger"
                              }
                            >
                              {ret.status}
                            </span>
                          </td>
                          <td className="accountant-number">
                            {ret.credit_left !== null ? formatMoney(ret.credit_left) : "—"}
                          </td>
                          <td>
                            <div className="actions">
                              <button
                                type="button"
                                data-help="accountant_cockpit.view_return_btn"
                                onClick={() => handleViewReturn(ret.return_id)}
                              >
                                View Note
                              </button>

                              {ret.status === "Returned" && (
                                <>
                                  <button
                                    type="button"
                                    data-help="accountant_cockpit.open_confirm_credit_btn"
                                    onClick={() => handleOpenConfirmCredit(ret)}
                                    className="primary"
                                  >
                                    Confirm Credit
                                  </button>
                                  <button
                                    type="button"
                                    data-help="accountant_cockpit.open_refuse_credit_btn"
                                    onClick={() => handleOpenRefuseCredit(ret)}
                                    className="btn-outline-danger"
                                  >
                                    Refuse
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* PANE 4: Approvals Queue                                   */}
        {/* ========================================================= */}
        {activePane === "approvals" && (
          <div className="accountant-stack">
            <div className="card accountant-toolbar">
              <div className="field">
                <label htmlFor="accountant-approval-status-filter">Approval Queue Status:</label>
                <select
                  id="accountant-approval-status-filter"
                  data-help="accountant_cockpit.approval_status_filter"
                  value={approvalStatusFilter}
                  onChange={(e) => setApprovalStatusFilter(e.target.value as any)}
                >
                  <option value="Pending">Pending (منظوری کے منتظر)</option>
                  <option value="Approved">Approved (منظور شدہ)</option>
                  <option value="Rejected">Rejected (مسترد شدہ)</option>
                  <option value="Cancelled">Cancelled (منسوخ)</option>
                </select>
              </div>

              <div className="accountant-muted">
                Pending requests visible to you based on granted finance permissions
              </div>
            </div>

            <div className="card accountant-worklist">
              <div className="accountant-card-heading">
                <h3 id="accountant-approvals">Approvals List (منظوریوں کی فہرست)</h3>
                <span className="accountant-muted">{approvals.length} requests</span>
              </div>

              <div className="table-wrap accountant-table" role="region" aria-labelledby="accountant-approvals" tabIndex={0}>
                <table className="table-hover">
                  <thead>
                    <tr>
                      <th>Request #</th>
                      <th>Type</th>
                      <th>Requester</th>
                      <th>Summary</th>
                      <th className="accountant-number">Amount</th>
                      <th>Required Permission</th>
                      <th>Status</th>
                      <th>Requested At</th>
                    </tr>
                  </thead>
                  <tbody>
                    {isLoadingApprovals ? (
                      <tr>
                        <td colSpan={8} className="accountant-empty">
                          Loading approvals...
                        </td>
                      </tr>
                    ) : approvals.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="accountant-empty">
                          No approval requests found for the selected status.
                        </td>
                      </tr>
                    ) : (
                      approvals.map((app) => (
                        <tr key={app.request_id}>
                          <td>#{app.request_id}</td>
                          <td>
                            {app.approval_type}
                            {app.is_elevated && (
                              <span className="badge" data-tone="danger">
                                Elevated
                              </span>
                            )}
                          </td>
                          <td>{app.requester_name}</td>
                          <td className="accountant-description" title={app.summary}>
                            <div>{app.summary}</div>
                            {(() => {
                              const patient = formatApprovalPatient(app);
                              return patient ? (
                                <div className="fine accountant-muted">
                                  {patient.patientName}
                                  {patient.mrn ? <> · <bdi>{patient.mrn}</bdi></> : null}
                                </div>
                              ) : null;
                            })()}
                          </td>
                          <td className="accountant-number">
                            {app.amount ? formatMoney(app.amount) : "—"}
                          </td>
                          <td>
                            {app.required_permission}
                          </td>
                          <td>
                            <span
                              className="badge"
                              data-tone={
                                app.status === "Pending"
                                  ? "warning"
                                  : app.status === "Approved"
                                  ? "success"
                                  : "danger"
                              }
                            >
                              {app.status}
                            </span>
                          </td>
                          <td>
                            {new Date(app.requested_at).toLocaleString()}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ========================================================= */}
      {/* MODAL: Add Vendor / Contractor (POST /finance/vendors)    */}
      {/* ========================================================= */}
      {showAddVendorModal && (
        <DialogFrame className="accountant-dialog" titleId="accountant-vendor-title" onClose={() => setShowAddVendorModal(false)} closable={!isSubmittingVendor}>
          <div className="dialog-head">
            <div>
              <h2 id="accountant-vendor-title">Add Vendor / Contractor</h2>
              <p className="accountant-muted">نیا سپلائر یا کنٹریکٹر رجسٹر کریں</p>
            </div>
            <button aria-label={symbolLabel("Close", "بند کریں")}
              type="button"
              data-help="accountant_cockpit.close_vendor_modal_btn"
              onClick={() => setShowAddVendorModal(false)}
            >
              <UiIcon name="close" />
            </button>
          </div>

          <form onSubmit={handleSaveVendor} className="accountant-stack">
            <div className="field">
              <label htmlFor="accountant-vendor-name-input">
                Vendor Name * (سپلائر کا نام)
              </label>
              <input
                type="text"
                required
                id="accountant-vendor-name-input"
                data-help="accountant_cockpit.vendor_name_input"
                value={vendorForm.name}
                onChange={(e) => setVendorForm({ ...vendorForm, name: e.target.value })}
                placeholder="e.g. Shaheen Pharmaceuticals Ltd"
              />
            </div>

            <div className="accountant-field-grid">
              <div className="field">
                <label htmlFor="accountant-vendor-type-select">
                  Vendor Type * (قسم)
                </label>
                <select
                  id="accountant-vendor-type-select"
                  data-help="accountant_cockpit.vendor_type_select"
                  value={vendorForm.vendor_type}
                  onChange={(e) => setVendorForm({ ...vendorForm, vendor_type: e.target.value as any })}
                >
                  <option value="PharmacySupplier">Pharmacy Supplier</option>
                  <option value="ReagentSupplier">Reagent Supplier</option>
                  <option value="EquipmentSupplier">Equipment Supplier</option>
                  <option value="UtilityProvider">Utility Provider</option>
                  <option value="Contractor">Contractor</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="field">
                <label htmlFor="accountant-vendor-contact-input">
                  Contact Person (رابطہ کار)
                </label>
                <input
                  type="text"
                  id="accountant-vendor-contact-input"
                  data-help="accountant_cockpit.vendor_contact_input"
                  value={vendorForm.contact_name || ""}
                  onChange={(e) => setVendorForm({ ...vendorForm, contact_name: e.target.value })}
                  placeholder="e.g. Tariq Mehmood"
                />
              </div>
            </div>

            <div className="accountant-field-grid">
              <div className="field">
                <label htmlFor="accountant-vendor-phone-input">
                  Phone (فون نمبر)
                </label>
                <input
                  type="text"
                  id="accountant-vendor-phone-input"
                  data-help="accountant_cockpit.vendor_phone_input"
                  value={vendorForm.phone || ""}
                  onChange={(e) => setVendorForm({ ...vendorForm, phone: e.target.value })}
                  placeholder="0300-1234567"
                />
              </div>

              <div className="field">
                <label htmlFor="accountant-vendor-tax-input">
                  Tax Number / NTN (ٹیکس نمبر)
                </label>
                <input
                  type="text"
                  id="accountant-vendor-tax-input"
                  data-help="accountant_cockpit.vendor_tax_input"
                  value={vendorForm.tax_number || ""}
                  onChange={(e) => setVendorForm({ ...vendorForm, tax_number: e.target.value })}
                  placeholder="e.g. 1234567-8"
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="accountant-vendor-cnic-input">
                CNIC (شناختی کارڈ)
              </label>
              <input
                type="text"
                id="accountant-vendor-cnic-input"
                data-help="accountant_cockpit.vendor_cnic_input"
                value={vendorForm.cnic || ""}
                onChange={(e) => setVendorForm({ ...vendorForm, cnic: e.target.value })}
                placeholder="e.g. 35201-1234567-1"
              />
            </div>

            <div className="field">
              <label htmlFor="accountant-vendor-address-input">
                Address (پتہ)
              </label>
              <textarea
                rows={2}
                id="accountant-vendor-address-input"
                data-help="accountant_cockpit.vendor_address_input"
                value={vendorForm.address || ""}
                onChange={(e) => setVendorForm({ ...vendorForm, address: e.target.value })}
                placeholder="Street address, city"
              />
            </div>

            {feedback}

            <div className="actions accountant-dialog-actions">
              <button
                type="button"
                data-help="accountant_cockpit.cancel_vendor_btn"
                onClick={() => setShowAddVendorModal(false)}
              >
                Cancel (منسوخ)
              </button>
              <button
                type="submit"
                disabled={isSubmittingVendor}
                data-help="accountant_cockpit.save_vendor_btn"
                className="primary"
              >
                {isSubmittingVendor ? "Saving..." : "Save Vendor (محفوظ کریں)"}
              </button>
            </div>
          </form>
        </DialogFrame>
      )}

      {/* ========================================================= */}
      {/* MODAL: Cash Shift Breakdown (GET /finance/cash-shifts/{id})*/}
      {/* ========================================================= */}
      {selectedShiftSummary && (
        <DialogFrame className="accountant-dialog" titleId="accountant-shift-detail-title" onClose={() => setSelectedShiftSummary(null)}>
          <div className="dialog-head">
            <div>
              <h2 id="accountant-shift-detail-title">
                Shift #{selectedShiftSummary.shift_id} Financial Summary
              </h2>
              <p className="accountant-muted">
                {selectedShiftSummary.node} • Cashier: {selectedShiftSummary.cashier_name}
              </p>
            </div>
            <button aria-label={symbolLabel("Close", "بند کریں")}
              type="button"
              data-help="accountant_cockpit.close_shift_detail_btn"
              onClick={() => setSelectedShiftSummary(null)}
            >
              <UiIcon name="close" />
            </button>
          </div>
          {feedback}


          <div className="accountant-stack">
            {/* Summary KPIs */}
            <div className="accountant-summary accountant-metrics">
              <div>
                <span className="accountant-muted accountant-line">Opening Float</span>
                <span>
                  {formatMoney(selectedShiftSummary.opening_float)}
                </span>
              </div>
              <div>
                <span className="accountant-muted accountant-line">Expected Cash</span>
                <span>
                  {formatMoney(selectedShiftSummary.expected_cash)}
                </span>
              </div>
              <div>
                <span className="accountant-muted accountant-line">Declared Cash</span>
                <span>
                  {selectedShiftSummary.declared_cash !== null ? formatMoney(selectedShiftSummary.declared_cash) : "—"}
                </span>
              </div>
              <div>
                <span className="accountant-muted accountant-line">Variance</span>
                <span
                  className={
                    selectedShiftSummary.declared_variance !== null && Math.abs(selectedShiftSummary.declared_variance) > 0.001
                      ? "accountant-danger"
                      : "accountant-success"
                  }
                >
                  {selectedShiftSummary.declared_variance !== null ? formatMoney(selectedShiftSummary.declared_variance) : "—"}
                </span>
              </div>
            </div>

            {/* Cash Movements by Transaction Type */}
            <div>
              <h4 id="accountant-cash-totals">
                Cash Collections by Transaction Type
              </h4>
              <div className="table-wrap accountant-table" role="region" aria-labelledby="accountant-cash-totals" tabIndex={0}>
                <table className="table-hover">
                  <thead>
                    <tr>
                      <th>Movement Type</th>
                      <th className="accountant-number">Transactions</th>
                      <th className="accountant-number">Total (PKR)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedShiftSummary.by_type.map((t, idx) => (
                      <tr key={idx}>
                        <td>{t.txn_type}</td>
                        <td className="accountant-number">{t.count}</td>
                        <td className="accountant-number">
                          {formatMoney(t.total)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Non-Cash Collections */}
            {selectedShiftSummary.non_cash && selectedShiftSummary.non_cash.length > 0 && (
              <div>
                <h4 id="accountant-noncash-totals">
                  Non-Cash Collections (Cards, Bank Transfer, Insurance)
                </h4>
                <div className="table-wrap accountant-table" role="region" aria-labelledby="accountant-noncash-totals" tabIndex={0}>
                  <table className="table-hover">
                    <thead>
                      <tr>
                        <th>Payment Method</th>
                        <th className="accountant-number">Transactions</th>
                        <th className="accountant-number">Total (PKR)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedShiftSummary.non_cash.map((nc, idx) => (
                        <tr key={idx}>
                          <td>{nc.method}</td>
                          <td className="accountant-number">{nc.count}</td>
                          <td className="accountant-number">
                            {formatMoney(nc.total)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          <div className="actions accountant-dialog-actions">
            <button
              type="button"
              data-help="accountant_cockpit.close_shift_detail_btn"
              onClick={() => setSelectedShiftSummary(null)}
            >
              Close Summary
            </button>
          </div>
        </DialogFrame>
      )}

      {/* ========================================================= */}
      {/* MODAL: Verify Cash Drop (POST /finance/cash-shifts/{id}/cash-drop) */}
      {/* ========================================================= */}
      {shiftForDrop && (
        <DialogFrame className="accountant-dialog" titleId="accountant-drop-title" onClose={() => setShiftForDrop(null)} closable={!isSubmittingDrop}>
          <div className="dialog-head">
            <div>
              <h2 id="accountant-drop-title">Verify Cash Drop — Shift #{shiftForDrop.shift_id}</h2>
              <p>کاؤنٹر کیش ڈراپ کی تصدیق اور والٹ میں منتقلی</p>
            </div>
            <button aria-label={symbolLabel("Close", "بند کریں")}
              type="button"
              data-help="accountant_cockpit.cancel_cash_drop_btn"
              onClick={() => setShiftForDrop(null)}
            >
              <UiIcon name="close" />
            </button>
          </div>

          <form onSubmit={handleSubmitCashDrop} className="accountant-stack">
            <div className="accountant-summary" data-tone="warning">
              <div className="accountant-summary-row">
                <span>Counter / Node:</span>
                <strong>{shiftForDrop.node}</strong>
              </div>
              <div className="accountant-summary-row">
                <span>Cashier:</span>
                <strong>{shiftForDrop.cashier_name}</strong>
              </div>
              <div className="accountant-summary-row">
                <span>Opening Float:</span>
                <span>{formatMoney(shiftForDrop.opening_float)}</span>
              </div>
              <div className="accountant-summary-row">
                <span>Expected Cash Total:</span>
                <span>{formatMoney(shiftForDrop.expected_cash)}</span>
              </div>
            </div>

            <div className="field">
              <label htmlFor="accountant-drop-counted-cash-input">
                Counted Cash in Drawer (PKR) * (گنتی شدہ کل نقد رقم بمعہ فلوٹ)
              </label>
              <input
                type="number"
                step="0.01"
                required
                id="accountant-drop-counted-cash-input"
                data-help="accountant_cockpit.drop_counted_cash_input"
                value={dropCountedCash}
                onChange={(e) => setDropCountedCash(e.target.value)}
                placeholder="0.00"
              />
              <p className="accountant-muted">
                Count the whole drawer including opening float; the drop transfers all of it to the main vault.
              </p>
            </div>

            {/* Variance Indicator per rule:1109b23ad9 */}
            {dropCountedCash !== "" && (
              <div
                className="accountant-summary accountant-inline"
                  data-tone={
                  Math.abs(cashDropCountedNumber - shiftForDrop.expected_cash) > 0.001
                    ? "danger"
                    : "success"
                }
              >
                <span>Calculated Variance (فرق):</span>
                <span>
                  {formatMoney(cashDropCountedNumber - shiftForDrop.expected_cash)}
                </span>
              </div>
            )}

            {Math.abs(cashDropCountedNumber - shiftForDrop.expected_cash) > 0.001 && (
              <p className="error">
                <UiIcon name="alert" /> Count variance automatically creates an internal review audit item.
              </p>
            )}

            <div className="field">
              <label htmlFor="accountant-drop-note-input">
                Verification Note / Observations (نوٹ)
              </label>
              <input
                type="text"
                id="accountant-drop-note-input"
                data-help="accountant_cockpit.drop_note_input"
                value={dropNote}
                onChange={(e) => setDropNote(e.target.value)}
                placeholder="e.g. Verified by Accountant on duty"
              />
            </div>

            {/* Dual Approval Section per rule:8c0db74e85 */}
            {isCashDropDualRequired && (
              <div className="accountant-summary accountant-stack" data-tone="warning">
                <div className="accountant-inline">
                  <span>
                    <UiIcon name="lock" /> Dual Control Required (مشترکہ منظوری لازمی ہے)
                  </span>
                </div>
                <p>
                  Cash drop amount ({formatMoney(cashDropCountedNumber)}) is at or above the threshold ({formatMoney(largeCashThreshold)}). A second authorized staff member must co-sign.
                </p>

                <div className="accountant-field-grid">
                  <div className="field">
                    <label htmlFor="accountant-drop-second-approver-username-input">
                      Second Approver Username *
                    </label>
                    <input
                      type="text"
                      required
                      id="accountant-drop-second-approver-username-input"
                      data-help="accountant_cockpit.drop_second_approver_username_input"
                      value={dropSecondUsername}
                      onChange={(e) => setDropSecondUsername(e.target.value)}
                      placeholder="e.g. demo.owner"
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="accountant-drop-second-approver-password-input">
                      Second Approver Password *
                    </label>
                    <input
                      type="password"
                      required
                      id="accountant-drop-second-approver-password-input"
                      data-help="accountant_cockpit.drop_second_approver_password_input"
                      value={dropSecondPassword}
                      onChange={(e) => setDropSecondPassword(e.target.value)}
                      placeholder="••••••••"
                    />
                  </div>
                </div>
              </div>
            )}

            {feedback}

            <div className="actions accountant-dialog-actions">
              <button
                type="button"
                data-help="accountant_cockpit.cancel_cash_drop_btn"
                onClick={() => setShiftForDrop(null)}
              >
                Cancel (منسوخ)
              </button>
              <button
                type="submit"
                disabled={isSubmittingDrop}
                data-help="accountant_cockpit.submit_cash_drop_btn"
                className="primary"
              >
                {isSubmittingDrop ? "Verifying Drop..." : "Approve Cash Drop (ڈراپ منظور کریں)"}
              </button>
            </div>
          </form>
        </DialogFrame>
      )}

      {/* ========================================================= */}
      {/* MODAL: Settle Accounts Payable (POST /finance/ap/{id}/settle) */}
      {/* ========================================================= */}
      {selectedPayable && (
        <DialogFrame className="accountant-dialog" titleId="accountant-settle-title" onClose={() => setSelectedPayable(null)} closable={!isSubmittingSettle}>
          <div className="dialog-head">
            <div>
              <h2 id="accountant-settle-title">Settle Accounts Payable — #{selectedPayable.ap_id}</h2>
              <p>واجب الادا رقم کی ادائیگی</p>
            </div>
            <button aria-label={symbolLabel("Close", "بند کریں")}
              type="button"
              data-help="accountant_cockpit.cancel_settle_ap_btn"
              onClick={() => setSelectedPayable(null)}
            >
              <UiIcon name="close" />
            </button>
          </div>

          <form onSubmit={handleSubmitSettleAp} className="accountant-stack">
            <div className="accountant-summary" data-tone="info">
              <div className="accountant-summary-row">
                <span>Payee / Vendor:</span>
                <strong>
                  {selectedPayable.vendor_name || selectedPayable.employee_name || selectedPayable.payee_name}
                </strong>
              </div>
              <div className="accountant-summary-row">
                <span>Source:</span>
                <span>{selectedPayable.source_type} #{selectedPayable.source_id}</span>
              </div>
              <div className="accountant-summary-row">
                <span>Original Total:</span>
                <span>{formatMoney(selectedPayable.amount)}</span>
              </div>
              <div className="accountant-summary-row">
                <span>Outstanding Balance:</span>
                <span>{formatMoney(selectedPayable.balance)}</span>
              </div>
            </div>

            <div className="accountant-field-grid">
              <div className="field">
                <label htmlFor="accountant-ap-settle-amount-input">
                  Settlement Amount * (رقم)
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  id="accountant-ap-settle-amount-input"
                  data-help="accountant_cockpit.ap_settle_amount_input"
                  value={apSettleAmount}
                  onChange={(e) => setApSettleAmount(e.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor="accountant-ap-settle-method-select">
                  Payment Method * (طریقہ کار)
                </label>
                <select
                  id="accountant-ap-settle-method-select"
                  data-help="accountant_cockpit.ap_settle_method_select"
                  value={apSettleMethod}
                  onChange={(e) => setApSettleMethod(e.target.value as any)}
                >
                  <option value="Cash">Cash (نقد)</option>
                  <option value="BankTransfer">Bank Transfer (بینک ٹرانسفر)</option>
                  <option value="Cheque">Cheque (چیک)</option>
                  <option value="SupplierCredit">Supplier Credit Note (سپلائر کریڈٹ نوٹ)</option>
                </select>
              </div>
            </div>

            {apSettleMethod === "Cash" && (
              <div className="field">
                <label htmlFor="accountant-ap-cash-source-select">
                  Cash Source * (کیش فنڈ)
                </label>
                <select
                  id="accountant-ap-cash-source-select"
                  data-help="accountant_cockpit.ap_cash_source_select"
                  value={apCashSource}
                  onChange={(e) => setApCashSource(e.target.value as any)}
                >
                  <option value="Vault">Main Vault (مین والٹ)</option>
                  <option value="Shift">Active Cash Shift (کاؤنٹر دراز)</option>
                </select>
              </div>
            )}

            {apSettleMethod === "SupplierCredit" && (
              <div className="field">
                <label htmlFor="accountant-ap-supplier-return-select">
                  Select Confirmed Return Note * (کریڈٹ نوٹ منتخب کریں)
                </label>
                <select
                  id="accountant-ap-supplier-return-select"
                  data-help="accountant_cockpit.ap_supplier_return_select"
                  value={apSupplierReturnId || ""}
                  onChange={(e) => setApSupplierReturnId(e.target.value ? Number(e.target.value) : null)}
                >
                  <option value="">-- Select Confirmed Return --</option>
                  {supplierReturns
                    .filter((r) => r.status === "Credited" && (r.credit_left ?? 0) > 0)
                    .map((r) => (
                      <option key={r.return_id} value={r.return_id}>
                        {r.return_number} - {r.vendor_name} ({formatMoney(r.credit_left)} credit left)
                      </option>
                    ))}
                </select>
                <p className="accountant-muted">
                  A Credited return's remaining balance pays that supplier's bills.
                </p>
              </div>
            )}

            <div className="field">
              <label htmlFor="accountant-ap-reference-no-input">
                Reference / Cheque # (حوالہ نمبر)
              </label>
              <input
                type="text"
                id="accountant-ap-reference-no-input"
                data-help="accountant_cockpit.ap_reference_no_input"
                value={apReferenceNo}
                onChange={(e) => setApReferenceNo(e.target.value)}
                placeholder="e.g. CHQ-98124 or FT-44021"
              />
            </div>

            {/* Dual Control Section per rule:8c0db74e85 */}
            {isApDualRequired && (
              <div className="accountant-summary accountant-stack" data-tone="info">
                <div className="accountant-inline">
                  <span>
                    <UiIcon name="lock" /> Dual Control Required (مشترکہ تصدیق لازمی ہے)
                  </span>
                </div>
                <p>
                  Total payable amount ({formatMoney(selectedPayable.amount)}) is at or above the threshold ({formatMoney(largeCashThreshold)}). A second authorized person must co-sign before initial submission.
                </p>

                <div className="accountant-field-grid">
                  <div className="field">
                    <label htmlFor="accountant-ap-second-approver-username-input">
                      Second Approver Username *
                    </label>
                    <input
                      type="text"
                      required
                      id="accountant-ap-second-approver-username-input"
                      data-help="accountant_cockpit.ap_second_approver_username_input"
                      value={apSecondUsername}
                      onChange={(e) => setApSecondUsername(e.target.value)}
                      placeholder="e.g. demo.owner"
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="accountant-ap-second-approver-password-input">
                      Second Approver Password *
                    </label>
                    <input
                      type="password"
                      required
                      id="accountant-ap-second-approver-password-input"
                      data-help="accountant_cockpit.ap_second_approver_password_input"
                      value={apSecondPassword}
                      onChange={(e) => setApSecondPassword(e.target.value)}
                      placeholder="••••••••"
                    />
                  </div>
                </div>
              </div>
            )}

            {feedback}

            <div className="actions accountant-dialog-actions">
              <button
                type="button"
                data-help="accountant_cockpit.cancel_settle_ap_btn"
                onClick={() => setSelectedPayable(null)}
              >
                Cancel (منسوخ)
              </button>
              <button
                type="submit"
                disabled={isSubmittingSettle}
                data-help="accountant_cockpit.submit_settle_ap_btn"
                className="primary"
              >
                {isSubmittingSettle ? "Settling..." : "Confirm Settlement (ادائیگی تصدیق کریں)"}
              </button>
            </div>
          </form>
        </DialogFrame>
      )}

      {/* ========================================================= */}
      {/* MODAL: Confirm Supplier Credit (POST /finance/supplier-returns/{id}/credit) */}
      {/* ========================================================= */}
      {returnForCredit && (
        <DialogFrame className="accountant-dialog" titleId="accountant-credit-title" onClose={() => setReturnForCredit(null)} closable={!isSubmittingCredit}>
          <div className="dialog-head">
            <div>
              <h2 id="accountant-credit-title">Confirm Supplier Credit Note</h2>
              <p>سپلائر کے کریڈٹ نوٹ کی تصدیق</p>
            </div>
            <button aria-label={symbolLabel("Close", "بند کریں")}
              type="button"
              data-help="accountant_cockpit.cancel_confirm_credit_btn"
              onClick={() => setReturnForCredit(null)}
            >
              <UiIcon name="close" />
            </button>
          </div>

          <form onSubmit={handleSubmitConfirmCredit} className="accountant-stack">
            <div className="accountant-summary" data-tone="success">
              <div className="accountant-summary-row">
                <span>Return Note #:</span>
                <strong>{returnForCredit.return_number}</strong>
              </div>
              <div className="accountant-summary-row">
                <span>Supplier:</span>
                <strong>{returnForCredit.vendor_name}</strong>
              </div>
              <div className="accountant-summary-row">
                <span>Item:</span>
                <span>{returnForCredit.drug_name} (Qty: {returnForCredit.qty})</span>
              </div>
              <div className="accountant-summary-row">
                <span>Value at Cost:</span>
                <span>{formatMoney(returnForCredit.value_at_cost)}</span>
              </div>
            </div>

            <div className="accountant-field-grid">
              <div className="field">
                <label htmlFor="accountant-credit-note-no-input">
                  Credit Note # * (کریڈٹ نوٹ نمبر)
                </label>
                <input
                  type="text"
                  required
                  id="accountant-credit-note-no-input"
                  data-help="accountant_cockpit.credit_note_no_input"
                  value={creditNoteNo}
                  onChange={(e) => setCreditNoteNo(e.target.value)}
                  placeholder="e.g. CN-2026-0042"
                />
              </div>

              <div className="field">
                <label htmlFor="accountant-credit-note-date-input">
                  Credit Note Date * (تاریخ)
                </label>
                <input
                  type="date"
                  required
                  id="accountant-credit-note-date-input"
                  data-help="accountant_cockpit.credit_note_date_input"
                  value={creditNoteDate}
                  onChange={(e) => setCreditNoteDate(e.target.value)}
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="accountant-credit-amount-input">
                Credited Amount (PKR) * (منظور شدہ رقم)
              </label>
              <input
                type="number"
                step="0.01"
                required
                id="accountant-credit-amount-input"
                data-help="accountant_cockpit.credit_amount_input"
                value={creditAmount}
                onChange={(e) => setCreditAmount(e.target.value)}
                placeholder="0.00"
              />
              <p className="accountant-muted">
                Any difference from cost value is automatically posted as write-off or gain on write-off account.
              </p>
            </div>

            <div className="field">
              <label htmlFor="accountant-credit-note-input">
                Audit Note / Remarks (تفصیل)
              </label>
              <input
                type="text"
                id="accountant-credit-note-input"
                data-help="accountant_cockpit.credit_note_input"
                value={creditNoteText}
                onChange={(e) => setCreditNoteText(e.target.value)}
                placeholder="e.g. Confirmed with supplier statement"
              />
            </div>

            {feedback}

            <div className="actions accountant-dialog-actions">
              <button
                type="button"
                data-help="accountant_cockpit.cancel_confirm_credit_btn"
                onClick={() => setReturnForCredit(null)}
              >
                Cancel (منسوخ)
              </button>
              <button
                type="submit"
                disabled={isSubmittingCredit}
                data-help="accountant_cockpit.submit_confirm_credit_btn"
                className="primary"
              >
                {isSubmittingCredit ? "Confirming..." : "Confirm Credit Note (کریڈٹ نوٹ منظور کریں)"}
              </button>
            </div>
          </form>
        </DialogFrame>
      )}

      {/* ========================================================= */}
      {/* MODAL: Refuse Supplier Credit (POST /finance/supplier-returns/{id}/refuse) */}
      {/* ========================================================= */}
      {returnForRefusal && (
        <DialogFrame className="accountant-dialog" titleId="accountant-refusal-title" onClose={() => setReturnForRefusal(null)} closable={!isSubmittingRefusal}>
          <div className="dialog-head">
            <div>
              <h2 id="accountant-refusal-title">Record Supplier Credit Refusal</h2>
              <p>سپلائر کی جانب سے کریڈٹ انکار اور رائٹ آف کا اندراج</p>
            </div>
            <button aria-label={symbolLabel("Close", "بند کریں")}
              type="button"
              data-help="accountant_cockpit.cancel_refusal_btn"
              onClick={() => setReturnForRefusal(null)}
            >
              <UiIcon name="close" />
            </button>
          </div>

          <form onSubmit={handleSubmitRefuseCredit} className="accountant-stack">
            <div className="accountant-summary" data-tone="danger">
              <div className="accountant-summary-row">
                <span>Return Note #:</span>
                <strong>{returnForRefusal.return_number}</strong>
              </div>
              <div className="accountant-summary-row">
                <span>Supplier:</span>
                <strong>{returnForRefusal.vendor_name}</strong>
              </div>
              <div className="accountant-summary-row">
                <span>Item:</span>
                <span>{returnForRefusal.drug_name}</span>
              </div>
              <div className="accountant-summary-row">
                <span>Claim to Write Off:</span>
                <span>{formatMoney(returnForRefusal.value_at_cost)}</span>
              </div>
            </div>

            <div className="field">
              <label htmlFor="accountant-refusal-note-input">
                Refusal Reason / Justification * (انکار کی وجہ)
              </label>
              <textarea
                rows={3}
                required
                id="accountant-refusal-note-input"
                data-help="accountant_cockpit.refusal_note_input"
                value={refusalNoteText}
                onChange={(e) => setRefusalNoteText(e.target.value)}
                placeholder="Explain why the supplier refused credit (e.g. Return rejected due to damaged packaging; claimed written off per hospital policy)."
              />
            </div>

            {feedback}

            <div className="actions accountant-dialog-actions">
              <button
                type="button"
                data-help="accountant_cockpit.cancel_refusal_btn"
                onClick={() => setReturnForRefusal(null)}
              >
                Cancel (منسوخ)
              </button>
              <button
                type="submit"
                disabled={isSubmittingRefusal}
                data-help="accountant_cockpit.submit_refusal_btn"
                className="btn-outline-danger"
              >
                {isSubmittingRefusal ? "Recording..." : "Record Refusal & Write Off (انکار کا اندراج کریں)"}
              </button>
            </div>
          </form>
        </DialogFrame>
      )}

      {/* ========================================================= */}
      {/* MODAL: Return Note Detail & PDF (GET /pharmacy-admin/supplier-returns/{id}) */}
      {/* ========================================================= */}
      {selectedReturnDetail && (
        <DialogFrame className="accountant-dialog" titleId="accountant-return-detail-title" onClose={() => setSelectedReturnDetail(null)}>
          <div className="dialog-head">
            <div>
              <h2 id="accountant-return-detail-title">Supplier Return Note #{selectedReturnDetail.return_number}</h2>
              <p className="accountant-muted">سپلائر واپسی تفصیلات اور پی ڈی ایف واؤچر</p>
            </div>
            <button aria-label={symbolLabel("Close", "بند کریں")}
              type="button"
              data-help="accountant_cockpit.close_return_detail_btn"
              onClick={() => setSelectedReturnDetail(null)}
            >
              <UiIcon name="close" />
            </button>
          </div>
          {feedback}


          <div className="accountant-stack">
            {pdfDownloadedNotice && (
              <div className="notice">
                {pdfDownloadedNotice}
              </div>
            )}

            <div className="accountant-summary" data-tone="neutral">
              <div className="accountant-summary-row">
                <span className="accountant-muted">Supplier / Vendor:</span>
                <strong>{selectedReturnDetail.vendor_name}</strong>
              </div>
              <div className="accountant-summary-row">
                <span className="accountant-muted">Drug Name:</span>
                <span>{selectedReturnDetail.drug_name}</span>
              </div>
              <div className="accountant-summary-row">
                <span className="accountant-muted">Batch # / Expiry:</span>
                <span>
                  {selectedReturnDetail.batch_no} (Exp: {selectedReturnDetail.expiry_date})
                </span>
              </div>
              <div className="accountant-summary-row">
                <span className="accountant-muted">Quantity & Unit Cost:</span>
                <span>
                  {selectedReturnDetail.qty} @ {formatMoney(selectedReturnDetail.unit_cost)}
                </span>
              </div>
              <div className="accountant-summary-row">
                <span>Value at Cost:</span>
                <span>{formatMoney(selectedReturnDetail.value_at_cost)}</span>
              </div>
              <div className="accountant-summary-row">
                <span className="accountant-muted">Return Reason:</span>
                <span>{selectedReturnDetail.reason}</span>
              </div>
              <div className="accountant-summary-row">
                <span className="accountant-muted">Returned By:</span>
                <span>{selectedReturnDetail.returned_by_name}</span>
              </div>
              <div className="accountant-summary-row">
                <span className="accountant-muted">Status:</span>
                <span>{selectedReturnDetail.status}</span>
              </div>
              {selectedReturnDetail.credit_note_no && (
                <div className="accountant-summary-row">
                  <span className="accountant-muted">Credit Note No:</span>
                  <span>{selectedReturnDetail.credit_note_no}</span>
                </div>
              )}
              {selectedReturnDetail.credit_left !== null && (
                <div className="accountant-summary-row">
                  <span className="accountant-muted">Credit Left:</span>
                  <span>{formatMoney(selectedReturnDetail.credit_left)}</span>
                </div>
              )}
            </div>

            <div className="actions accountant-dialog-actions">
              <button
                type="button"
                data-help="accountant_cockpit.download_return_pdf_btn"
                onClick={() => handleDownloadReturnPdf(selectedReturnDetail.return_id)}
                disabled={isDownloadingPdf}
                className="primary"
              >
                <span>View / Print Return Note PDF</span>
                <span>(پی ڈی ایف)</span>
              </button>

              <button
                type="button"
                data-help="accountant_cockpit.close_return_detail_btn"
                onClick={() => setSelectedReturnDetail(null)}
              >
                Close
              </button>
            </div>
          </div>
        </DialogFrame>
      )}
    </div>
  );
};
