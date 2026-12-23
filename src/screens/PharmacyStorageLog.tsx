import React, { useState, useEffect, useCallback, useMemo, useId } from "react";
import { UiIcon } from "../UiIcon";
import { DirectoryPicker } from "../DirectoryPicker";
import { DialogFrame, Empty, Field } from "../components";
import { bilingual as t, tr } from "../i18n";
import { formatHospitalTime } from "../hospital-time";
import type { EstablishmentOut } from "../generated/facility_profile";
import {
  listStorageChecks,
  storageSummary,
  recordStorageCheck,
  type StorageCheckOut,
  type StorageSummaryOut,
  type StorageCheckIn,
} from "../generated/pharmacy_storage_log";
import { call } from "../bridge";
import {
  getPharmacyStorageLogCapabilityView,
  validateStorageCheckInput,
  resolveStorageLimits,
  STORAGE_LOG_ERROR_MESSAGES,
  STORAGE_KINDS,
  STORAGE_KIND_LABELS,
  DEFAULT_STORAGE_RANGES,
  type PharmacyStorageLogCapabilityView,
  type StorageKind,
} from "../pharmacy-storage-log-policy";

export interface PharmacyStorageLogProps {
  user: {
    user_id: number;
    username: string;
    roles: string[];
    permissions: string[];
  };
  establishment?: EstablishmentOut | null;
  connected?: boolean;
  timeZone?: string;
  onNavigateScreen?: (screenId: string) => void;
}

type TabMode = "log_table" | "surveyor_summary";

