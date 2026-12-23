import React, { useEffect, useMemo, useState } from "react";
import { UiIcon } from "../UiIcon";
import {
  Empty,
  ErrorBox,
  Field,
  LoadState,
  useLoad,
} from "../components";
import { bilingual as t, tr } from "../i18n";
import type { ClinicalUser } from "../clinical-context";
import type { EstablishmentOut } from "../generated/facility_profile";
import type {
  MedicationWorklistItemOut,
  HighAlertListOut,
} from "../generated/medication_safety_ward";
import {
  safetyWorklist,
  highAlertList,
} from "../generated/medication_safety_ward";
import {
  getMedicationSafetyWardScreenView,
  calculateSafetyWorklistCounts,
  filterSafetyWorklist,
  SAFETY_KINDS_META,
  HIGH_ALERT_CATEGORY_NOTES,
  type SafetyItemKind,
} from "../medication-safety-ward-policy";
import { api, call } from "../bridge";

export interface MedicationSafetyWardProps {
  user: ClinicalUser;
  establishment?: EstablishmentOut | null;
  connected?: boolean;
  stream?: string | null;
  initialWardId?: number | null;
  onNavigateScreen?: (screen: string) => void;
}

interface WardOption {
  ward_id: number;
  name: string;
}

const BED_MATRIX_PERMS = [
  "ipd.bed.view",
  "cssd.operate",
  "infection.control.manage",
  "complaint.manage",
  "incident.view",
  "facility.drill.manage",
  "roster.manage.all",
  "facility.equipment.manage",
  "pharmacy.storage.record",
];

