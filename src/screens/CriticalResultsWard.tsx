import { UiIcon } from "../UiIcon";
import { useEffect, useState } from "react";
import {
  Empty,
  ErrorBox,
  LoadState,
  Modal,
  useLoad,
} from "../components";
import { bilingual as t } from "../i18n";
import type { ClinicalUser } from "../clinical-context";
import type { EstablishmentOut } from "../generated/facility_profile";
import type {
  CriticalResultOut,
  CriticalResultDetailOut,
} from "../generated/critical_results_ward";
import {
  listCritical,
  getCritical,
} from "../generated/critical_results_ward";
import {
  criticalResultsWardAccess,
  getCriticalStatusBadge,
} from "../critical-results-ward-policy";

export interface CriticalResultsWardProps {
  user: ClinicalUser;
  connected: boolean;
  stream: string;
  establishment: EstablishmentOut;
  timeZone?: string;
  initialAdmissionId?: number;
  screenId?: "critical_results_ward" | "critical_results_er" | string;
}

export function CriticalResultsWard({
  user,
  connected,
  stream,
  establishment,
  timeZone,
  initialAdmissionId,
  screenId = "critical_results_ward",
}: CriticalResultsWardProps) {
  const isEr = screenId === "critical_results_er";
  const screenView =
    establishment.views.screens.find(
      (s) => s.screen_id === screenId,
    )?.view || "full";

  const access = criticalResultsWardAccess(user.permissions, screenView);

  const [tick, setTick] = useState(0);
  const [openOnly, setOpenOnly] = useState(true);
  const [sourceFilter, setSourceFilter] = useState<"All" | "Lab" | "Imaging">("All");
  const [admissionFilter, setAdmissionFilter] = useState<string>(
    initialAdmissionId ? String(initialAdmissionId) : "",
  );
  const [selectedResultId, setSelectedResultId] = useState<number | null>(null);

  // Load critical results list
  const resultsState = useLoad(
    async () => {
      if (!access.canView) return [];
      const admissionIdNum = admissionFilter.trim()
        ? parseInt(admissionFilter.trim(), 10)
        : null;
      return listCritical({
        open_only: openOnly,
        source: sourceFilter === "All" ? null : sourceFilter,
        admission_id: admissionIdNum && !isNaN(admissionIdNum) ? admissionIdNum : null,
        limit: 100,
      });
    },
    [access.canView, openOnly, sourceFilter, admissionFilter, tick],
  );

  // Load detail record when a result is selected
  const detailState = useLoad(
    async () => {
      if (!selectedResultId || !access.canView) return null;
      return getCritical(selectedResultId);
    },
    [selectedResultId, access.canView],
  );

  // Realtime event listener for critical_result.updated and system notifications
  useEffect(() => {
    if (!connected) return;
    const handleEvent = (e: CustomEvent) => {
      const topic = e.detail?.topic || "";
      if (
        topic === "critical_result.updated" ||
        topic.startsWith("session.") ||
        topic.startsWith("system.") ||
        topic === "notification.created"
      ) {
        setTick((t) => t + 1);
      }
    };
    window.addEventListener("haspataal:event" as any, handleEvent);
    return () => window.removeEventListener("haspataal:event" as any, handleEvent);
  }, [connected]);

  const resultsReady = !resultsState.loading && !resultsState.error && resultsState.data !== undefined;
  const items = resultsReady ? resultsState.data ?? [] : [];
  const overdueCount = items.filter((i) => i.is_overdue && i.status !== "Acknowledged").length;

  if (access.isDenied) {
    return (
      <section className="critical-results-screen" aria-labelledby="screen-title">
        <h1 id="screen-title">
          {t("Critical results of my patients", "میرے مریضوں کے ہنگامی نتائج")}
        </h1>
        <ErrorBox
          error={t(
            "You do not have permission to view inpatient critical diagnostic results.",
            "آپ کے پاس داخل مریضوں کے ہنگامی تشخیصی نتائج دیکھنے کی اجازت نہیں ہے۔",
          )}
        />
      </section>
    );
  }

  return (
    <section className="critical-results-screen" aria-labelledby="screen-title">
      <header className="screen-header">
        <div className="section-heading">
          <div>
            <h1 id="screen-title">
              {t("Critical results of my patients", "میرے مریضوں کے ہنگامی نتائج")}
            </h1>
            <p className="screen-purpose">
              {t(
                "See the critical results of the patients in the ward or the department, and who was told.",
                "وارڈ یا شعبے کے مریضوں کے ہنگامی نتائج اور ان کی اطلاع کی تفصیلات دیکھیں۔",
              )}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-secondary"
            data-help="crit_ward.refresh"
            onClick={() => setTick((t) => t + 1)}
            title={t("Refresh critical results", "تازہ کریں")}
          >
            {t("Refresh", "تازہ کریں")}
          </button>
        </div>

        {access.isRetiring && (
          <div className="banner banner-warning" role="alert">
            <strong>
              {t(
                "No new critical results from now on",
                "اب سے نئے ہنگامی نتائج موصول نہیں ہوں گے",
              )}
            </strong>{" "}
            —{" "}
            {isEr
              ? t(
                  "Emergency department service is retiring; finalize open communications only.",
                  "ایمرجنسی سروس ریٹائر ہو رہی ہے؛ صرف کھلی ہوئی اطلاعات مکمل کریں۔",
                )
              : t(
                  "Inpatient service is retiring; finalize open communications only.",
                  "ان ڈور سروس ریٹائر ہو رہی ہے؛ صرف کھلی ہوئی اطلاعات مکمل کریں۔",
                )}
          </div>
        )}

        {access.isRecordsOnly && (
          <div className="banner banner-info" role="status">
            <strong>
              {t("Records Only Mode", "صرف ریکارڈز موڈ")}
            </strong>{" "}
            —{" "}
            {isEr
              ? t(
                  "Emergency department service is retired. Critical results are displayed in read-only mode.",
                  "ایمرجنسی سروس ریٹائر ہو چکی ہے۔ ہنگامی نتائج صرف مطالعہ کے لیے ہیں۔",
                )
              : t(
                  "Inpatient service is retired. Critical results are displayed in read-only mode.",
                  "ان ڈور سروس ریٹائر ہو چکی ہے۔ ہنگامی نتائج صرف مطالعہ کے لیے ہیں۔",
                )}
          </div>
        )}

        {/* Read-back policy alert per rule:abc8a2c23d */}
        <div
          className="alert alert-warning"
          style={{
            background: "var(--warning)",
            border: "1px solid var(--warning-ink)",
            padding: "var(--space-3)",
            borderRadius: "var(--radius-control)",
            marginTop: "var(--space-2)",
            fontSize: "var(--font-sm)",
            color: "var(--warning-ink)",
          }}
        >
          <strong><UiIcon name="alert" /> {t("Clinical Nursing Hand-off Policy (rule:abc8a2c23d)", "طبی نرسنگ پروٹوکول (اصول abc8a2c23d)")}:</strong>{" "}
          {isEr
            ? t(
                "When the lab or radiology phones the emergency department with a critical result, the triage nurse must read the values back and immediately notify the emergency physician.",
                "جب لیب یا ریڈیالوجی ایمرجنسی کو ہنگامی نتیجہ فون کرے، نرس کو نتائج واپس پڑھ کر سنانے ہوں گے اور فوری ایمرجنسی معالج کو بتانا ہوگا۔",
              )
            : t(
                "When the lab or radiology phones the ward with a critical result, the nurse must read the values back and immediately notify the treating doctor.",
                "جب لیب یا ریڈیالوجی وارڈ کو ہنگامی نتیجہ فون کرے، نرس کو نتائج واپس پڑھ کر سنانے ہوں گے اور فوری معالج کو بتانا ہوگا۔",
              )}
        </div>

        {overdueCount > 0 && (
          <div
            className="alert alert-danger"
            style={{
              background: "var(--error)",
              border: "1px solid var(--danger-ink)",
              padding: "var(--space-3)",
              borderRadius: "var(--radius-control)",
              marginTop: "var(--space-2)",
              fontSize: "var(--font-sm)",
              color: "var(--danger-ink)",
              fontWeight: "bold",
            }}
          >
            <UiIcon name="siren" /> {t("URGENT ATTENTION", "فوری توجہ")}: {overdueCount}{" "}
            {t(
              "critical result(s) are OVERDUE for clinician communication or doctor action!",
              "ہنگامی نتائج ڈاکٹر کو مطلع کرنے میں تاخیر کا شکار ہیں!",
            )}
          </div>
        )}
      </header>

      {/* Filter Toolbar */}
      <div
        className="filter-bar card"
        style={{
          border: "1px solid var(--line)",
          background: "var(--soft)",
          padding: "var(--space-3)",
          borderRadius: "var(--radius-control)",
          marginTop: "var(--space-4)",
          display: "flex",
          flexWrap: "wrap",
          gap: "var(--space-4)",
          alignItems: "center",
        }}
      >
        <label style={{ display: "flex", alignItems: "center", gap: "0.35rem", fontSize: "var(--font-sm)", cursor: "pointer" }}>
          <input
            type="checkbox"
            data-help="crit_ward.filter_open"
            checked={openOnly}
            onChange={(e) => setOpenOnly(e.target.checked)}
          />
          <strong>{t("Open / Communicating only", "صرف کھلے اور زیر اطلاع")}</strong>
        </label>

        <div style={{ display: "flex", alignItems: "center", gap: "var(--space-2)", fontSize: "var(--font-sm)" }}>
          <label htmlFor="source-select">{t("Source", "ذریعہ")}:</label>
          <select
            id="source-select"
            data-help="crit_ward.filter_source"
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value as any)}
            style={{ padding: "4px 8px" }}
          >
            <option value="All">{t("All Sources (Lab & Imaging)", "تمام ذرائع (لیب و ایکسرے)")}</option>
            <option value="Lab">{t("Laboratory Only", "صرف لیبارٹری")}</option>
            <option value="Imaging">{t("Imaging / Radiology Only", "صرف عکس نگاری")}</option>
          </select>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "var(--space-2)", fontSize: "var(--font-sm)" }}>
          <label htmlFor="admission-filter-input">{t("Admission ID", "داخلہ نمبر")}:</label>
          <input
            id="admission-filter-input"
            type="number"
            placeholder={t("Filter stay...", "داخلہ فلٹر...")}
            data-help="crit_ward.admission_input"
            value={admissionFilter}
            onChange={(e) => setAdmissionFilter(e.target.value)}
            style={{ width: "120px", padding: "4px 8px" }}
          />
          {admissionFilter && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              data-help="crit_ward.admission_clear"
              onClick={() => setAdmissionFilter("")}
            >
              {t("Clear", "صاف")}
            </button>
          )}
        </div>
      </div>

      {/* Main List */}
      <div style={{ marginTop: "var(--space-4)" }}>
        <LoadState
          loading={resultsState.loading}
          error={resultsState.error}
          retry={resultsState.reload}
        />

        {resultsReady && items.length === 0 && (
          <Empty>
            {t(
              "No critical diagnostic results found matching current filters.",
              "موجودہ شرائط کے مطابق کوئی ہنگامی تشخیصی نتائج نہیں ملے۔",
            )}
          </Empty>
        )}

        {items.length > 0 && (
          <div className="table-wrap ward-data-table" role="region" aria-label={t("Critical results", "ہنگامی نتائج")} tabIndex={0}>
            <table className="data-table" style={{ width: "100%", borderCollapse: "collapse", fontSize: "var(--font-sm)" }}>
              <thead>
                <tr style={{ borderBottom: "2px solid var(--line)", textAlign: "start", background: "var(--soft)" }}>
                  <th style={{ padding: "var(--space-2)" }}>{t("Result ID / Source", "نتیجہ نمبر / ذریعہ")}</th>
                  <th style={{ padding: "var(--space-2)" }}>{t("Patient & Bed", "مریض اور بستر")}</th>
                  <th style={{ padding: "var(--space-2)" }}>{t("Critical Finding", "ہنگامی نتیجہ")}</th>
                  <th style={{ padding: "var(--space-2)" }}>{t("Status & Overdue", "حیثیت اور تاخیر")}</th>
                  <th style={{ padding: "var(--space-2)" }}>{t("Requester Doctor", "معالج")}</th>
                  <th style={{ padding: "var(--space-2)", textAlign: "end" }}>{t("Details", "تفصیل")}</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const badge = getCriticalStatusBadge(item.status, item.is_overdue);
                  const isOverdue = item.is_overdue && item.status !== "Acknowledged";
                  return (
                    <tr
                      key={`crit-${item.critical_result_id}`}
                      style={{
                        borderBottom: "1px solid var(--line)",
                        background: isOverdue ? "var(--error)" : "transparent",
                      }}
                    >
                      <td style={{ padding: "var(--space-2)" }}>
                        <strong>{item.critical_number}</strong>
                        <div>
                          <span
                            className="badge"
                            style={{
                              padding: "1px 6px",
                              borderRadius: "var(--radius-small)",
                              fontSize: "var(--font-xs)",
                              background: item.source === "Lab" ? "var(--info-surface)" : "var(--soft)",
                              color: item.source === "Lab" ? "var(--info-ink)" : "var(--ink)",
                            }}
                          >
                            {item.source}
                          </span>
                        </div>
                      </td>

                      <td style={{ padding: "var(--space-2)" }}>
                        <strong>{item.patient_name}</strong>
                        <div style={{ fontSize: "var(--font-sm)", color: "var(--muted)" }}>
                          MRN: {item.mrn}
                        </div>
                        <div style={{ fontSize: "var(--font-sm)", color: "var(--muted)" }}>
                          {t("Ward", "وارڈ")}: {item.ward_name || "N/A"} | {t("Bed", "بستر")}: {item.bed_label || "N/A"}
                        </div>
                        {item.admission_number && (
                          <div style={{ fontSize: "var(--font-xs)", color: "var(--muted)" }}>
                            {item.admission_number}
                          </div>
                        )}
                      </td>

                      <td style={{ padding: "var(--space-2)" }}>
                        <div style={{ fontWeight: "bold", color: "var(--danger-ink)" }}>
                          {item.test_name}
                        </div>
                        <div style={{ marginTop: "2px", color: "var(--ink)", fontSize: "var(--font-sm)" }}>
                          {item.finding}
                        </div>
                        {item.notifiable_disease && (
                          <div style={{ marginTop: "4px" }}>
                            <span className="badge badge-warning" style={{ background: "var(--warning)", color: "var(--warning-ink)", padding: "1px 5px", fontSize: "var(--font-xs)" }}>
                              <UiIcon name="bell" /> {t("Notifiable", "قابل اطلاع")}: {item.notifiable_disease}
                            </span>
                          </div>
                        )}
                      </td>

                      <td style={{ padding: "var(--space-2)" }}>
                        <div>
                          <span
                            className="badge"
                            style={{
                              padding: "2px 6px",
                              borderRadius: "var(--radius-small)",
                              fontWeight: "bold",
                              fontSize: "var(--font-xs)",
                              background: badge.tone === "danger" ? "var(--error)"
                                : badge.tone === "warning" ? "var(--warning)"
                                : badge.tone === "info" ? "var(--info-surface)" : "var(--success-surface)",
                              color: badge.tone === "danger" ? "var(--danger-ink)"
                                : badge.tone === "warning" ? "var(--warning-ink)"
                                : badge.tone === "info" ? "var(--info-ink)" : "var(--success-ink)",
                            }}
                          >
                            {badge.label}
                          </span>
                        </div>
                        {isOverdue && (
                          <div style={{ color: "var(--danger-ink)", fontWeight: "bold", fontSize: "var(--font-xs)", marginTop: "3px" }}>
                            <UiIcon name="siren" /> {t("OVERDUE", "تاخیر شدہ")}
                          </div>
                        )}
                        <div style={{ fontSize: "var(--font-xs)", color: "var(--muted)", marginTop: "2px" }}>
                          {t("Reported", "رپورٹ")}: {new Date(item.reported_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </div>
                      </td>

                      <td style={{ padding: "var(--space-2)" }}>
                        <div>{item.requester_doctor_name || t("Unassigned", "غیر متعین")}</div>
                        {item.acknowledged_by_name && (
                          <div style={{ fontSize: "var(--font-xs)", color: "var(--success-ink)", marginTop: "2px" }}>
                            <UiIcon name="check" /> {t("Acknowledged by", "تسلیم کنندہ")}: {item.acknowledged_by_name}
                          </div>
                        )}
                      </td>

                      <td style={{ padding: "var(--space-2)", textAlign: "end" }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          data-help="crit_ward.view_detail"
                          onClick={() => setSelectedResultId(item.critical_result_id)}
                        >
                          {t("Details & Log", "تفصیل و ریکارڈ")}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Critical Result Details & Communication Log Modal */}
      {selectedResultId && (
        <Modal
          title={`${t("Critical Result Detail", "ہنگامی نتیجہ کی تفصیل")} #${selectedResultId}`}
          onClose={() => setSelectedResultId(null)}
        >
          <div>
            <LoadState
              loading={detailState.loading}
              error={detailState.error}
              retry={detailState.reload}
            />

            {!detailState.loading && !detailState.error && detailState.data && (
              <div className="critical-detail-view" style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)" }}>
                <div style={{ background: "var(--soft)", padding: "var(--space-3)", borderRadius: "var(--radius-control)", border: "1px solid var(--line)" }}>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--space-2)", fontSize: "var(--font-sm)" }}>
                    <div><strong>{t("Critical ID", "نمبر")}:</strong> {detailState.data.critical_number}</div>
                    <div><strong>{t("Source", "ذریعہ")}:</strong> {detailState.data.source}</div>
                    <div><strong>{t("Patient", "مریض")}:</strong> {detailState.data.patient_name} ({detailState.data.mrn})</div>
                    <div><strong>{t("Ward / Bed", "وارڈ / بستر")}:</strong> {detailState.data.ward_name || "N/A"} / {detailState.data.bed_label || "N/A"}</div>
                    <div><strong>{t("Test Name", "ٹیسٹ")}:</strong> {detailState.data.test_name}</div>
                    <div><strong>{t("Status", "حیثیت")}:</strong> {detailState.data.status}</div>
                    <div><strong>{t("Reported By", "رپورٹ کنندہ")}:</strong> {detailState.data.reported_by_name}</div>
                    <div><strong>{t("Requester Doctor", "معالج")}:</strong> {detailState.data.requester_doctor_name || "N/A"}</div>
                  </div>

                  <div style={{ marginTop: "var(--space-3)", padding: "var(--space-2)", background: "var(--error)", border: "1px solid var(--danger-ink)", borderRadius: "var(--radius-small)" }}>
                    <div style={{ fontSize: "var(--font-sm)", color: "var(--danger-ink)", fontWeight: "bold" }}>{t("CRITICAL FINDING / VALUES", "ہنگامی نتیجہ / قدریں")}:</div>
                    <div style={{ fontSize: "1rem", fontWeight: "bold", color: "var(--danger-ink)", marginTop: "2px" }}>
                      {detailState.data.finding}
                    </div>
                  </div>
                </div>

                {/* Communication Log */}
                <div>
                  <h3 style={{ fontSize: "1rem", margin: "0 0 0.5rem 0" }}>
                    {t("Communication Log (Who was told)", "اطلاع کا ریکارڈ (کس کو بتایا گیا)")}
                  </h3>
                  {detailState.data.communications.length === 0 ? (
                    <div style={{ color: "var(--muted)", fontStyle: "italic", fontSize: "var(--font-sm)" }}>
                      {t("No communications recorded yet. Result is Open awaiting notification.", "ابھی تک کوئی اطلاع ریکارڈ نہیں ہوئی۔ نتیجہ کھلا ہے اور اطلاع کا منتظر ہے۔")}
                    </div>
                  ) : (
                    <div className="table-wrap ward-data-table" role="region" aria-label={t("Communication history", "اطلاع کی تاریخ")} tabIndex={0}>
                      <table className="data-table" style={{ width: "100%", borderCollapse: "collapse", fontSize: "var(--font-sm)" }}>
                        <thead>
                          <tr style={{ borderBottom: "1px solid var(--line)", background: "var(--soft)", textAlign: "start" }}>
                            <th style={{ padding: "var(--space-2)" }}>{t("Time", "وقت")}</th>
                            <th style={{ padding: "var(--space-2)" }}>{t("Informed By", "مطلع کنندہ")}</th>
                            <th style={{ padding: "var(--space-2)" }}>{t("Recipient", "وصول کنندہ")}</th>
                            <th style={{ padding: "var(--space-2)" }}>{t("Means", "ذریعہ")}</th>
                            <th style={{ padding: "var(--space-2)" }}>{t("Read Back?", "پڑھ کر سنایا؟")}</th>
                            <th style={{ padding: "var(--space-2)" }}>{t("Notes", "نوٹس")}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {detailState.data.communications.map((c) => (
                            <tr key={`comm-${c.communication_id}`} style={{ borderBottom: "1px solid var(--soft)" }}>
                              <td style={{ padding: "var(--space-2)" }}>{new Date(c.informed_at).toLocaleString()}</td>
                              <td style={{ padding: "var(--space-2)" }}>{c.informed_by_name}</td>
                              <td style={{ padding: "var(--space-2)" }}>
                                <strong>{c.recipient_name}</strong>
                                <div style={{ fontSize: "var(--font-xs)", color: "var(--muted)" }}>{c.recipient_role}</div>
                              </td>
                              <td style={{ padding: "var(--space-2)" }}>{c.means}</td>
                              <td style={{ padding: "var(--space-2)" }}>
                                {c.read_back ? (
                                  <span style={{ color: "var(--success-ink)", fontWeight: "bold" }}><UiIcon name="check" /> {t("Yes", "ہاں")}</span>
                                ) : (
                                  <span style={{ color: "var(--danger-ink)" }}><UiIcon name="close" /> {t("No", "نہیں")}</span>
                                )}
                              </td>
                              <td style={{ padding: "var(--space-2)", color: "var(--muted)" }}>{c.note || "—"}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Doctor Acknowledgement & Action Taken */}
                {detailState.data.acknowledged_at && (
                  <div style={{ background: "var(--success-surface)", border: "1px solid var(--success-ink)", padding: "var(--space-3)", borderRadius: "var(--radius-control)" }}>
                    <h3 style={{ margin: "0 0 0.5rem 0", fontSize: "0.95rem", color: "var(--success-ink)" }}>
                      <UiIcon name="check" /> {t("Doctor Acknowledgement", "ڈاکٹر کی تصدیق")}
                    </h3>
                    <div style={{ fontSize: "var(--font-sm)", color: "var(--success-ink)" }}>
                      <div><strong>{t("Acknowledged By", "تصدیق کنندہ")}:</strong> {detailState.data.acknowledged_by_name}</div>
                      <div><strong>{t("Time", "وقت")}:</strong> {new Date(detailState.data.acknowledged_at).toLocaleString()}</div>
                      {detailState.data.action_taken && (
                        <div style={{ marginTop: "4px" }}>
                          <strong>{t("Action Taken", "کی گئی کارروائی")}:</strong> {detailState.data.action_taken}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "var(--space-2)" }}>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    data-help="crit_ward.close_detail"
                    onClick={() => setSelectedResultId(null)}
                  >
                    {t("Close", "بند کریں")}
                  </button>
                </div>
              </div>
            )}
          </div>
        </Modal>
      )}
    </section>
  );
}