export const PharmacyStorageLog: React.FC<PharmacyStorageLogProps> = ({
  user,
  establishment,
  connected = true,
  timeZone = "Asia/Karachi",
}) => {
  const modalTitleId = useId();
  const capabilityView: PharmacyStorageLogCapabilityView = useMemo(
    () => getPharmacyStorageLogCapabilityView(establishment),
    [establishment],
  );

  const canRecord = useMemo(
    () => user.permissions.includes("pharmacy.storage.record"),
    [user.permissions],
  );

  const canView = useMemo(
    () =>
      user.permissions.some((p) =>
        ["pharmacy.stock.view", "medication.safety.view", "pharmacy.storage.record"].includes(p),
      ),
    [user.permissions],
  );

  const [activeTab, setActiveTab] = useState<TabMode>("log_table");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [storageAlert, setStorageAlert] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [dateFrom, setDateFrom] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return d.toISOString().split("T")[0];
  });
  const [dateTo, setDateTo] = useState<string>(() => new Date().toISOString().split("T")[0]);
  const [areaFilter, setAreaFilter] = useState<string>("");
  const [outOfRangeOnly, setOutOfRangeOnly] = useState<boolean>(false);

  const [checks, setChecks] = useState<StorageCheckOut[]>([]);
  const [summaryData, setSummaryData] = useState<StorageSummaryOut | null>(null);

  const [isRecording, setIsRecording] = useState(false);
  const [useCustomLimits, setUseCustomLimits] = useState(false);
  const [recordForm, setRecordForm] = useState<Partial<StorageCheckIn>>({
    storage_area: "",
    storage_kind: "Refrigerator",
    ward_id: null,
    temperature_c: "" as unknown as number,
    humidity_pct: "" as unknown as number,
    min_c: "" as unknown as number,
    max_c: "" as unknown as number,
    action_taken: "",
  });

  const translateApiError = useCallback((err: any): string => {
    if (!err) return t("An unexpected error occurred.", "غیر متوقع خرابی پیش آئی۔");
    const code = err.code || (err.message && err.message.toUpperCase()) || "";
    if (STORAGE_LOG_ERROR_MESSAGES[code]) {
      return t(STORAGE_LOG_ERROR_MESSAGES[code].en, STORAGE_LOG_ERROR_MESSAGES[code].ur);
    }
    return err.message || String(err);
  }, []);

  const fetchChecks = useCallback(async () => {
    if (!canView) return;
    setLoading(true);
    setErrorMessage(null);
    try {
      const data = await listStorageChecks({
        date_from: dateFrom || null,
        date_to: dateTo || null,
        storage_area: areaFilter.trim() || null,
        out_of_range_only: outOfRangeOnly || undefined,
      });
      setChecks(data);
    } catch (err: any) {
      setErrorMessage(translateApiError(err));
    } finally {
      setLoading(false);
    }
  }, [canView, dateFrom, dateTo, areaFilter, outOfRangeOnly, translateApiError]);

  const fetchSummary = useCallback(async () => {
    if (!canView) return;
    try {
      const data = await storageSummary({
        date_from: dateFrom || null,
        date_to: dateTo || null,
      });
      setSummaryData(data);
    } catch {
      // Summary errors remain non-blocking alongside the main checks fetch.
    }
  }, [canView, dateFrom, dateTo]);

  useEffect(() => {
    void fetchChecks();
    void fetchSummary();
  }, [fetchChecks, fetchSummary]);

  useEffect(() => {
    if (!canView || capabilityView === "hidden") return;
    return window.terminal?.subscribe((event) => {
      if (event.type === "event" && event.event_type === "pharmacy.storage.out_of_range") {
        const { storage_area, temperature_c } = event.payload ?? {};
        setStorageAlert(
          typeof storage_area === "string" && typeof temperature_c === "string"
            ? t(
                `Out-of-range temperature: ${temperature_c}°C · ${storage_area}. Check the storage log.`,
                `درجہ حرارت حد سے باہر: ${temperature_c}°C · ${storage_area}۔ ذخیرہ لاگ دیکھیں۔`,
              )
            : t(
                "An out-of-range temperature was recorded. Check the storage log.",
                "حد سے باہر درجہ حرارت درج ہوا ہے۔ ذخیرہ لاگ دیکھیں۔",
              ),
        );
      } else if (!(event.type === "stream" && event.status === "Live" && event.resync)) {
        return;
      }
      void fetchChecks();
      void fetchSummary();
    });
  }, [canView, capabilityView, fetchChecks, fetchSummary]);

  const activeLimits = useMemo(
    () =>
      resolveStorageLimits(
        (recordForm.storage_kind as StorageKind) || "Refrigerator",
        useCustomLimits ? (recordForm.min_c as any) : null,
        useCustomLimits ? (recordForm.max_c as any) : null,
        summaryData?.ranges || DEFAULT_STORAGE_RANGES,
      ),
    [recordForm.storage_kind, useCustomLimits, recordForm.min_c, recordForm.max_c, summaryData?.ranges],
  );

  const liveTempNum = Number(recordForm.temperature_c);
  const isLiveOutOfRange =
    (recordForm.temperature_c as any) !== "" &&
    recordForm.temperature_c !== undefined &&
    !isNaN(liveTempNum) &&
    (liveTempNum < activeLimits.min_c || liveTempNum > activeLimits.max_c);

  const knownAreas = useMemo(() => {
    const set = new Set<string>();
    checks.forEach((c) => {
      if (c.storage_area) set.add(c.storage_area);
    });
    summaryData?.areas?.forEach((a) => {
      if (a.storage_area) set.add(a.storage_area);
    });
    return Array.from(set).sort();
  }, [checks, summaryData]);

  const handleRecordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canRecord) return;

    const payload: StorageCheckIn = {
      storage_area: (recordForm.storage_area || "").trim(),
      storage_kind: recordForm.storage_kind as StorageKind,
      ward_id: recordForm.ward_id ? Number(recordForm.ward_id) : null,
      temperature_c: Number(recordForm.temperature_c),
      humidity_pct:
        recordForm.humidity_pct !== undefined &&
        recordForm.humidity_pct !== null &&
        (recordForm.humidity_pct as any) !== ""
          ? Number(recordForm.humidity_pct)
          : null,
      min_c: useCustomLimits && (recordForm.min_c as any) !== "" ? Number(recordForm.min_c) : null,
      max_c: useCustomLimits && (recordForm.max_c as any) !== "" ? Number(recordForm.max_c) : null,
      action_taken: recordForm.action_taken?.trim() || null,
    };

    const validation = validateStorageCheckInput(payload, summaryData?.ranges || DEFAULT_STORAGE_RANGES);
    if (!validation.valid) {
      const firstError = Object.values(validation.errors)[0];
      setErrorMessage(firstError);
      return;
    }

    setLoading(true);
    setErrorMessage(null);
    try {
      const result = await recordStorageCheck(payload);
      setSuccessMessage(
        t(
          `Reading saved: ${result.storage_area} at ${result.temperature_c}°C (${
            result.within_range ? "within range" : "out of range — action logged"
          }).`,
          `اندراج محفوظ ہو گیا: ${result.storage_area} پر ${result.temperature_c}°C (${
            result.within_range ? "حد کے اندر" : "حد سے باہر — اقدام درج"
          })۔`,
        ),
      );
      setIsRecording(false);
      setRecordForm({
        storage_area: "",
        storage_kind: "Refrigerator",
        ward_id: null,
        temperature_c: "" as unknown as number,
        humidity_pct: "" as unknown as number,
        min_c: "" as unknown as number,
        max_c: "" as unknown as number,
        action_taken: "",
      });
      setUseCustomLimits(false);
      await fetchChecks();
      await fetchSummary();
    } catch (err: any) {
      setErrorMessage(translateApiError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPdf = async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const params = new URLSearchParams();
      if (dateFrom) params.set("date_from", dateFrom);
      if (dateTo) params.set("date_to", dateTo);
      const qs = params.toString();
      const res = await call<{ saved?: boolean }>("clinical-pdf", {
        path: `/pharmacy/storage-checks/register/pdf${qs ? `?${qs}` : ""}`,
      });
      if (res?.saved) {
        setSuccessMessage(
          t(
            "Surveyor storage register PDF saved (MSDS MOM 58).",
            "سرویئر اسٹوریج رجسٹر پی ڈی ایف محفوظ ہو گیا (MSDS MOM 58)۔",
          ),
        );
      }
    } catch (err: any) {
      setErrorMessage(translateApiError(err));
    } finally {
      setLoading(false);
    }
  };

  if (capabilityView === "hidden" || !canView) {
    return (
      <Empty>
        {t(
          "Medicine storage log is unavailable for your current permissions or facility profile.",
          "ادویات کے ذخیرے کا رجسٹر آپ کی موجودہ اجازت یا سہولت پروفائل میں دستیاب نہیں۔",
        )}
      </Empty>
    );
  }

  const isRecordsOnly = capabilityView === "records";
  const isOpenWorkOnly = capabilityView === "open_work";
  const formatTime = (iso: string) => (timeZone ? formatHospitalTime(iso, timeZone) : iso);

  return (
    <section data-screen="pharmacy_storage_log">
      <div className="section-heading">
        <div>
          <span className="eyebrow">{t("PHARMACY & STORAGE", "فارمیسی اور ذخیرہ")}</span>
          <h1>{t("Medicine storage log", "ادویات کے ذخیرے کا رجسٹر")}</h1>
          <p>
            {t(
              "Twice-daily room, refrigerator, freezer and cold-chain temperature register for MSDS MOM 58.",
              "کولڈ چین، ریفریجریٹر و اسٹورز کا روزانہ دو بار درجہ حرارت اور سرویئر رجسٹر (MSDS MOM 58)۔",
            )}
          </p>
        </div>

        <div className="card-actions">
          {canRecord && !isRecordsOnly && !isOpenWorkOnly && (
            <button
              type="button"
              className="primary"
              onClick={() => setIsRecording(true)}
              data-help="pharmacy_storage_log.open_record_modal_btn"
            >
              <UiIcon name="add" /> {t("Record check", "درجہ حرارت کا اندراج")}
            </button>
          )}

          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={loading}
            data-help="pharmacy_storage_log.download_register_pdf_btn"
          >
            <UiIcon name="printer" /> {t("Print register PDF", "رجسٹر پی ڈی ایف پرنٹ")}
          </button>

          <button
            type="button"
            onClick={() => {
              void fetchChecks();
              void fetchSummary();
            }}
            disabled={loading}
            data-help="pharmacy_storage_log.refresh_btn"
          >
            {loading ? t("Refreshing…", "تازہ ہو رہا ہے…") : t("Refresh", "تازہ کریں")}
          </button>
        </div>
      </div>

      <p role="status" className="muted pharmacy-status-line">
        {tr(connected ? "Live" : "Offline")} ·{" "}
        {isRecordsOnly
          ? t("Records only — historical temperature register.", "صرف ریکارڈ — سابقہ درجہ حرارت رجسٹر۔")
          : isOpenWorkOnly
            ? t("Dispensing retiring — no new storage checks from now on.", "فراہمی خدمت ریٹائر — اب نیا اندراج نہیں۔")
            : t("Expected routine: 2 readings per storage area daily.", "معمول: ہر ذخیرہ گاہ میں روزانہ 2 اندراجات۔")}
      </p>

      {isOpenWorkOnly && (
        <p className="notice" role="status">
          {t(
            "Dispensing service is retiring: no new storage checks from now on. Existing records remain available for audit.",
            "اب سے درجہ حرارت کا نیا اندراج نہیں ہوگا؛ صرف سابقہ ریکارڈز اور آڈٹ دستیاب ہیں۔",
          )}
        </p>
      )}

      {isRecordsOnly && (
        <p className="notice" role="status">
          {t(
            "Records-only mode: historical storage temperature register and surveyor compliance logs.",
            "صرف ریکارڈ موڈ: سابقہ درجہ حرارت رجسٹر اور سرویئر تعمیلی ریکارڈ۔",
          )}
        </p>
      )}

      {storageAlert && (
        <div role="alert" className="error flex-between">
          <span>{storageAlert}</span>
          <button
            type="button"
            data-help="pharmacy_storage_log.dismiss_alert_button"
            onClick={() => setStorageAlert(null)}
          >
            {t("Dismiss alert", "انتباہ بند کریں")}
          </button>
        </div>
      )}

      {errorMessage && (
        <div role="alert" className="error flex-between">
          <span>{errorMessage}</span>
          <button
            aria-label={t("Close", "بند کریں")}
            type="button"
            onClick={() => setErrorMessage(null)}
            data-help="pharmacy_storage_log.dismiss_error_btn"
          >
            <UiIcon name="close" />
          </button>
        </div>
      )}

      {successMessage && (
        <div role="status" className="notice flex-between">
          <span>{successMessage}</span>
          <button
            aria-label={t("Close", "بند کریں")}
            type="button"
            onClick={() => setSuccessMessage(null)}
            data-help="pharmacy_storage_log.dismiss_success_btn"
          >
            <UiIcon name="close" />
          </button>
        </div>
      )}

      <div className="tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "log_table"}
          className={activeTab === "log_table" ? "active" : undefined}
          onClick={() => setActiveTab("log_table")}
          data-help="pharmacy_storage_log.tab_log_table_btn"
        >
          {t("Storage checks log", "ذخیرہ جانچ ریکارڈ")} ({checks.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "surveyor_summary"}
          className={activeTab === "surveyor_summary" ? "active" : undefined}
          onClick={() => setActiveTab("surveyor_summary")}
          data-help="pharmacy_storage_log.tab_surveyor_summary_btn"
        >
          {t("Surveyor compliance summary", "سرویئر تعمیلی خلاصہ")}
        </button>
      </div>

      <section className="card">
        <div className="field-action-row storage-filter-row">
          <Field label={t("From date", "تاریخ آغاز")}>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              data-help="pharmacy_storage_log.filter_date_from_input"
            />
          </Field>

          <Field label={t("To date", "تاریخ اختتام")}>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              data-help="pharmacy_storage_log.filter_date_to_input"
            />
          </Field>

          <Field label={t("Storage area", "ذخیرہ گاہ")}>
            <input
              type="search"
              placeholder={t("Filter by area name…", "نام سے چھانٹیں…")}
              value={areaFilter}
              onChange={(e) => setAreaFilter(e.target.value)}
              data-help="pharmacy_storage_log.filter_area_input"
            />
          </Field>

          <label className="check">
            <input
              type="checkbox"
              checked={outOfRangeOnly}
              onChange={(e) => setOutOfRangeOnly(e.target.checked)}
              data-help="pharmacy_storage_log.filter_out_of_range_checkbox"
            />
            <span>{t("Out of range only", "صرف حد سے باہر")}</span>
          </label>
        </div>

        {activeTab === "log_table" && (
          <>
            {checks.length === 0 ? (
              <Empty>
                {t(
                  "No storage temperature readings found for the selected period. Use Record check above to log the morning or evening reading.",
                  "منتخب مدت میں درجہ حرارت کا کوئی اندراج نہیں ملا۔ صبح یا شام کا اندراج کرنے کے لیے اوپر بٹن استعمال کریں۔",
                )}
              </Empty>
            ) : (
              <div className="table-wrap pharmacy-table" role="region" aria-label={t("Storage temperature checks", "ذخیرہ درجہ حرارت ریکارڈ")} tabIndex={0}>
                <table>
                  <thead>
                    <tr>
                      <th>{t("Recorded at", "وقت")}</th>
                      <th>{t("Storage area", "ذخیرہ گاہ")}</th>
                      <th>{t("Kind", "قسم")}</th>
                      <th>{t("Ward / location", "وارڈ / مقام")}</th>
                      <th>{t("Temp (°C)", "درجہ حرارت")}</th>
                      <th>{t("Permitted limits", "مجاز حد")}</th>
                      <th>{t("Humidity", "نمی")}</th>
                      <th>{t("Status", "حالت")}</th>
                      <th>{t("Action taken", "کی گئی کارروائی")}</th>
                      <th>{t("Recorded by", "درج کنندہ")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {checks.map((c) => {
                      const isAlert = !c.within_range;
                      return (
                        <tr key={c.check_id} className={isAlert ? "storage-row-alert" : undefined}>
                          <td><bdi>{formatTime(c.recorded_at)}</bdi></td>
                          <td><strong>{c.storage_area}</strong></td>
                          <td><span className="badge">{t(STORAGE_KIND_LABELS[c.storage_kind as StorageKind]?.en || c.storage_kind, STORAGE_KIND_LABELS[c.storage_kind as StorageKind]?.ur || c.storage_kind)}</span></td>
                          <td>{c.ward_name || t("Main pharmacy", "مرکزی فارمیسی")}</td>
                          <td><strong><bdi>{c.temperature_c.toFixed(1)}°C</bdi></strong></td>
                          <td className="muted"><bdi>{c.min_c.toFixed(1)}°C – {c.max_c.toFixed(1)}°C</bdi></td>
                          <td><bdi>{c.humidity_pct !== null ? `${c.humidity_pct.toFixed(0)}%` : "—"}</bdi></td>
                          <td>
                            <span className={c.within_range ? "badge badge-info" : "badge badge-critical"}>
                              {c.within_range ? t("Within range", "حد کے اندر") : t("Out of range", "حد سے باہر")}
                            </span>
                          </td>
                          <td>{c.action_taken || "—"}</td>
                          <td className="muted">{c.recorded_by_name}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        {activeTab === "surveyor_summary" && (
          <div className="pharmacy-stack">
            {summaryData && (
              <>
                <div className="kpi-grid">
                  <div className="criteria-card">
                    <div className="fine muted">{t("Audit period", "آڈٹ مدت")}</div>
                    <p className="kpi-value"><bdi>{summaryData.days}</bdi> {t("days", "دن")}</p>
                    <small className="muted"><bdi>{summaryData.date_from} – {summaryData.date_to}</bdi></small>
                  </div>
                  <div className="criteria-card">
                    <div className="fine muted">{t("Total checks", "کل اندراجات")}</div>
                    <p className="kpi-value">{summaryData.checks}</p>
                    <small className="muted">{t("Routine", "معمول")}: {summaryData.checks_per_day}/day</small>
                  </div>
                  <div className="criteria-card">
                    <div className="fine muted">{t("Out of range", "حد سے باہر")}</div>
                    <p className="kpi-value">{summaryData.out_of_range}</p>
                    <small className="muted">
                      {summaryData.out_of_range > 0
                        ? t("Remedial action logged", "اصلاحی اقدام درج")
                        : t("No deviations", "کوئی انحراف نہیں")}
                    </small>
                  </div>
                    <div className="criteria-card">
                      <div className="fine muted">{t("Standard limits", "معیاری حدود")}</div>
                      <small className="muted">
                        {t("Room", "کمرہ")}: <bdi>{summaryData.ranges.room_min} to {summaryData.ranges.room_max}°C</bdi> ·{" "}
                        {t("Fridge", "فریج")}: <bdi>{summaryData.ranges.fridge_min} to {summaryData.ranges.fridge_max}°C</bdi> ·{" "}
                        {t("Freezer", "فریزر")}: <bdi>{summaryData.ranges.freezer_min} to {summaryData.ranges.freezer_max}°C</bdi>
                      </small>
                    </div>
                </div>

                {!summaryData.areas?.length ? (
                  <Empty>
                    {t(
                      "No storage areas have readings in this period.",
                      "اس مدت میں کسی ذخیرہ گاہ کا اندراج موجود نہیں۔",
                    )}
                  </Empty>
                ) : (
                  <div className="pharmacy-result-grid">
                    {summaryData.areas.map((a, i) => {
                      const complianceGap = a.days_complete < summaryData.days;
                      return (
                        <article key={i} className="pharmacy-result-card">
                          <div className="flex-between">
                            <div>
                              <h3>{a.storage_area}</h3>
                              <small className="muted">
                                {a.storage_kind} · {a.ward_name || t("Main pharmacy", "مرکزی فارمیسی")}
                              </small>
                            </div>
                            <span className={a.out_of_range > 0 ? "badge badge-critical" : "badge badge-info"}>
                              {a.out_of_range > 0
                                ? `${a.out_of_range} ${t("out of range", "حد سے باہر")}`
                                : t("In range", "حد کے اندر")}
                            </span>
                          </div>
                          <p className="fine">
                            {t("Lowest", "کم ترین")}: <strong><bdi>{a.min_seen.toFixed(1)}°C</bdi></strong> ·{" "}
                            {t("Highest", "زیادہ ترین")}: <strong><bdi>{a.max_seen.toFixed(1)}°C</bdi></strong>
                          </p>
                          <p className="fine">
                            {t("Days with both readings", "مکمل معمول والے دن")}:{" "}
                            <strong>{a.days_complete} / {summaryData.days}</strong>
                          </p>
                          {complianceGap ? (
                            <p className="notice">
                              <UiIcon name="alert" />{" "}
                              {t(
                                `Survey gap: ${summaryData.days - a.days_complete} day(s) missed full twice-daily check.`,
                                `سروے خلا: ${summaryData.days - a.days_complete} دن مکمل دو بار جانچ سے رہ گئے۔`,
                              )}
                            </p>
                          ) : (
                            <p className="fine muted">
                              <UiIcon name="check" /> {t("Full twice-daily routine complete", "مکمل دو بار روزانہ جانچ")}
                            </p>
                          )}
                          <small className="muted">
                            {t("Last check", "آخری جانچ")}: <bdi>{formatTime(a.last_at)}</bdi>
                          </small>
                        </article>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </section>

      {isRecording && (
        <DialogFrame
          titleId={modalTitleId}
          onClose={() => setIsRecording(false)}
          closable={!loading}
        >
          <div className="dialog-head">
            <div>
              <h2 id={modalTitleId}>
                {t("Record storage temperature reading", "ذخیرہ درجہ حرارت کا اندراج")}
              </h2>
              <p className="fine muted">
                {t(
                  "Twice-daily temperature and optional humidity reading (MSDS MOM 58).",
                  "روزانہ دو بار درجہ حرارت اور اختیاری نمی کا اندراج (MSDS MOM 58)۔",
                )}
              </p>
            </div>
            <button
              aria-label={t("Close", "بند کریں")}
              type="button"
              onClick={() => setIsRecording(false)}
              disabled={loading}
              data-help="pharmacy_storage_log.close_record_modal_btn"
            >
              <UiIcon name="close" />
            </button>
          </div>

          <form onSubmit={handleRecordSubmit} className="pharmacy-stack">
            <Field
              label={t("Storage area name", "ذخیرہ گاہ کا نام")}
              hint={t(
                "Keep one exact spelling per storage place for consistent surveyor registers.",
                "سرویئر رجسٹر کی یکسانیت کے لیے ہر جگہ کا ایک ہی املا رکھیں۔",
              )}
            >
              <input
                type="text"
                placeholder={t("e.g. Pharmacy Main Refrigerator 1", "مثلاً مرکزی ریفریجریٹر 1")}
                list="known_areas_list"
                value={recordForm.storage_area || ""}
                onChange={(e) => setRecordForm((prev) => ({ ...prev, storage_area: e.target.value }))}
                data-help="pharmacy_storage_log.storage_area_input"
              />
            </Field>
            <datalist id="known_areas_list">
              {knownAreas.map((area, i) => (
                <option key={i} value={area} />
              ))}
            </datalist>

            <div className="form-grid">
              <Field label={t("Storage kind", "ذخیرہ کی قسم")}>
                <select
                  value={recordForm.storage_kind || "Refrigerator"}
                  onChange={(e) =>
                    setRecordForm((prev) => ({ ...prev, storage_kind: e.target.value as StorageKind }))
                  }
                  data-help="pharmacy_storage_log.storage_kind_select"
                >
                  {STORAGE_KINDS.map((k) => (
                    <option key={k} value={k}>
                      {t(STORAGE_KIND_LABELS[k].en, STORAGE_KIND_LABELS[k].ur)}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label={t("Ward (leave empty for main pharmacy)", "وارڈ (مرکزی فارمیسی کے لیے خالی چھوڑیں)")}>
                <DirectoryPicker
                  value={recordForm.ward_id || ""}
                  onChange={(e) =>
                    setRecordForm((prev) => ({
                      ...prev,
                      ward_id: e.target.value ? Number(e.target.value) : null,
                    }))
                  }
                  data-help="pharmacy_storage_log.ward_id_input"
                  path="/beds/matrix?include_beds=false"
                  idField="ward_id"
                  list="wards"
                />
              </Field>
            </div>

            <div className="form-grid">
              <Field
                label={t("Temperature (°C)", "درجہ حرارت (°C)")}
                hint={`${t("Permitted range", "مجاز حد")}: ${activeLimits.min_c}°C – ${activeLimits.max_c}°C`}
              >
                <input
                  type="number"
                  step="0.1"
                  placeholder="4.5"
                  value={recordForm.temperature_c ?? ""}
                  onChange={(e) =>
                    setRecordForm((prev) => ({ ...prev, temperature_c: e.target.value as unknown as number }))
                  }
                  data-help="pharmacy_storage_log.temperature_input"
                />
              </Field>

              <Field label={t("Humidity (% optional)", "نمی (% اختیاری)")}>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="1"
                  placeholder="55"
                  value={recordForm.humidity_pct ?? ""}
                  onChange={(e) =>
                    setRecordForm((prev) => ({ ...prev, humidity_pct: e.target.value as unknown as number }))
                  }
                  data-help="pharmacy_storage_log.humidity_input"
                />
              </Field>
            </div>

            <label className="check">
              <input
                type="checkbox"
                checked={useCustomLimits}
                onChange={(e) => setUseCustomLimits(e.target.checked)}
                data-help="pharmacy_storage_log.custom_limits_checkbox"
              />
              <span>
                {t(
                  "This unit has custom temperature limits (e.g. vaccine cold-chain box)",
                  "اس یونٹ کی اپنی مخصوص حدود ہیں (مثلاً ویکسین کولڈ چین باکس)",
                )}
              </span>
            </label>

            {useCustomLimits && (
              <div className="form-grid">
                <Field label={t("Custom minimum (°C)", "کم از کم حد (°C)")}>
                  <input
                    type="number"
                    step="0.1"
                    placeholder="2.0"
                    value={recordForm.min_c ?? ""}
                    onChange={(e) =>
                      setRecordForm((prev) => ({ ...prev, min_c: e.target.value as unknown as number }))
                    }
                    data-help="pharmacy_storage_log.custom_min_input"
                  />
                </Field>
                <Field label={t("Custom maximum (°C)", "زیادہ سے زیادہ حد (°C)")}>
                  <input
                    type="number"
                    step="0.1"
                    placeholder="8.0"
                    value={recordForm.max_c ?? ""}
                    onChange={(e) =>
                      setRecordForm((prev) => ({ ...prev, max_c: e.target.value as unknown as number }))
                    }
                    data-help="pharmacy_storage_log.custom_max_input"
                  />
                </Field>
              </div>
            )}

            {isLiveOutOfRange && (
              <div className="error" role="alert">
                <strong>
                  <UiIcon name="alert" />{" "}
                  {t("Out-of-range reading:", "حد سے باہر اندراج:")}{" "}
                  <bdi>{liveTempNum}°C</bdi> ({activeLimits.min_c}°C – {activeLimits.max_c}°C)
                </strong>
                <p>
                  {t(
                    "Record the immediate remedial action taken before saving.",
                    "محفوظ کرنے سے پہلے فوری اصلاحی کارروائی درج کرنا لازم ہے۔",
                  )}
                </p>
                <Field label={t("Remedial action taken", "کی گئی اصلاحی کارروائی")}>
                  <textarea
                    rows={2}
                    placeholder={t(
                      "e.g. Thermostat adjusted, stock moved to backup refrigerator…",
                      "مثلاً تھرموسٹیٹ درست کیا گیا، ادویات متبادل ریفریجریٹر میں منتقل…",
                    )}
                    value={recordForm.action_taken || ""}
                    onChange={(e) => setRecordForm((prev) => ({ ...prev, action_taken: e.target.value }))}
                    data-help="pharmacy_storage_log.action_taken_input"
                  />
                </Field>
              </div>
            )}

            <div className="modal-actions">
              <button
                type="button"
                onClick={() => setIsRecording(false)}
                disabled={loading}
                data-help="pharmacy_storage_log.cancel_record_btn"
              >
                {t("Cancel", "منسوخ کریں")}
              </button>
              <button
                type="submit"
                className="primary"
                disabled={loading}
                data-help="pharmacy_storage_log.submit_record_btn"
              >
                {loading ? t("Saving…", "محفوظ ہو رہا ہے…") : t("Save reading", "اندراج محفوظ کریں")}
              </button>
            </div>
          </form>
        </DialogFrame>
      )}
    </section>
  );
};

export default PharmacyStorageLog;
