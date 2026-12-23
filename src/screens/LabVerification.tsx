import React, { useEffect, useMemo, useState } from "react";
import { api, call } from "../bridge";
import { bilingual as t, tr } from "../i18n";
import {
  Details,
  Empty,
  ErrorBox,
  Field,
  LoadState,
  Modal,
  useLoad,
} from "../components";
import { useClinicalWrite } from "../clinical-write";
import type { ClinicalUser } from "../clinical-context";
import type { EstablishmentOut } from "../generated/facility_profile";
import { formatHospitalTime } from "../hospital-time";
import * as lab from "../generated/lab_verification";
import { listTests, patientResults } from "../generated/lab_orders_results";
import { formatPatientAgeDob } from "../clinical-safety";
import {
  canVerifyResult,
  sortVerificationQueue,
  validateVerification,
  verificationWritable,
  verificationSnapshot,
  verificationRecovery,
} from "../lab-verification-policy";

export type VerificationUser = {
  user_id: number;
  username?: string;
  display_name?: string;
  name?: string;
  designation?: string | null;
  employee_id?: number | null;
  permissions: string[];
};

export function LabVerification({
  user,
  connected,
  stream,
  establishment,
  timeZone,
}: {
  user: VerificationUser;
  connected: boolean;
  stream: string;
  establishment: EstablishmentOut;
  timeZone?: string;
}) {
  const [revision, setRevision] = useState(0),
    [search, setSearch] = useState(""),
    [criticalOnly, setCriticalOnly] = useState(false),
    [selected, setSelected] = useState<lab.VerificationItemOut | null>(null),
    [verifyDialog, setVerifyDialog] = useState<lab.VerificationItemOut | null>(null),
    [rejectDialog, setRejectDialog] = useState<lab.VerificationItemOut | null>(null),
    [rejectNote, setRejectNote] = useState(""),
    [delayReason, setDelayReason] = useState(""),
    [actionError, setActionError] = useState<string | null>(null),
    [criticalAlert, setCriticalAlert] = useState<string | null>(null),
    [inspectReqId, setInspectReqId] = useState<number | null>(null),
    [reqLookupInput, setReqLookupInput] = useState(""),
    [showReqModal, setShowReqModal] = useState(false),
    [reportReqId, setReportReqId] = useState<number | null>(null),
    [reportLookupInput, setReportLookupInput] = useState(""),
    [showReportModal, setShowReportModal] = useState(false),
    [pdfSaving, setPdfSaving] = useState(false),
    [pdfNotice, setPdfNotice] = useState<string | null>(null);
  const activeItemRef = React.useRef<lab.VerificationItemOut | null>(null);

  const viewMode = establishment?.views.screens.find(
    (v) => v.screen_id === "lab_verification"
  )?.view;
  const status = verificationWritable({ mode: viewMode }, user.permissions);
  const live = connected && stream === "Live";
  const recordsVisible = ["full", "open_work", "records"].includes(viewMode || "");
  const time = (value: string) => timeZone ? formatHospitalTime(value, timeZone) : value;

  // Auto-refresh when relevant realtime events arrive
  useEffect(
    () =>
      window.terminal.subscribe((e) => {
        if (
          e.type === "event" &&
          [
            "lab.result.pending_verification",
            "lab.result.critical_pending",
            "critical_result.updated",
            "lab.result.published",
          ].includes(e.event_type)
        ) {
          setRevision((n) => n + 1);
        }
        if (e.type === "stream" && e.status === "Live" && e.resync) {
          setRevision((n) => n + 1);
        }
      }),
    []
  );

  const queue = useLoad(
    () => (status.readable ? lab.verificationQueue() : Promise.resolve([])),
    [revision, status.readable]
  );

  const activeReqId = inspectReqId ?? selected?.requisition_id ?? null;
  const reqDetail = useLoad(
    () =>
      recordsVisible && activeReqId && (user.permissions.includes("lab.requisition.view") || user.permissions.includes("lab.result.view"))
        ? lab.getRequisitionLabRequisitions(activeReqId)
        : Promise.resolve(null),
    [activeReqId, revision, recordsVisible, user.user_id]
  );

  const testCatalog = useLoad(
    () =>
      recordsVisible &&
      selected &&
      user.permissions.some((p) => ["lab.requisition.view", "lab.requisition.create", "lab.test.manage"].includes(p))
        ? listTests()
        : Promise.resolve([]),
    [!!selected, revision, recordsVisible, user.user_id]
  );

  const priorHistory = useLoad(
    () =>
      recordsVisible && selected && user.permissions.includes("lab.result.view")
        ? patientResults(selected.patient_id)
        : Promise.resolve([]),
    [selected?.patient_id, revision, recordsVisible, user.user_id]
  );

  const reportPayload = useLoad(
    () =>
      recordsVisible && reportReqId && (user.permissions.includes("lab.requisition.view") || user.permissions.includes("lab.result.view"))
        ? lab.reportPrintLabRequisitionsPayload(reportReqId)
        : Promise.resolve(null),
    [reportReqId, revision, recordsVisible, user.user_id]
  );

  const write = useClinicalWrite(
    user,
    "lab-verification",
    async (value, command) => {
      const item = activeItemRef.current || selected;
      setVerifyDialog(null);
      setRejectDialog(null);
      setRejectNote("");
      setDelayReason("");
      setActionError(null);
      setSelected(null);
      activeItemRef.current = null;
      setRevision((r) => r + 1);

      if (command.body && typeof command.body === "object" && (command.body as any).decision === "Verified") {
        if (item?.has_critical_value) {
          setCriticalAlert(
            t(
              `Critical result verified for ${item.patient_name} (${item.test_name}). Tell the ordering doctor NOW and record in Critical Results log!`,
              `اہم نتیجہ برائے ${item.patient_name} (${item.test_name}) تصدیق ہو گیا۔ معالج کو فوری مطلع کریں اور اہم نتائج کے رجسٹر میں درج کریں!`
            )
          );
        }
      }
    }
  );

  const filteredQueue = useMemo(() => {
    if (queue.loading || queue.error || !queue.data) return [];
    let items = queue.data;
    if (criticalOnly) {
      items = items.filter((x) => x.has_critical_value);
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      items = items.filter(
        (x) =>
          x.patient_name.toLowerCase().includes(q) ||
          x.mrn.toLowerCase().includes(q) ||
          x.code.toLowerCase().includes(q) ||
          x.test_name.toLowerCase().includes(q)
      );
    }
    return sortVerificationQueue(items);
  }, [queue.data, queue.loading, queue.error, criticalOnly, search]);

  const counts = useMemo(() => {
    if (queue.loading || queue.error || !queue.data) return { total: 0, critical: 0, stat: 0 };
    return {
      total: queue.data.length,
      critical: queue.data.filter((x) => x.has_critical_value).length,
      stat: queue.data.filter((x) => x.priority === "STAT").length,
    };
  }, [queue.data, queue.loading, queue.error]);

  useEffect(() => {
    if (write.blocked) return;
    if (selected && (queue.loading || queue.error || !queue.data?.some(x =>
      verificationSnapshot(x) === verificationSnapshot(selected)))) setSelected(null);
  }, [queue.loading, queue.error, queue.data, write.blocked, selected]);
  useEffect(() => {
    if (!write.blocked) return;
    const stop = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", stop);
    return () => window.removeEventListener("beforeunload", stop);
  }, [write.blocked]);

  const boundRequisition = !reqDetail.loading && !reqDetail.error &&
    reqDetail.data?.requisition_id === inspectReqId ? reqDetail.data : null;
  const inspectedRequisition = !reqDetail.loading && !reqDetail.error &&
    reqDetail.data?.requisition_id === selected?.requisition_id ? reqDetail.data : null;
  const selectedSchema = useMemo(() => {
    if (!selected || !testCatalog.data) return [];
    const reqItem = inspectedRequisition?.items.find((i) => i.lab_requisition_item_id === selected.lab_requisition_item_id);
    const match = testCatalog.data.find(
      (x) => (reqItem && x.test_id === reqItem.test_id) || x.code === selected.code
    );
    return match?.metric_schema ?? [];
  }, [selected, testCatalog.data, inspectedRequisition]);
  const priorTestResult = useMemo(() => {
    if (!selected || !priorHistory.data) return null;
    const reqItem = inspectedRequisition?.items.find((i) => i.lab_requisition_item_id === selected.lab_requisition_item_id);
    const matches = priorHistory.data.filter(
      (p) =>
        p.result_id !== selected.result_id &&
        ((reqItem && p.test_id === reqItem.test_id) || p.code === selected.code)
    );
    return matches[0] ?? null;
  }, [selected, priorHistory.data, inspectedRequisition]);
  const signedReport = !reportPayload.loading && !reportPayload.error && reportPayload.data;
  function dueAt(item: lab.VerificationItemOut) { return item.due_at; }
  function mayDecide(item: lab.VerificationItemOut) {
    const check = canVerifyResult(user, item);
    return check.allowed ? check : {allowed:false, reason:t("You entered this result. Ask an independent verifier (LAB_VERIFIER_MUST_DIFFER).", "یہ نتیجہ آپ نے درج کیا۔ آزاد ویریفائر سے کہیں (LAB_VERIFIER_MUST_DIFFER)۔")};
  }
  async function preflight(item: lab.VerificationItemOut) {
    const [me, est, pending] = await Promise.all([
      api<ClinicalUser>("GET", "/auth/me"), api<EstablishmentOut>("GET", "/establishment"), lab.verificationQueue(),
    ]);
    const current = pending.find(x => x.result_id === item.result_id);
    if (!live || me.user_id !== user.user_id || !verificationWritable({mode:
      est.views.screens.find(x => x.screen_id === "lab_verification")?.view}, me.permissions).writable ||
      !current || verificationSnapshot(current) !== verificationSnapshot(item)) {
      throw Error(t("The result, permission or service changed. Close and review the current queue again.",
        "نتیجہ، اجازت یا خدمت بدل گئی۔ بند کرکے تازہ قطار کا پھر جائزہ لیں۔"));
    }
    if (!canVerifyResult(me, current).allowed) throw Error(t("An independent verifier must decide this result.", "آزاد ویریفائر اس نتیجے کا فیصلہ کرے۔"));
  }
  function recoveryPath(item: lab.VerificationItemOut) {
    return `/lab/requisitions/${item.requisition_id}`;
  }
  function recovery() {
    const item = activeItemRef.current;
    const observed = write.observed as lab.LabRequisitionDetailOut | undefined;
    const {result, decided, pending} = verificationRecovery(item, observed);
    return <>
      <ErrorBox error={write.error} verbatim />
      {write.notice && <p role="status">{write.notice}</p>}
      {write.attempt && !write.busy && <section className="notice" role="alert">
        <p>{t("Answer lost. Do not repeat the decision. Read this order and find the original result; a missing queue row is not success.", "جواب گم ہے۔ فیصلہ دوبارہ نہ بھیجیں۔ اسی آرڈر میں اصل نتیجہ پڑھیں؛ قطار سے غائب ہونا کامیابی نہیں۔")}</p>
        <button data-help="clinical.recovery" onClick={() => void write.inspect()}>{t("Read current result", "موجودہ نتیجہ پڑھیں")}</button>
        {write.checked && <>
          {result ? <><p role="status">{t("Result", "نتیجہ")} #{result.result_id}: {tr(result.status)}</p><Details value={result} /></>
            : <p>{t("The original result was not found. Keep this decision locked and ask IT.", "اصل نتیجہ نہیں ملا۔ فیصلہ مقفل رکھیں اور آئی ٹی سے کہیں۔")}</p>}
          {(decided || pending) && <button data-help="clinical.recovery" onClick={() => {
            write.release(); setVerifyDialog(null); setRejectDialog(null); activeItemRef.current = null; setRevision(n => n + 1);
          }}>{decided ? t("Decision reviewed; return to queue", "فیصلہ دیکھا؛ قطار پر واپس") : t("Still pending; return to queue for a new review", "ابھی منتظر؛ نئے جائزے کے لیے قطار پر واپس")}</button>}
        </>}
      </section>}
    </>;
  }

  function handleOpenVerify(item: lab.VerificationItemOut) {
    if (write.blocked || !live || !status.writable) return;
    setActionError(null);
    activeItemRef.current = item;
    const check = mayDecide(item);
    if (!check.allowed) {
      setActionError(check.reason ?? t("Cannot verify own result", "اپنا نتیجہ خود تصدیق نہیں کر سکتے"));
      return;
    }
    setDelayReason("");
    setVerifyDialog(item);
  }

  function handleOpenReject(item: lab.VerificationItemOut) {
    if (write.blocked || !live || !status.writable || !mayDecide(item).allowed) return;
    setActionError(null);
    activeItemRef.current = item;
    setRejectNote("");
    setRejectDialog(item);
  }

  function submitVerify() {
    if (!verifyDialog || write.blocked || !live) return;
    // Only the server decides whether the result is overdue.
    const check = validateVerification("Verified", "", verifyDialog.is_overdue, delayReason);
    if (!check.valid) {
      setActionError(check.error ?? "Invalid input");
      return;
    }
    write.start({
      method: "POST",
      path: `/lab/results/${verifyDialog.result_id}/verify`,
      body: check.body,
      permission: "lab.result.verify",
      protection: "reconcile",
      reconcilePath: recoveryPath(verifyDialog),
      label: t(
        `Verify result #${verifyDialog.result_id} (${verifyDialog.code})`,
        `نتیجہ نمبر ${verifyDialog.result_id} کی تصدیق (${verifyDialog.code})`
      ),
    }, () => preflight(verifyDialog));
  }

  function submitReject() {
    if (!rejectDialog || write.blocked || !live) return;
    const check = validateVerification("Rejected", rejectNote, false, "");
    if (!check.valid) {
      setActionError(check.error ?? "Invalid input");
      return;
    }
    write.start({
      method: "POST",
      path: `/lab/results/${rejectDialog.result_id}/verify`,
      body: check.body,
      permission: "lab.result.verify",
      protection: "reconcile",
      reconcilePath: recoveryPath(rejectDialog),
      label: t(
        `Reject result #${rejectDialog.result_id} back to bench`,
        `نتیجہ نمبر ${rejectDialog.result_id} مسترد بنچ کو واپس`
      ),
    }, () => preflight(rejectDialog));
  }

  return (
    <div className="workspace-screen lab-verification" data-help-screen="lab_verification" data-write-pending={write.blocked}>
      <header className="section-heading">
        <div>
          <h1>{t("Verification queue", "تصدیق کی قطار")}</h1>
          <p className="subtitle">
            {t(
              "Review pending results from the technician bench, verify & publish, or reject back to the bench.",
              "ٹیکنیشن بنچ کے منتظر نتائج کا جائزہ لیں، تصدیق و اشاعت کریں یا بنچ کو مسترد کریں۔"
            )}
          </p>
        </div>
        <div className="actions">
          <button
            type="button"
            data-help="verification.queue"
            disabled={queue.loading || write.blocked}
            onClick={() => setRevision((r) => r + 1)}
          >
            {t("Refresh queue", "قطار تازہ کریں")}
          </button>
        </div>
      </header>

      {status.banner && (
        <aside className="notice warning" role="alert">
          {status.banner}
        </aside>
      )}

      {criticalAlert && (
        <aside className="notice error critical-alert" role="alert">
          <div className="alert-content">
            <strong>{t("CRITICAL RESULT ACTION REQUIRED", "انتہائی اہم نتیجہ پر فوری عمل لازم")}</strong>
            <p>{criticalAlert}</p>
          </div>
          <button
            type="button"
            data-help="verification.queue"
            className="secondary"
            onClick={() => setCriticalAlert(null)}
          >
            {t("Dismiss", "خارج کریں")}
          </button>
        </aside>
      )}

      {actionError && (
        <aside className="notice error" role="alert">
          {actionError}
        </aside>
      )}

      {!verifyDialog && !rejectDialog && recovery()}
      {!live && <p role="status">{t("Restore the live connection before deciding a result.", "نتیجہ فیصلہ کرنے سے پہلے لائیو رابطہ بحال کریں۔")}</p>}
      <div className="toolbar verification-tools">
        <button data-help="verification.requisition" disabled={write.blocked || !recordsVisible}
          onClick={() => {
            if (selected) {
              setInspectReqId(selected.requisition_id);
              setReqLookupInput(String(selected.requisition_id));
            }
            setShowReqModal(true);
          }}>{t("Requisition detail", "درخواست تفصیل")}</button>
        <button data-help="verification.report" disabled={write.blocked || !recordsVisible}
          onClick={() => {
            if (selected) {
              setReportReqId(selected.requisition_id);
              setReportLookupInput(String(selected.requisition_id));
            }
            setShowReportModal(true);
          }}>{t("Signed report preview", "دستخط شدہ رپورٹ کا جائزہ")}</button>
      </div>
      <fieldset disabled={write.blocked || !!verifyDialog || !!rejectDialog}>

      {/* Summary KPI Cards */}
      <section className="stats-row">
        <div className="stat-card">
          <span className="stat-label">{t("Awaiting Verification", "تصدیق کے منتظر")}</span>
          <span className="stat-value">{counts.total}</span>
        </div>
        <div className={`stat-card ${counts.critical > 0 ? "urgent" : ""}`}>
          <span className="stat-label">{t("Critical Values", "انتہائی اہم نتائج")}</span>
          <span className="stat-value">{counts.critical}</span>
        </div>
        <div className={`stat-card ${counts.stat > 0 ? "stat-priority" : ""}`}>
          <span className="stat-label">{t("STAT Priority", "فوری ترجیح")}</span>
          <span className="stat-value">{counts.stat}</span>
        </div>
      </section>

      {/* Filter and Search Bar */}
      <section className="card filters-card">
        <div className="field-action-row">
          <Field label={t("Find in queue", "قطار میں تلاش")}>
            <input
              type="search"
              data-help="verification.search"
              value={search}
              placeholder={t("Filter by patient, MRN, code, test name...", "مریض، ایم آر این، کوڈ یا ٹیسٹ نام سے تلاش...")}
              onChange={(e) => setSearch(e.target.value)}
            />
          </Field>
          <label className="check" data-help="verification.search">
            <input
              type="checkbox"
              data-help="verification.search"
              checked={criticalOnly}
              onChange={(e) => setCriticalOnly(e.target.checked)}
            />
            {t("Critical values only", "صرف انتہائی اہم نتائج")}
          </label>
        </div>
      </section>

      <LoadState {...queue} retry={() => setRevision((r) => r + 1)} />

      {/* Queue Table */}
      {!queue.loading && !queue.error && (
        <section className="card queue-section">
          <h2>
            {t("Pending results", "منتظر نتائج")} ({filteredQueue.length})
          </h2>
          {filteredQueue.length === 0 ? (
            <Empty>
              {search || criticalOnly
                ? t("No results match the current filters.", "موجودہ فلٹرز سے کوئی نتیجہ مطابقت نہیں رکھتا۔")
                : t("No results are awaiting verification.", "کوئی نتیجہ تصدیق کا منتظر نہیں۔")}
            </Empty>
          ) : (
            <div className="table-wrap laboratory-table" role="region" aria-label={t("Pending results", "منتظر نتائج")} tabIndex={0}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{t("Priority", "ترجیح")}</th>
                    <th>{t("Patient / MRN", "مریض / ایم آر این")}</th>
                    <th>{t("Test", "ٹیسٹ")}</th>
                    <th>{t("Flagged values", "نشان زد اقدار")}</th>
                    <th>{t("Performer", "ٹیکنیشن")}</th>
                    <th>{t("Entered", "درج وقت")}</th>
                    <th>{t("Actions", "اعمال")}</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredQueue.map((item) => {
                    const isSelected = selected?.result_id === item.result_id;
                    const canVerify = mayDecide(item);
                    const isLate = item.is_overdue;

                    return (
                      <tr
                        key={item.result_id}
                        className={`${isSelected ? "selected-row" : ""} ${
                          item.has_critical_value ? "critical-row" : ""
                        }`}
                      >
                        <td>
                          <div className="badge-group">
                            <span className={`badge priority-${item.priority.toLowerCase()}`}>
                              {item.priority}
                            </span>
                            {item.has_critical_value && (
                              <span className="badge badge-critical" title={t("Critical Value", "انتہائی اہم قدر")}>
                                {t("CRITICAL", "انتہائی اہم")}
                              </span>
                            )}
                            {item.is_correction && (
                              <span className="badge badge-warning" title={t("Correction", "تصحیح")}>
                                {t("Correction", "تصحیح")}
                              </span>
                            )}
                            {isLate && (
                              <span className="badge badge-overdue" title={t("Turnaround Delay", "تاخیر")}>
                                {t("Delayed", "تاخیر")}
                              </span>
                            )}
                          </div>
                        </td>
                        <td>
                          <strong>{item.patient_name}</strong>
                          <div className="text-muted">{item.mrn}</div>
                          <div>{item.requisition_number} · {item.barcode || t("No barcode", "بارکوڈ نہیں")}</div>
                        </td>
                        <td>
                          <strong>{item.code}</strong>
                          <div className="text-muted">{item.test_name}</div>
                        </td>
                        <td>
                          <div className="metrics-summary">
                            {Object.entries(item.flags_jsonb || {}).map(([key, flag]) => {
                              const val = item.metrics_jsonb?.[key];
                              const isCrit = ["CL", "CH", "C"].includes(flag);
                              const isAbn = ["L", "H"].includes(flag);
                              return (
                                <span
                                  key={key}
                                  className={`metric-chip ${isCrit ? "crit" : isAbn ? "abn" : "norm"}`}
                                >
                                  {key}: {String(val)} [{flag}]
                                </span>
                              );
                            })}
                          </div>
                        </td>
                        <td>{item.entered_by_name}</td>
                        <td><bdi>{time(item.entered_at)}</bdi><div>{t("Due", "مقرر وقت")}: {item.due_at ? time(item.due_at) : t("Deadline unknown", "مقرر وقت نامعلوم")}</div></td>
                        <td>
                          <div className="action-buttons">
                            <button
                              type="button"
                              className="secondary btn-sm"
                              aria-expanded={isSelected}
                              data-help="verification.inspect"
                              onClick={() => setSelected(isSelected ? null : item)}
                            >
                              {isSelected ? t("Hide", "چھپائیں") : t("Inspect", "معائنہ")}
                            </button>
                            {status.writable && (
                              <>
                                <button
                                  type="button"
                                  className="btn-sm btn-primary"
                                  data-help="verification.verify"
                                  disabled={!canVerify.allowed || write.blocked || !live}
                                  title={!canVerify.allowed ? canVerify.reason : undefined}
                                  onClick={() => handleOpenVerify(item)}
                                >
                                  {t("Verify", "تصدیق")}
                                </button>
                                <button
                                  type="button"
                                  className="btn-sm btn-danger"
                                  data-help="verification.reject"
                                  disabled={!canVerify.allowed || write.blocked || !live}
                                  onClick={() => handleOpenReject(item)}
                                >
                                  {t("Reject", "مسترد")}
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Selected Result Inspection Card */}
      {selected && !queue.loading && !queue.error && (
        <section className="card detail-inspection-card">
          <header className="card-header">
            <div>
              <h3>
                {t("Result Inspection", "نتیجہ کا تفصیلی جائزہ")}: {selected.test_name} ({selected.code})
              </h3>
              <p className="subtitle">
                {[
                  selected.patient_name,
                  `MRN: ${selected.mrn}`,
                  inspectedRequisition?.gender ? tr(inspectedRequisition.gender) : "",
                  inspectedRequisition ? formatPatientAgeDob(inspectedRequisition) : "",
                  `Result #${selected.result_id}`,
                  `Priority: ${selected.priority}`,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
            <div className="card-actions">
              <button
                type="button"
                className="secondary btn-sm"
                data-help="verification.requisition"
                onClick={() => {
                  setShowReqModal(true);
                  setInspectReqId(selected.requisition_id);
                }}
              >
                {t("Requisition detail", "درخواست تفصیل")}
              </button>
              <button
                type="button"
                className="secondary btn-sm"
                data-help="verification.report"
                onClick={() => {
                  setShowReportModal(true);
                  setReportReqId(selected.requisition_id);
                }}
              >
                {t("Signed report preview", "دستخط شدہ رپورٹ کا جائزہ")}
              </button>
              <button
                type="button"
                className="secondary btn-sm"
                data-help="verification.inspect"
                onClick={() => setSelected(null)}
              >
                {t("Close", "بند کریں")}
              </button>
            </div>
          </header>

          {!mayDecide(selected).allowed && (
            <aside className="notice warning" role="alert">
              {mayDecide(selected).reason}
            </aside>
          )}

          <div className="metrics-grid-detail">
            <h4>{t("Entered Measurements & Metric Flags", "درج پیمائشیں اور انتباہات")}</h4>
            <div className="table-wrap laboratory-table" role="region" aria-label={t("Entered measurements", "درج پیمائشیں")} tabIndex={0}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{t("Metric", "پیمائش")}</th>
                    <th>{t("Measured value", "درج قدر")}</th>
                    <th>{t("Reference range", "حوالہ حد")}</th>
                    <th>{t("Prior / Delta", "سابقہ نتیجہ")}</th>
                    <th>{t("Flag", "نشان")}</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(selected.metrics_jsonb || {}).map(([key, val]) => {
                    const flag = selected.flags_jsonb?.[key] ?? t("Not recorded", "درج نہیں");
                    const isCrit = ["CL", "CH", "C"].includes(flag);
                    const isAbn = ["L", "H"].includes(flag);
                    const schema = selectedSchema.find((m) => m.key === key);
                    const genderKey = inspectedRequisition?.gender || "default";
                    const refArr = schema?.ref?.[genderKey] || schema?.ref?.default || [];
                    const priorVal = priorTestResult?.metrics?.[key];
                    const priorFlag = priorTestResult?.flags?.[key];
                    return (
                      <tr key={key} className={isCrit ? "critical-row" : ""}>
                        <td>
                          <strong>{schema?.label || key}</strong>
                        </td>
                        <td>
                          <bdi>{String(val)}</bdi>
                          {schema?.unit ? ` ${schema.unit}` : ""}
                        </td>
                        <td>{refArr.length ? refArr.join(" – ") : "—"}</td>
                        <td>
                          {priorVal !== undefined && priorVal !== null ? (
                            <span>
                              <bdi>{String(priorVal)}</bdi>
                              {schema?.unit ? ` ${schema.unit}` : ""}
                              {priorFlag ? ` [${priorFlag}]` : ""}
                              {priorTestResult?.published_at ? ` (${time(priorTestResult.published_at)})` : ""}
                            </span>
                          ) : (
                            <span className="muted">—</span>
                          )}
                        </td>
                        <td>
                          <span className={`badge ${isCrit ? "badge-critical" : isAbn ? "badge-warning" : "badge-neutral"}`}>
                            {flag}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {selected.interpretation && (
            <div className="interpretation-box">
              <strong>{t("Technician interpretation", "ٹیکنیشن کی تشریح")}:</strong>
              <p>{selected.interpretation}</p>
            </div>
          )}

          <div className="stamps-box">
            <span className="text-muted">
              {t("Performed by", "ٹیکنیشن")}: {selected.entered_by_name} (<bdi>{time(selected.entered_at)}</bdi>)
            </span>
          </div>

          {status.writable && (
            <footer className="card-footer actions">
              <button
                type="button"
                className="btn-primary"
                data-help="verification.verify"
                disabled={!mayDecide(selected).allowed || write.blocked || !live}
                onClick={() => handleOpenVerify(selected)}
              >
                {t("Verify and publish result", "نتیجہ کی تصدیق اور اشاعت")}
              </button>
              <button
                type="button"
                className="btn-danger"
                data-help="verification.reject"
                disabled={!mayDecide(selected).allowed || write.blocked || !live}
                onClick={() => handleOpenReject(selected)}
              >
                {t("Reject back to bench", "بنچ کو مسترد کریں")}
              </button>
            </footer>
          )}
        </section>
      )}

      </fieldset>
      {/* Verify & Publish Confirmation Modal */}
      {verifyDialog && (
        <Modal
          title={t("Confirm Verification and Publication", "تصدیق و اشاعت کی منظوری")}
          closable={!write.blocked}
          onClose={() => !write.blocked && setVerifyDialog(null)}
        >
          <div className="dialog-body">
            <p>
              {t(
                `Are you sure you want to verify and publish result #${verifyDialog.result_id} for ${verifyDialog.patient_name}?`,
                `کیا آپ نتیجہ نمبر ${verifyDialog.result_id} برائے ${verifyDialog.patient_name} کی تصدیق اور اشاعت کرنا چاہتے ہیں؟`
              )}
            </p>
            <div className="verification-details-summary">
              <div><strong>{t("Test", "ٹیسٹ")}:</strong> {verifyDialog.test_name} ({verifyDialog.code})</div>
              <div><strong>{t("Technician", "ٹیکنیشن")}:</strong> {verifyDialog.entered_by_name}</div>
              <div><strong>{t("Signing with your stamp", "آپ کی مہر کے ساتھ دستخط")}:</strong> {user.name ?? user.display_name ?? user.username ?? ""} ({user.designation ?? t("Lab Verifier", "لیب ویریفائر")})</div>
            </div>

            {verifyDialog.has_critical_value && (
              <aside className="notice error" role="alert">
                <strong>{t("CRITICAL VALUES DETECTED", "انتہائی اہم نتائج موجود ہیں")}</strong>
                <p>
                  {t(
                    "Verifying this result will publish it to the doctor and open an entry in the Critical Results log. You must notify the doctor immediately!",
                    "اس نتیجہ کی تصدیق سے یہ ڈاکٹر کو شائع ہو جائے گا اور اہم نتائج کے لاگ میں درج ہوگا۔ معالج کو فوری اطلاع کرنا لازم ہے!"
                  )}
                </p>
              </aside>
            )}

            <p>{dueAt(verifyDialog)
              ? t("Server deadline", "سرور مقرر وقت") + ": " + time(dueAt(verifyDialog)!)
              : t("Deadline unknown. Entry time is not a deadline.", "مقرر وقت نامعلوم۔ درج وقت آخری وقت نہیں۔")}</p>
            {verifyDialog.is_overdue && (
              <Field label={t("Turnaround Delay Reason (optional, MSDS AAC 4)", "تاخیر کی وجہ (اختیاری، ایم ایس ڈی ایس)")}>
                <input
                  type="text"
                  maxLength={500}
                  data-help="verification.delay_reason"
                  placeholder={t("e.g. Reagent calibration, sample re-run...", "مثلاً ری ایجنٹ کیلیبریشن، نمونہ دوبارہ ٹیسٹ...")}
                  value={delayReason}
                  onChange={(e) => setDelayReason(e.target.value)}
                />
              </Field>
            )}

            {recovery()}
            {write.attempt && !write.busy && <p>{t(
              "A missing queue row does not prove publication. Inspect the matching requisition and result status before another decision. Never replay verification.",
              "قطار میں سطر نہ ہونا اشاعت کا ثبوت نہیں۔ دوسرے فیصلے سے پہلے متعلقہ درخواست و نتیجے کی حالت دیکھیں۔ تصدیق دوبارہ ارسال نہ کریں۔")}</p>}

            <div className="dialog-actions">
              <button
                type="button"
                className="btn-primary"
                data-help="verification.confirm"
                disabled={write.blocked || !live}
                onClick={submitVerify}
              >
                {write.busy ? t("Verifying...", "تصدیق ہو رہی ہے...") : t("Confirm & publish", "منظور اور شائع کریں")}
              </button>
              <button
                type="button"
                className="secondary"
                data-help="verification.verify"
                disabled={write.blocked}
                onClick={() => setVerifyDialog(null)}
              >
                {t("Cancel", "منسوخ")}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Reject Modal */}
      {rejectDialog && (
        <Modal
          title={t("Reject Result Back to Bench", "نتیجہ مسترد کر کے بنچ کو واپس بھیجیں")}
          closable={!write.blocked}
          onClose={() => !write.blocked && setRejectDialog(null)}
        >
          <div className="dialog-body">
            <p>
              {t(
                `Rejecting result #${rejectDialog.result_id} will notify the bench technician that the sample/result is unusable and requires attention.`,
                `نتیجہ نمبر ${rejectDialog.result_id} مسترد کرنے سے بنچ ٹیکنیشن کو اطلاع جائے گی کہ یہ نتیجہ قابل استعمال نہیں اور دوبارہ توجہ درکار ہے۔`
              )}
            </p>

            <Field label={t("Mandatory Rejection Note *", "مسترد کرنے کی لازمی وجہ *")}>
              <textarea
                required
                rows={3}
                maxLength={1000}
                data-help="verification.reject_note"
                placeholder={t("Explain why this result was rejected (e.g. Inconsistent metrics, hemolyzed sample)...", "نتیجہ مسترد کرنے کی وجہ لکھیں (مثلاً غیر مطابقت، نمونہ خراب)...")}
                value={rejectNote}
                onChange={(e) => setRejectNote(e.target.value)}
              />
            </Field>

            {recovery()}

            <div className="dialog-actions">
              <button
                type="button"
                className="btn-danger"
                data-help="verification.confirm"
                disabled={write.blocked || !live || !rejectNote.trim()}
                onClick={submitReject}
              >
                {write.busy ? t("Rejecting...", "مسترد ہو رہا ہے...") : t("Confirm rejection", "مسترد کرنے کی تصدیق")}
              </button>
              <button
                type="button"
                className="secondary"
                data-help="verification.reject"
                disabled={write.blocked}
                onClick={() => setRejectDialog(null)}
              >
                {t("Cancel", "منسوخ")}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Inspect Requisition Modal */}
      {showReqModal && (
        <Modal
          title={t("Requisition Detail", "لیب درخواست کی تفصیل")}
          onClose={() => {
            setShowReqModal(false);
          }}
        >
          <div className="dialog-body">
            <form
              className="field-action-row"
              onSubmit={(e) => {
                e.preventDefault();
                const parsed = Number(reqLookupInput.trim());
                if (Number.isSafeInteger(parsed) && parsed > 0) setInspectReqId(parsed);
              }}
            >
              <Field label={t("Requisition ID", "لیب درخواست نمبر")}>
                <input
                  type="number"
                  min={1}
                  data-help="verification.requisition"
                  value={reqLookupInput}
                  onChange={(e) => setReqLookupInput(e.target.value)}
                  placeholder={t("Enter requisition ID", "درخواست نمبر درج کریں")}
                />
              </Field>
              <button type="submit" data-help="verification.requisition">
                {t("Load requisition", "درخواست کھولیں")}
              </button>
            </form>
            {!inspectReqId && (
              <Empty>
                {t("Inspect a queue row or enter a Requisition ID above.", "قطار کی سطر منتخب کریں یا اوپر درخواست نمبر درج کریں۔")}
              </Empty>
            )}
            {inspectReqId && <LoadState {...reqDetail} retry={reqDetail.reload} />}
            {boundRequisition && (
              <div className="requisition-overview">
                <div><strong>{t("Requisition #", "درخواست نمبر")}:</strong> {boundRequisition.requisition_number}</div>
                <div><strong>{t("Patient", "مریض")}:</strong> {boundRequisition.patient_name} ({boundRequisition.mrn})</div>
                <div><strong>{t("Status", "حالت")}:</strong> {boundRequisition.status}</div>
                <div><strong>{t("Priority", "ترجیح")}:</strong> {boundRequisition.priority}</div>
                <div><strong>{t("Ordered At", "آرڈر وقت")}:</strong> {time(boundRequisition.ordered_at)}</div>
                <h4>{t("Items & Tests", "آئٹمز اور ٹیسٹ")}</h4>
                <ul>
                  {boundRequisition.items?.map((it) => (
                    <li key={it.lab_requisition_item_id}>
                      {it.code} - {it.test_name} ({it.status}) {it.barcode ? `[Barcode: ${it.barcode}]` : ""}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="dialog-actions">
              <button
                type="button"
                className="secondary"
                data-help="verification.requisition"
                onClick={() => {
                  setShowReqModal(false);
                }}
              >
                {t("Close", "بند کریں")}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* View Signed Report Payload Modal */}
      {showReportModal && (
        <Modal
          title={t("Printable Report Payload Preview", "رپورٹ پرنٹ ڈیٹا کا معائنہ")}
          onClose={() => {
            setShowReportModal(false);
            setReportReqId(null);
          }}
        >
          <div className="dialog-body">
            <form
              className="field-action-row"
              onSubmit={(e) => {
                e.preventDefault();
                const parsed = Number(reportLookupInput.trim());
                if (Number.isSafeInteger(parsed) && parsed > 0) setReportReqId(parsed);
              }}
            >
              <Field label={t("Requisition ID", "لیب درخواست نمبر")}>
                <input
                  type="number"
                  min={1}
                  data-help="verification.report"
                  value={reportLookupInput}
                  onChange={(e) => setReportLookupInput(e.target.value)}
                  placeholder={t("Enter requisition ID", "درخواست نمبر درج کریں")}
                />
              </Field>
              <button type="submit" data-help="verification.report">
                {t("Load report preview", "رپورٹ کا جائزہ کھولیں")}
              </button>
            </form>
            {!reportReqId && (
              <Empty>
                {t("Inspect a queue row or enter a Requisition ID above.", "قطار کی سطر منتخب کریں یا اوپر درخواست نمبر درج کریں۔")}
              </Empty>
            )}
            {pdfNotice && <p role="status" className="notice info">{pdfNotice}</p>}
            {reportReqId && <LoadState {...reportPayload} retry={reportPayload.reload} />}
            {signedReport && (
              <div className="report-payload-view">
                <div><strong>{t("Requisition #", "درخواست نمبر")}:</strong> {signedReport.fields.requisition_number}</div>
                <div><strong>{t("Patient", "مریض")}:</strong> {signedReport.fields.patient_name} ({signedReport.fields.mrn})</div>
                <div><strong>{t("Report Complete", "مکمل رپورٹ")}:</strong> {signedReport.fields.complete ? t("Yes (Complete)", "ہاں (مکمل)") : t("No (Partial Report)", "نہیں (جزوی رپورٹ)")}</div>
                <h4>{t("Reported Results", "رپورٹ شدہ نتائج")}</h4>
                {signedReport.fields.results?.map((res) => (
                  <div key={res.result_id} className="card result-card-preview">
                    <strong>{res.code} - {res.test_name}</strong>
                    <div className="text-muted">
                      {t("Performed by", "ٹیکنیشن")}: {res.performed_stamp?.text}
                    </div>
                    {res.verified_stamp && (
                      <div className="text-muted">
                        {t("Verified by", "ویریفائر")}: {res.verified_stamp.text}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
            <div className="dialog-actions">
              <button
                type="button"
                className="btn-primary"
                data-help="verification.report"
                disabled={pdfSaving || !signedReport || !reportReqId}
                onClick={async () => {
                  setPdfSaving(true);
                  setPdfNotice(null);
                  try {
                    const res = await call<{ saved?: boolean }>("clinical-pdf", {
                      path: `/lab/requisitions/${reportReqId}/report/pdf`,
                    });
                    setPdfNotice(
                      res?.saved
                        ? t("PDF saved successfully.", "پی ڈی ایف کامیابی سے محفوظ ہو گئی۔")
                        : t("Save cancelled.", "محفوظ کرنا منسوخ ہوا۔")
                    );
                  } catch (e: any) {
                    setPdfNotice(e?.message ?? t("Failed to save PDF", "پی ڈی ایف محفوظ نہ ہو سکی"));
                  } finally {
                    setPdfSaving(false);
                  }
                }}
              >
                {pdfSaving ? t("Saving PDF...", "پی ڈی ایف محفوظ ہو رہی ہے...") : t("Save report PDF", "رپورٹ پی ڈی ایف محفوظ کریں")}
              </button>
              <button
                type="button"
                className="secondary"
                data-help="verification.report"
                onClick={() => {
                  setShowReportModal(false);
                  setReportReqId(null);
                }}
              >
                {t("Close", "بند کریں")}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