export function MedicationSafetyWard({
  user,
  establishment: propEstablishment,
  connected = true,
  stream = "Live",
  initialWardId = null,
  onNavigateScreen,
}: MedicationSafetyWardProps) {
  const canViewSafety =
    (user.permissions?.includes("medication.safety.view") ?? false) ||
    (user.permissions?.includes("patient.wristband.print") ?? false);

  const canReadBedMatrix = useMemo(
    () => (user.permissions ?? []).some((p) => BED_MATRIX_PERMS.includes(p)),
    [user.permissions],
  );

  const [revision, setRevision] = useState(0);
  const [realtimeNotice, setRealtimeNotice] = useState<string | null>(null);

  const [est, setEst] = useState<EstablishmentOut | null>(propEstablishment || null);
  useEffect(() => {
    if (propEstablishment) setEst(propEstablishment);
  }, [propEstablishment]);

  const screenView = getMedicationSafetyWardScreenView(est);

  const [activeTab, setActiveTab] = useState<"worklist" | "high_alert">("worklist");
  const [selectedWardId, setSelectedWardId] = useState<number | null>(initialWardId);
  const [selectedKind, setSelectedKind] = useState<SafetyItemKind | "All">("All");
  const [overdueOnly, setOverdueOnly] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);

  const [matrixWards, setMatrixWards] = useState<WardOption[]>([]);
  useEffect(() => {
    let cancelled = false;
    async function loadWards() {
      if (!canReadBedMatrix) {
        setMatrixWards([]);
        return;
      }
      try {
        const res = await api<{ wards?: { ward_id: number; name?: string }[] }>(
          "GET",
          "/beds/matrix?include_beds=false",
        );
        if (cancelled) return;
        const list = Array.isArray(res?.wards) ? res.wards : [];
        setMatrixWards(
          list.map((w) => ({
            ward_id: w.ward_id,
            name: w.name || `Ward #${w.ward_id}`,
          })),
        );
      } catch {
        if (!cancelled) setMatrixWards([]);
      }
    }
    void loadWards();
    return () => {
      cancelled = true;
    };
  }, [canReadBedMatrix, revision]);

  const worklistLoad = useLoad<MedicationWorklistItemOut[]>(async () => {
    if (!canViewSafety) return [];
    const q: { ward_id?: number | null } = {};
    if (selectedWardId) q.ward_id = selectedWardId;
    return await safetyWorklist(q);
  }, [canViewSafety, selectedWardId, revision]);

  const rawWorklist = worklistLoad.data || [];

  const wardsList = useMemo(() => {
    const byId = new Map<number, string>();
    for (const w of matrixWards) byId.set(w.ward_id, w.name);
    for (const item of rawWorklist) {
      if (item.ward_id && !byId.has(item.ward_id)) {
        byId.set(item.ward_id, item.ward_name || `Ward #${item.ward_id}`);
      }
    }
    return Array.from(byId.entries())
      .map(([ward_id, name]) => ({ ward_id, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [matrixWards, rawWorklist]);

  const counts = calculateSafetyWorklistCounts(rawWorklist);
  const filteredWorklist = filterSafetyWorklist(rawWorklist, {
    wardId: selectedWardId,
    kind: selectedKind,
    overdueOnly,
    searchQuery,
  });

  const highAlertLoad = useLoad<HighAlertListOut>(async () => {
    return await highAlertList();
  }, [revision]);

  const highAlertData = highAlertLoad.data;

  useEffect(() => {
    return window.terminal?.subscribe((event) => {
      if (event.type === "event") {
        const topic = event.event_type || "";
        if (topic === "medication.order.updated") {
          setRealtimeNotice(
            t(
              "Medication orders updated. Safety worklist refreshed.",
              "ادویات کے آرڈرز تبدیل ہوئے۔ سیفٹی لسٹ تازہ کر دی گئی ہے۔",
            ),
          );
          setRevision((r) => r + 1);
        } else if (topic === "pharmacy.recall.updated") {
          setRealtimeNotice(
            t(
              "Pharmacy recall updated. High-alert items refreshed.",
              "فارمیسی ری کال جاری ہوئی۔ سیفٹی بورڈ تازہ کر دیا گیا ہے۔",
            ),
          );
          setRevision((r) => r + 1);
        } else if (topic === "establishment.changed") {
          setRealtimeNotice(
            t(
              "Establishment profile updated. Medication safety view refreshed.",
              "ادارے کی سیٹنگز تبدیل ہوئیں۔ سیفٹی ویو تازہ کر دیا گیا ہے۔",
            ),
          );
          setRevision((r) => r + 1);
        } else if (topic.startsWith("system.") || topic.startsWith("notification.")) {
          setRevision((r) => r + 1);
        }
      } else if (event.type === "stream" && event.status === "Live" && event.resync) {
        setRevision((r) => r + 1);
      }
    });
  }, []);

  const handleDownloadHighAlertPdf = async () => {
    setDownloadNotice(null);
    try {
      const res = await call<{ saved?: boolean }>("clinical-pdf", {
        path: "/medication-safety/high-alert-list/pdf",
      });
      if (res?.saved) {
        setDownloadNotice(
          t(
            "High-alert medicines list PDF saved. Display prominently at the nursing station (MSDS 56 ii).",
            "ہائی الرٹ ادویات کی فہرست پی ڈی ایف محفوظ ہو گئی۔ نرسنگ اسٹیشن پر نمایاں آویزاں کریں۔",
          ),
        );
      }
    } catch (err: any) {
      setDownloadNotice(
        t("Failed to download High-Alert PDF: ", "ہائی الرٹ پی ڈی ایف ڈاؤنلوڈ نہ ہو سکی: ") +
          (err?.message || "Error"),
      );
    }
  };

  const handleDownloadPolicyPdf = async () => {
    setDownloadNotice(null);
    try {
      const res = await call<{ saved?: boolean }>("clinical-pdf", {
        path: "/medication-safety/policy/pdf",
      });
      if (res?.saved) {
        setDownloadNotice(
          t(
            "Hospital medication safety policy PDF saved. Available for clinical staff review.",
            "ہسپتال میڈیکیشن سیفٹی پالیسی پی ڈی ایف محفوظ ہو گئی۔ طبی عملے کے مطالعہ کے لیے دستیاب ہے۔",
          ),
        );
      }
    } catch (err: any) {
      setDownloadNotice(
        t("Failed to download Medication Policy PDF: ", "میڈیکیشن پالیسی پی ڈی ایف ڈاؤنلوڈ نہ ہو سکی: ") +
          (err?.message || "Error"),
      );
    }
  };

  if (screenView === "hidden" || !canViewSafety) {
    return (
      <Empty>
        {t(
          "Medication safety board is unavailable for your current permissions or facility profile.",
          "میڈیکیشن سیفٹی بورڈ آپ کی موجودہ اجازت یا سہولت پروفائل میں دستیاب نہیں۔",
        )}
      </Empty>
    );
  }

  return (
    <section className="medication-safety-ward-container">
      <div className="section-heading">
        <div>
          <span className="eyebrow">{t("MEDICATION SAFETY", "ادویاتی تحفظ")}</span>
          <h1>{t("Medication safety board", "میڈیکیشن سیفٹی بورڈ")}</h1>
          <p>
            {t(
              "High-alert medicines, look-alike sound-alike pairs and proactive ward safety worklist (MSDS MOM 51–71).",
              "ہائی الرٹ ادویات، ملتی جلتی ادویات اور ادویاتی حفاظتی امور کی فہرست (MSDS MOM 51–71)۔",
            )}
          </p>
        </div>

        <div className="card-actions">
          <button
            type="button"
            data-help="medication_safety_ward.btn_print_high_alert"
            onClick={handleDownloadHighAlertPdf}
          >
            <UiIcon name="printer" /> {t("Print high-alert list PDF", "ہائی الرٹ لسٹ پرنٹ")}
          </button>

          <button
            type="button"
            data-help="medication_safety_ward.btn_download_policy"
            onClick={handleDownloadPolicyPdf}
          >
            <UiIcon name="document" /> {t("Medication policy PDF", "میڈیکیشن پالیسی پی ڈی ایف")}
          </button>

          <button
            type="button"
            data-help="medication_safety_ward.btn_refresh"
            onClick={() => setRevision((r) => r + 1)}
          >
            {t("Refresh", "تازہ کریں")}
          </button>
        </div>
      </div>

      <p role="status" className="muted pharmacy-status-line">
        {tr(connected ? stream || "Live" : "Offline")} ·{" "}
        {screenView === "records"
          ? t("Records only — reference lists remain available.", "صرف ریکارڈ — حوالہ فہرستیں دستیاب ہیں۔")
          : screenView === "open_work"
            ? t("Inpatient service retiring — open safety actions continue.", "ان ڈور سروس ریٹائر — کھلے حفاظتی امور جاری۔")
            : t("Ward & pharmacy medication safety surveillance", "وارڈ اور فارمیسی ادویاتی حفاظتی نگرانی")}
      </p>

      {screenView === "open_work" && (
        <p className="notice" role="status">
          <strong>{t("Inpatient service retiring:", "ان پیشنٹ سروس ختم کی جا رہی ہے:")}</strong>{" "}
          {t(
            "No new inpatient work from now on. Active medication safety actions for admitted patients continue.",
            "اب نیا داخلہ نہیں ہوگا۔ موجودہ داخل مریضوں کی ادویاتی حفاظت کا عمل جاری رہے گا۔",
          )}
        </p>
      )}

      {downloadNotice && (
        <div role="status" className="notice flex-between">
          <span>{downloadNotice}</span>
          <button
            type="button"
            aria-label={t("Dismiss", "بند کریں")}
            data-help="medication_safety_ward.btn_dismiss_download"
            onClick={() => setDownloadNotice(null)}
          >
            <UiIcon name="close" />
          </button>
        </div>
      )}

      {realtimeNotice && (
        <div role="status" className="notice flex-between">
          <span>{realtimeNotice}</span>
          <button
            type="button"
            aria-label={t("Dismiss", "بند کریں")}
            data-help="medication_safety_ward.btn_dismiss_realtime"
            onClick={() => setRealtimeNotice(null)}
          >
            <UiIcon name="close" />
          </button>
        </div>
      )}

      <div className="kpi-grid safety-kpi-grid">
        <button
          type="button"
          data-help="medication_safety_ward.tab_worklist"
          className={`criteria-card safety-kpi-tile ${selectedKind === "All" && !overdueOnly ? "selected" : ""}`}
          onClick={() => {
            setActiveTab("worklist");
            setSelectedKind("All");
            setOverdueOnly(false);
          }}
        >
          <span className="fine muted">{t("Total safety items", "کل سیفٹی امور")}</span>
          <strong className="kpi-value">{counts.Total}</strong>
        </button>

        <button
          type="button"
          data-help="medication_safety_ward.checkbox_overdue_only"
          className={`criteria-card safety-kpi-tile ${overdueOnly ? "selected" : ""} ${counts.Overdue > 0 ? "safety-kpi-danger" : ""}`}
          onClick={() => {
            setActiveTab("worklist");
            setOverdueOnly(true);
          }}
        >
          <span className="fine muted">{t("Overdue actions", "میعاد ختم امور")}</span>
          <strong className="kpi-value">{counts.Overdue}</strong>
        </button>

        <button
          type="button"
          data-help="medication_safety_ward.select_kind"
          className={`criteria-card safety-kpi-tile ${selectedKind === "NoWristband" ? "selected" : ""}`}
          onClick={() => {
            setActiveTab("worklist");
            setSelectedKind("NoWristband");
          }}
        >
          <span className="fine muted">{t("Missing wristbands", "کلائی بینڈ غائب")}</span>
          <strong className="kpi-value">{counts.NoWristband}</strong>
        </button>

        <button
          type="button"
          data-help="medication_safety_ward.select_kind"
          className={`criteria-card safety-kpi-tile ${selectedKind === "VerbalOrderToCountersign" ? "selected" : ""}`}
          onClick={() => {
            setActiveTab("worklist");
            setSelectedKind("VerbalOrderToCountersign");
          }}
        >
          <span className="fine muted">{t("Unsigned verbal orders", "غیر تصدیق شدہ زبانی")}</span>
          <strong className="kpi-value">{counts.VerbalOrderToCountersign}</strong>
        </button>

        <button
          type="button"
          data-help="medication_safety_ward.select_kind"
          className={`criteria-card safety-kpi-tile ${selectedKind === "QueryOpen" ? "selected" : ""}`}
          onClick={() => {
            setActiveTab("worklist");
            setSelectedKind("QueryOpen");
          }}
        >
          <span className="fine muted">{t("Open queries", "فارمیسی سوالات")}</span>
          <strong className="kpi-value">{counts.QueryOpen}</strong>
        </button>
      </div>

      <div className="tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "worklist"}
          className={activeTab === "worklist" ? "active" : undefined}
          data-help="medication_safety_ward.tab_worklist"
          onClick={() => setActiveTab("worklist")}
        >
          {t("Safety worklist", "حفاظتی فہرست")} ({counts.Total})
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "high_alert"}
          className={activeTab === "high_alert" ? "active" : undefined}
          data-help="medication_safety_ward.tab_high_alert"
          onClick={() => setActiveTab("high_alert")}
        >
          {t("High-alert & LASA reference board", "ہائی الرٹ اور ملتی جلتی ادویات بورڈ")}
        </button>
      </div>

      {activeTab === "worklist" && (
        <section className="card">
          <div className="field-action-row safety-filter-row">
            <Field label={t("Filter by ward", "وارڈ کے مطابق فلٹر")}>
              <select
                data-help="medication_safety_ward.select_ward"
                value={selectedWardId || ""}
                onChange={(e) => setSelectedWardId(e.target.value ? Number(e.target.value) : null)}
              >
                <option value="">{t("All wards & emergency", "تمام وارڈز اور ایمرجنسی")}</option>
                {wardsList.map((w) => (
                  <option key={w.ward_id} value={w.ward_id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </Field>

            <Field label={t("Safety category", "حفاظتی کیٹیگری")}>
              <select
                data-help="medication_safety_ward.select_kind"
                value={selectedKind}
                onChange={(e) => setSelectedKind(e.target.value as any)}
              >
                <option value="All">{t("All categories", "تمام کیٹیگریز")}</option>
                {Object.entries(SAFETY_KINDS_META).map(([k, meta]) => (
                  <option key={k} value={k}>
                    {t(meta.labelEn, meta.labelUr)}
                  </option>
                ))}
              </select>
            </Field>

            <Field label={t("Search patient / bed", "مریض یا بستر تلاش کریں")}>
              <input
                type="search"
                data-help="medication_safety_ward.input_search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t("Filter by name, MRN, bed or title…", "نام، ایم آر این، بستر یا عنوان سے فلٹر…")}
              />
            </Field>

            <label className="check">
              <input
                type="checkbox"
                data-help="medication_safety_ward.checkbox_overdue_only"
                checked={overdueOnly}
                onChange={(e) => setOverdueOnly(e.target.checked)}
              />
              <span>{t("Overdue only", "صرف میعاد ختم")}</span>
            </label>
          </div>

          {worklistLoad.loading ? (
            <LoadState
              loading={worklistLoad.loading}
              error={worklistLoad.error}
              retry={worklistLoad.reload}
            />
          ) : worklistLoad.error ? (
            <ErrorBox error={worklistLoad.error} />
          ) : filteredWorklist.length === 0 ? (
            <Empty>
              {t(
                "No pending medication safety items match the selected filters.",
                "منتخب فلٹرز کے مطابق کوئی زیر التواء ادویاتی حفاظتی معاملہ نہیں۔",
              )}
            </Empty>
          ) : (
            <div className="pharmacy-stack">
              {filteredWorklist.map((item, index) => {
                const meta = SAFETY_KINDS_META[item.kind] || {
                  labelEn: item.kind,
                  labelUr: item.kind,
                  icon: "alert" as const,
                  targetScreen: undefined,
                };

                return (
                  <article
                    key={index}
                    className={item.is_overdue ? "pharmacy-worklist-item safety-item-overdue" : "pharmacy-worklist-item"}
                  >
                    <div className="flex-between">
                      <div>
                        <div className="card-actions">
                          <span className="badge badge-info">
                            <UiIcon name={meta.icon} /> {t(meta.labelEn, meta.labelUr)}
                          </span>
                          {item.is_overdue && (
                            <span className="badge badge-critical">
                              <UiIcon name="siren" /> {t("Overdue", "میعاد ختم")}
                            </span>
                          )}
                          <strong>{item.title}</strong>
                        </div>

                        {item.detail && <p className="fine">{item.detail}</p>}

                        <p className="fine muted">
                          {[
                            item.patient_name ? `${t("Patient", "مریض")}: ${item.patient_name}${item.mrn ? ` (${item.mrn})` : ""}` : "",
                            item.ward_name ? `${t("Location", "مقام")}: ${item.ward_name}${item.bed_label ? ` · ${t("Bed", "بستر")} ${item.bed_label}` : ""}` : "",
                            item.due_at ? `${t("Due", "مقررہ وقت")}: ${new Date(item.due_at).toLocaleTimeString()}` : "",
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </div>

                      {meta.targetScreen && onNavigateScreen && (
                        <button
                          type="button"
                          data-help="medication_safety_ward.btn_action_shortcut"
                          onClick={() => onNavigateScreen(meta.targetScreen!)}
                        >
                          {t("Open screen", "اسکرین کھولیں")} <UiIcon name="arrowRight" />
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {activeTab === "high_alert" && (
        <div className="pharmacy-stack">
          <p className="notice">
            <strong>{t("MSDS Standard 56 ii:", "پی ایچ سی معیار 56 ii:")}</strong>{" "}
            {t(
              "High-alert medicines carry heightened risk of patient harm if used in error. Dual independent check is required at dispensing and administration. Look-alike sound-alike (LASA) pairs must be stored apart.",
              "ہائی الرٹ ادویات میں غلطی کی صورت میں مریض کو شدید نقصان کا خطرہ ہوتا ہے۔ دوا دیتے وقت دو افراد کی آزاد تصدیق لازمی ہے۔ ملتی جلتی ادویات کو الگ رکھیں۔",
            )}
          </p>

          {highAlertLoad.loading ? (
            <LoadState
              loading={highAlertLoad.loading}
              error={highAlertLoad.error}
              retry={highAlertLoad.reload}
            />
          ) : highAlertLoad.error ? (
            <ErrorBox error={highAlertLoad.error} />
          ) : !highAlertData ? (
            <Empty>{t("No high-alert formulary data available.", "ہائی الرٹ ادویات کا ڈیٹا دستیاب نہیں۔")}</Empty>
          ) : (
            <>
              <section className="card">
                <h2>{t("1. High-alert medication categories", "1۔ ہائی الرٹ ادویات کے زمرے")}</h2>
                <div className="pharmacy-stack">
                  {highAlertData.categories.map((cat) => {
                    const hazard = HIGH_ALERT_CATEGORY_NOTES[cat.category];
                    return (
                      <article key={cat.category} className="pharmacy-result-card">
                        <div className="flex-between">
                          <div>
                            <h3>
                              <UiIcon name="alert" /> {cat.label}
                            </h3>
                            {hazard && (
                              <p className="fine muted">{t(hazard.en, hazard.ur)}</p>
                            )}
                          </div>
                          <span className="badge badge-critical">
                            {cat.drugs.length} {t("drugs", "ادویات")}
                          </span>
                        </div>

                        <div className="table-wrap pharmacy-table" role="region" aria-label={t("High-alert medicines", "زیادہ خطرے والی ادویات")} tabIndex={0}>
                          <table>
                            <thead>
                              <tr>
                                <th>{t("Code", "کوڈ")}</th>
                                <th>{t("Drug name", "دوا کا نام")}</th>
                                <th>{t("Form", "شکل")}</th>
                                <th>{t("Schedule", "شیڈول")}</th>
                                <th>{t("LASA warning", "ملتی جلتی دوا")}</th>
                              </tr>
                            </thead>
                            <tbody>
                              {cat.drugs.map((drug) => (
                                <tr key={drug.drug_id}>
                                  <td><strong>{drug.code}</strong></td>
                                  <td><strong>{drug.name}</strong></td>
                                  <td className="muted">{tr(drug.form)}</td>
                                  <td><span className="badge">{drug.schedule}</span></td>
                                  <td>
                                    {drug.lasa_with && drug.lasa_with.length > 0 ? (
                                      <span className="badge badge-warning">
                                        <UiIcon name="zap" /> {drug.lasa_with.join(", ")}
                                      </span>
                                    ) : (
                                      <span className="muted">—</span>
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>

              <section className="card">
                <h2>
                  {t(
                    "2. Look-alike sound-alike (LASA) pairs & separation protocols",
                    "2۔ ملتی جلتی ادویات (LASA) اور علیحدگی کا طریقہ کار",
                  )}
                </h2>
                <div className="pharmacy-result-grid">
                  {highAlertData.lasa_pairs.map((pair) => (
                    <article key={pair.pair_id} className="pharmacy-result-card">
                      <div className="flex-between">
                        <span className="badge badge-warning">
                          <UiIcon name="zap" /> {t("LASA pair", "ملتی جلتی جوڑی")}
                        </span>
                        <small className="muted">#{pair.pair_id}</small>
                      </div>
                      <div className="lasa-pair-compare">
                        <strong>{pair.drug_name}</strong>
                        <span aria-hidden="true">⇄</span>
                        <strong>{pair.other_drug_name}</strong>
                      </div>
                      <p className="fine">
                        <strong>{t("Separation protocol:", "علیحدگی کی ہدایت:")}</strong> {pair.note}
                      </p>
                    </article>
                  ))}
                </div>
              </section>

              {highAlertData.restricted.length > 0 && (
                <section className="card">
                  <h2>{t("3. Restricted prescribing medicines", "3۔ مخصوص اجازت نامے کی حامل ادویات")}</h2>
                  <p className="fine muted">
                    {t(
                      "Prescribed only by clinicians holding verified RestrictedPrescribing privilege.",
                      "صرف مخصوص اجازت رکھنے والے ماہر ڈاکٹر ہی تجویز کر سکتے ہیں۔",
                    )}
                  </p>
                  <div className="table-wrap pharmacy-table" role="region" aria-label={t("Restricted medicines", "محدود ادویات")} tabIndex={0}>
                    <table>
                      <thead>
                        <tr>
                          <th>{t("Code", "کوڈ")}</th>
                          <th>{t("Name", "نام")}</th>
                          <th>{t("Form", "شکل")}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {highAlertData.restricted.map((r) => (
                          <tr key={r.drug_id}>
                            <td><strong>{r.code}</strong></td>
                            <td>{r.name}</td>
                            <td className="muted">{tr(r.form)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}
