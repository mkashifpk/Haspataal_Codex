import { UiIcon } from "../UiIcon";
import { useEffect, useState } from "react";
import {
  Empty,
  ErrorBox,
  Field,
  LoadState,
  Modal,
  useLoad,
} from "../components";
import { ClinicalWriteFeedback, useClinicalWrite } from "../clinical-write";
import { bilingual as t, tr } from "../i18n";
import type { ClinicalUser } from "../clinical-context";
import type { EstablishmentOut } from "../generated/facility_profile";
import type {
  MedicationWorklistItemOut,
  OwnMedicineOut,
  OwnMedicineIdentifyIn,
  DrugStockOut,
} from "../generated/own_medicines_pharmacy";
import {
  safetyWorklist,
  listOwn,
  searchDrugs,
} from "../generated/own_medicines_pharmacy";
import {
  pharmacyOwnMedicinesAccess,
  validateIdentifyInput,
  canIdentifyMedicine,
  formatStockBadge,
  getHighAlertTone,
} from "../own-medicines-pharmacy-policy";

export interface OwnMedicinesPharmacyProps {
  user: ClinicalUser;
  connected: boolean;
  stream: string;
  establishment: EstablishmentOut;
  timeZone?: string;
}

export function OwnMedicinesPharmacy({
  user,
  connected,
  stream,
  establishment,
  timeZone,
}: OwnMedicinesPharmacyProps) {
  const screenView =
    establishment.views.screens.find(
      (s) => s.screen_id === "own_medicines_pharmacy",
    )?.view || "full";

  const access = pharmacyOwnMedicinesAccess(
    user.permissions,
    screenView,
  );

  const [tick, setTick] = useState(0);
  const [mineOnly, setMineOnly] = useState(false);
  const [selectedAdmissionId, setSelectedAdmissionId] = useState<number | null>(null);
  const [activePatientLabel, setActivePatientLabel] = useState<string | null>(null);

  // Identification modal states
  const [identifyingMedicine, setIdentifyingMedicine] = useState<OwnMedicineOut | null>(null);
  const [identificationStatus, setIdentificationStatus] = useState<
    "Identified" | "NotIdentifiable" | "Expired" | "Damaged"
  >("Identified");
  const [drugSearchQuery, setDrugSearchQuery] = useState("");
  const [selectedDrug, setSelectedDrug] = useState<DrugStockOut | null>(null);
  const [notes, setNotes] = useState("");
  const [storedAt, setStoredAt] = useState<"Ward" | "Pharmacy">("Pharmacy");
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [isReviewing, setIsReviewing] = useState(false);

  // Clinical write setup
  const write = useClinicalWrite(
    user,
    `own_meds_identify:${selectedAdmissionId || 0}`,
    async () => {
      setIdentifyingMedicine(null);
      setIsReviewing(false);
      setSelectedDrug(null);
      setNotes("");
      setValidationErrors({});
      setTick((n) => n + 1);
    },
  );

  // Worklist loader
  const worklistState = useLoad(
    async () => {
      if (!access.canViewWorklist) return [];
      return safetyWorklist({ mine: mineOnly });
    },
    [access.canViewWorklist, mineOnly, tick],
  );

  // Active admission own medicines loader
  const admissionMedsState = useLoad(
    async () => {
      if (!selectedAdmissionId || !access.canListOwn) return [];
      return listOwn(selectedAdmissionId);
    },
    [selectedAdmissionId, access.canListOwn, tick],
  );

  // Formulary drugs search state
  const [drugSearchResults, setDrugSearchResults] = useState<DrugStockOut[]>([]);
  const [searchingDrugs, setSearchingDrugs] = useState(false);
  const [drugSearchError, setDrugSearchError] = useState<string | null>(null);

  const executeDrugSearch = async (query: string) => {
    if (!query.trim()) {
      setDrugSearchResults([]);
      return;
    }
    setSearchingDrugs(true);
    setDrugSearchError(null);
    try {
      const results = await searchDrugs({ q: query.trim(), limit: 15 });
      setDrugSearchResults(results);
    } catch (err: any) {
      setDrugSearchError(err?.message || "Failed to search formulary drugs");
    } finally {
      setSearchingDrugs(false);
    }
  };

  // Realtime event listener
  useEffect(() => {
    if (!connected) return;
    return window.terminal?.subscribe((event) => {
      if (event.type === "event") {
        const topic = event.event_type || "";
        if (
          topic.startsWith("session.") ||
          topic.startsWith("system.") ||
          topic === "notification.created" ||
          topic === "medication.order.updated"
        ) {
          setTick((n) => n + 1);
        }
      } else if (event.type === "stream" && event.status === "Live" && event.resync) {
        setTick((n) => n + 1);
      }
    });
  }, [connected]);

  const worklistItems = (worklistState.data || []).filter(
    (i) => i.kind === "OwnMedicineToIdentify",
  );

  const ownMedicines = admissionMedsState.data || [];

  const handleSelectWorklistItem = (item: MedicationWorklistItemOut) => {
    if (item.admission_id) {
      setSelectedAdmissionId(item.admission_id);
      setActivePatientLabel(
        `${item.patient_name || "Patient"} (${item.mrn || "No MRN"}) - Ward: ${item.ward_name || "N/A"} Bed: ${item.bed_label || "N/A"}`,
      );
    }
  };

  const openIdentifyModal = (med: OwnMedicineOut) => {
    const check = canIdentifyMedicine(med);
    if (!check.allowed || worklistState.loading || worklistState.error || !worklistItems.some(item => item.own_medicine_id === med.own_medicine_id && item.admission_id === selectedAdmissionId)) {
      return;
    }
    setIdentifyingMedicine(med);
    setStoredAt(med.stored_at || "Pharmacy");
    setIdentificationStatus("Identified");
    setSelectedDrug(null);
    setDrugSearchQuery(med.medicine_name || "");
    setNotes("");
    setValidationErrors({});
    setIsReviewing(false);
    // Auto-search formulary using medicine name if available
    if (med.medicine_name) {
      executeDrugSearch(med.medicine_name);
    } else {
      setDrugSearchResults([]);
    }
  };

  const handleValidateAndReview = () => {
    const drugId = selectedDrug ? selectedDrug.drug_id : null;
    const result = validateIdentifyInput(
      identificationStatus,
      drugId,
      notes,
      storedAt,
    );
    if (!result.valid) {
      setValidationErrors(result.errors);
      return;
    }
    setValidationErrors({});
    setIsReviewing(true);
  };

  const handleConfirmIdentify = () => {
    if (!identifyingMedicine) return;
    const body: OwnMedicineIdentifyIn = {
      identification: identificationStatus,
      drug_id: selectedDrug ? selectedDrug.drug_id : null,
      note: notes.trim() || null,
      stored_at: storedAt,
    };

    write.start(
      {
        method: "POST",
        path: `/own-medicines/${identifyingMedicine.own_medicine_id}/identify`,
        body,
        permission: "patient.own_medicine.identify",
        protection: "idempotent",
        label: t("Identify patient's own medicine", "مریض کی دوا کی شناخت کریں"),
      },
      async () => {},
    );
  };

  if (access.isDenied) {
    return (
      <section className="own-medicines-screen" aria-labelledby="screen-title">
        <h1 id="screen-title">
          {t("Identify patients' own medicines", "مریض کی ادویات کی شناخت")}
        </h1>
        <ErrorBox
          error={t(
            "You do not have permission to view or identify patients' own medicines.",
            "آپ کے پاس مریض کی اپنی ادویات دیکھنے یا شناخت کرنے کا اختیار نہیں ہے۔",
          )}
        />
      </section>
    );
  }

  return (
    <section className="own-medicines-screen" aria-labelledby="screen-title">
      <header className="section-heading">
        <div>
          <span className="eyebrow">{t("PHARMACY COUNTER", "فارمیسی کاؤنٹر")}</span>
          <h1 id="screen-title">
            {t("Identify patients' own medicines", "مریض کی ادویات کی شناخت")}
          </h1>
          <p>
            {t(
              "Identify the medicines patients brought in, before they are kept.",
              "مریض کے لائے ہوئے ادویات کی شناخت کریں اس سے پہلے کہ انہیں محفوظ کیا جائے۔",
            )}
          </p>
        </div>
        <button
          type="button"
          data-help="ownmeds_pharma.refresh_worklist"
          onClick={() => setTick((n) => n + 1)}
          title={t("Refresh medication safety worklist", "حفاظتی فہرست کو تازہ کریں")}
        >
          {t("Refresh worklist", "فہرست تازہ کریں")}
        </button>
      </header>

      <p role="status" className="muted pharmacy-status-line">
        {tr(connected ? stream : "Offline")} ·{" "}
        {access.isRecordsOnly
          ? t("Records only — history is read-only.", "صرف ریکارڈ — تاریخ قابل مطالعہ ہے۔")
          : access.isRetiring
            ? t("Inpatient pharmacy retiring — complete open identifications.", "ان ڈور فارمیسی ریٹائر ہو رہی ہے — کھلا کام مکمل کریں۔")
            : t("Hospital pharmacy · Medication safety", "ہسپتال فارمیسی · ادویاتی تحفظ")}
      </p>

      {access.isRetiring && (
        <p className="notice" role="alert">
          <strong>
            {t(
              "No new own medicines to identify from now on",
              "اب سے مریض کی ادویات کی نئی شناخت نہیں کی جائے گی",
            )}
          </strong>{" "}
          —{" "}
          {t(
            "Inpatient pharmacy service is retiring; finalize open work only.",
            "ان ڈور فارمیسی سروس ریٹائر ہو رہی ہے؛ صرف کھلا ہوا کام مکمل کریں۔",
          )}
        </p>
      )}

      {access.isRecordsOnly && (
        <p className="notice" role="status">
          <strong>
            {t("Records only mode", "صرف ریکارڈز موڈ")}
          </strong>{" "}
          —{" "}
          {t(
            "Inpatient service is retired. History and past identifications are read-only.",
            "ان ڈور سروس ریٹائر ہو چکی ہے۔ پرانی شناختوں کی صرف تاریخ دیکھی جا سکتی ہے۔",
          )}
        </p>
      )}

      <ClinicalWriteFeedback write={write} />

      <div className="own-medicines-layout pharmacy-split">
        {/* Left Column: Safety Worklist for Pharmacist */}
        <div className="worklist-pane card">
          <div className="flex-between pharmacy-pane-head">
            <h2>
              {t("Awaiting identification", "شناخت کی منتظر ادویات")}
            </h2>
            <label className="check pharmacy-inline-check">
              <input
                type="checkbox"
                data-help="ownmeds_pharma.filter_mine"
                checked={mineOnly}
                onChange={(e) => setMineOnly(e.target.checked)}
              />
              {t("Mine only", "صرف میری")}
            </label>
          </div>

          <LoadState
            loading={worklistState.loading}
            error={worklistState.error}
            retry={worklistState.reload}
          />

          {!worklistState.loading && worklistItems.length === 0 && (
            <Empty>
              {t(
                "No patients' own medicines waiting for identification.",
                "شناخت کے لیے کوئی ادویات منتظر نہیں ہیں۔",
              )}
            </Empty>
          )}

          {!worklistState.error && worklistItems.length > 0 && (
            <ul className="worklist-items-list pharmacy-clean-list">
              {worklistItems.map((item, idx) => {
                const isSelected = item.admission_id === selectedAdmissionId;
                return (
                  <li
                    key={`worklist-${item.admission_id}-${idx}`}
                    className={isSelected ? "pharmacy-worklist-item selected" : "pharmacy-worklist-item"}
                  >
                    <div className="flex-between">
                      <div>
                        <strong>{item.patient_name || t("Unknown patient", "نامعلوم مریض")}</strong>{" "}
                        <small className="muted">{item.mrn}</small>
                      </div>
                      {item.is_overdue && (
                        <span className="badge badge-critical">
                          {t("Overdue", "تاخیر شدہ")}
                        </span>
                      )}
                    </div>
                    <p className="fine">
                      {t("Ward", "وارڈ")}: {item.ward_name || "—"} · {t("Bed", "بستر")}: {item.bed_label || "—"}
                    </p>
                    {item.detail && (
                      <p className="fine muted">{item.detail}</p>
                    )}
                    <div className="actions">
                      <button
                        type="button"
                        className={isSelected ? "primary" : undefined}
                        data-help="ownmeds_pharma.select_admission"
                        onClick={() => handleSelectWorklistItem(item)}
                      >
                        {isSelected ? t("Viewing", "دیکھ رہے ہیں") : t("Inspect & identify", "معائنہ اور شناخت کریں")}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Right Column: Admission Own Medicines Inspector & Identification */}
        <div className="admission-pane card">
          <div className="flex-between pharmacy-pane-head">
            <div>
              <h2>
                {t("Admission own medicines", "داخلے کی ذاتی ادویات")}
              </h2>
              {activePatientLabel && (
                <p className="fine muted">{activePatientLabel}</p>
              )}
            </div>
            {selectedAdmissionId && (
              <button
                type="button"
                data-help="ownmeds_pharma.refresh_admission"
                onClick={() => setTick((n) => n + 1)}
                title={t("Refresh own medicines inventory", "فہرست تازہ کریں")}
              >
                {t("Refresh", "تازہ کریں")}
              </button>
            )}
          </div>

          {!selectedAdmissionId && (
            <Empty>
              {t(
                "Select an item from the waiting queue to view and identify brought-in medicine packs.",
                "لائی گئی ادویات دیکھنے اور شناخت کرنے کے لیے منتظر فہرست سے ایک اندراج منتخب کریں۔",
              )}
            </Empty>
          )}

          {selectedAdmissionId && (
            <>
              <LoadState
                loading={admissionMedsState.loading}
                error={admissionMedsState.error}
                retry={admissionMedsState.reload}
              />

              {!admissionMedsState.loading && ownMedicines.length === 0 && (
                <Empty>
                  {t(
                    "No personal medicines have been recorded for this admission.",
                    "اس داخلے کے لیے کوئی ذاتی ادویات درج نہیں کی گئیں۔",
                  )}
                </Empty>
              )}

              {ownMedicines.length > 0 && (
                <div className="table-wrap pharmacy-table" role="region" aria-label={t("Patient's medicine packs", "مریض کی ادویات کے پیکٹ")} tabIndex={0}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>{t("Medicine pack", "دوا کا نام")}</th>
                        <th>{t("Qty / form", "مقدار / شکل")}</th>
                        <th>{t("Expiry / batch", "میعاد / بیچ")}</th>
                        <th>{t("Brought by / kept at", "لانے والا / مقام")}</th>
                        <th>{t("Status / identification", "حیثیت / شناخت")}</th>
                        <th>{t("Action", "عمل")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ownMedicines.map((med) => {
                        const canIdentify = canIdentifyMedicine(med).allowed && access.canIdentify;
                        return (
                          <tr key={`med-${med.own_medicine_id}`}>
                            <td>
                              <strong>{med.medicine_name}</strong>
                              {med.strength && <span className="muted"> ({med.strength})</span>}
                            </td>
                            <td>
                              <div>{med.quantity}</div>
                              {med.form && <small className="muted">{med.form}</small>}
                            </td>
                            <td>
                              <div>
                                {med.expiry_date || t("No date", "کوئی تاریخ نہیں")}{" "}
                                {med.is_expired && (
                                  <span className="badge badge-critical">
                                    {t("Expired", "ختم شدہ")}
                                  </span>
                                )}
                              </div>
                              {med.batch_no && <small className="muted">{t("Batch", "بیچ")}: {med.batch_no}</small>}
                            </td>
                            <td>
                              <div>{med.brought_by}</div>
                              <small className="muted">
                                {med.stored_at === "Pharmacy" ? t("Hospital pharmacy", "ہسپتال فارمیسی") : t("Ward cupboard", "وارڈ الماری")}
                              </small>
                            </td>
                            <td>
                              <div>
                                <span className={med.status === "Received" ? "badge badge-warning" : "badge badge-info"}>
                                  {tr(med.status)}
                                </span>
                              </div>
                              {med.identification && (
                                <div className="fine">
                                  <strong>{tr(med.identification)}</strong>
                                  {med.drug_name && <div>&rarr; {med.drug_name}</div>}
                                  {med.identification_note && <div className="muted">{med.identification_note}</div>}
                                  {med.identified_by_name && <small className="muted">{t("By", "از")}: {med.identified_by_name}</small>}
                                </div>
                              )}
                              {!med.identification && med.status === "Received" && (
                                <small className="muted">
                                  {t("Pending identification", "شناخت زیر التواء")}
                                </small>
                              )}
                            </td>
                            <td>
                              {canIdentify ? (
                                <button
                                  type="button"
                                  className="primary"
                                  data-help="ownmeds_pharma.identify_button"
                                  onClick={() => openIdentifyModal(med)}
                                >
                                  {t("Identify", "شناخت کریں")}
                                </button>
                              ) : (
                                <small className="muted">
                                  {med.identification ? t("Identified", "شناخت شدہ") : t("Read-only", "صرف مطالعہ")}
                                </small>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Identification Modal Dialog */}
      {identifyingMedicine && (
        <Modal
          title={`${t("Identify patient's medicine", "مریض کی دوا کی شناخت")}: ${identifyingMedicine.medicine_name}`}
          onClose={() => {
            if (!write.busy) {
              setIdentifyingMedicine(null);
            }
          }}
        >
          <div className="identify-dialog pharmacy-stack">
            <div className="pharmacy-result-card">
              <div className="pharmacy-summary-grid">
                <div><strong>{t("Pack name", "نام")}:</strong> {identifyingMedicine.medicine_name}</div>
                <div><strong>{t("Quantity", "مقدار")}:</strong> {identifyingMedicine.quantity}</div>
                <div><strong>{t("Strength / form", "طاقت / شکل")}:</strong> {identifyingMedicine.strength || "—"} / {identifyingMedicine.form || "—"}</div>
                <div>
                  <strong>{t("Expiry date", "میعاد")}:</strong> {identifyingMedicine.expiry_date || "—"}{" "}
                  {identifyingMedicine.is_expired && (
                    <span className="badge badge-critical">
                      {t("Expired", "ختم شدہ")}
                    </span>
                  )}
                </div>
                <div><strong>{t("Brought by", "لانے والا")}:</strong> {identifyingMedicine.brought_by}</div>
                <div><strong>{t("Current storage", "موجودہ مقام")}:</strong> {tr(identifyingMedicine.stored_at)}</div>
              </div>
            </div>

            {!isReviewing ? (
              <>
                <Field
                  label={t("Identification status", "شناخت کی حیثیت")}
                  hint={validationErrors.identification}
                >
                  <select
                    data-help="ownmeds_pharma.status_select"
                    value={identificationStatus}
                    onChange={(e) => {
                      const val = e.target.value as any;
                      setIdentificationStatus(val);
                      if (val !== "Identified") {
                        setSelectedDrug(null);
                      }
                    }}
                  >
                    <option value="Identified">
                      {t("Identified (matches hospital formulary)", "شناخت شدہ (ہسپتال فارمولری سے مطابقت رکھتی ہے)")}
                    </option>
                    <option value="NotIdentifiable">
                      {t("Not identifiable (unknown or unlabelled)", "ناقابل شناخت (نامعلوم یا بغیر لیبل)")}
                    </option>
                    <option value="Expired">
                      {t("Expired (passed expiry date)", "ختم شدہ (میعاد ختم ہو چکی ہے)")}
                    </option>
                    <option value="Damaged">
                      {t("Damaged (crushed, contaminated or broken pack)", "خراب / تباہ شدہ (ٹوٹی ہوئی یا آلودہ)")}
                    </option>
                  </select>
                </Field>

                {identificationStatus === "Identified" && (
                  <div className="pharmacy-result-card">
                    <div className="field-action-row">
                      <Field
                        label={t("Formulary drug match", "فارمولری دوا کا انتخاب")}
                        hint={validationErrors.drug_id}
                      >
                        <input
                          type="text"
                          placeholder={t("Search drug name or code…", "دوا کا نام یا کوڈ تلاش کریں…")}
                          data-help="ownmeds_pharma.drug_search_input"
                          value={drugSearchQuery}
                          onChange={(e) => setDrugSearchQuery(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              executeDrugSearch(drugSearchQuery);
                            }
                          }}
                        />
                      </Field>
                      <button
                        type="button"
                        data-help="ownmeds_pharma.drug_search_button"
                        onClick={() => executeDrugSearch(drugSearchQuery)}
                        disabled={searchingDrugs}
                      >
                        {searchingDrugs ? t("Searching…", "تلاش جاری…") : t("Search formulary", "فارمولری تلاش کریں")}
                      </button>
                    </div>

                    {drugSearchError && (
                      <p className="error">{drugSearchError}</p>
                    )}

                    {selectedDrug && (
                      <div className="pharmacy-selected-box">
                        <div className="flex-between">
                          <div>
                            <strong>{selectedDrug.name}</strong> ({selectedDrug.code})
                            {selectedDrug.generic_name && (
                              <div className="fine muted">
                                {t("Generic", "جنیرک")}: {selectedDrug.generic_name}
                              </div>
                            )}
                          </div>
                          {(() => {
                            const badge = formatStockBadge(selectedDrug);
                            const cls = badge.tone === "danger" ? "badge badge-critical" : badge.tone === "warning" ? "badge badge-warning" : "badge badge-info";
                            return <span className={cls}>{badge.label}</span>;
                          })()}
                        </div>

                        {selectedDrug.lasa_with && selectedDrug.lasa_with.length > 0 && (
                          <p className="notice">
                            <UiIcon name="alert" /> <strong>{t("LASA warning", "مشابہ دوا کا انتباہ")}:</strong> {t("Looks or sounds like", "دیکھنے یا سننے میں مشابہ")}: {selectedDrug.lasa_with.join(", ")}
                          </p>
                        )}

                        {selectedDrug.high_alert_category && (
                          <p className="error">
                            <UiIcon name="siren" /> <strong>{t("High-alert medicine", "انتہائی محتاط دوا")} ({selectedDrug.high_alert_category}):</strong> {t("Requires dual-person verification upon dispensing.", "فراہمی کے وقت دو افراد کی تصدیق لازمی ہے۔")}
                          </p>
                        )}
                      </div>
                    )}

                    {drugSearchResults.length > 0 && (
                      <ul className="pharmacy-clean-list pharmacy-scroll-list">
                        {drugSearchResults.map((drug) => {
                          const isPicked = selectedDrug?.drug_id === drug.drug_id;
                          const badge = formatStockBadge(drug);
                          return (
                            <li
                              key={`drug-opt-${drug.drug_id}`}
                              className={isPicked ? "pharmacy-worklist-item selected flex-between" : "pharmacy-worklist-item flex-between"}
                            >
                              <div>
                                <div>
                                  <strong>{drug.name}</strong> <small className="muted">[{drug.code}]</small>
                                </div>
                                <small className="muted">
                                  {[drug.form, drug.strength, badge.label].filter(Boolean).join(" · ")}
                                </small>
                              </div>
                              <button
                                type="button"
                                data-help="ownmeds_pharma.drug_select_button"
                                onClick={() => setSelectedDrug(drug)}
                              >
                                {isPicked ? t("Selected", "منتخب") : t("Select", "منتخب کریں")}
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                )}

                <Field
                  label={t("Where will this pack be kept from now on?", "یہ دوا اب سے کہاں محفوظ کی جائے گی؟")}
                  hint={validationErrors.stored_at}
                >
                  <select
                    data-help="ownmeds_pharma.stored_at_select"
                    value={storedAt}
                    onChange={(e) => setStoredAt(e.target.value as any)}
                  >
                    <option value="Pharmacy">{t("Hospital pharmacy (locked custody)", "ہسپتال فارمیسی (محفوظ تحویل)")}</option>
                    <option value="Ward">{t("Ward cupboard (bedside nursing custody)", "وارڈ الماری (نرسنگ تحویل)")}</option>
                  </select>
                </Field>

                <Field
                  label={t("Pharmacist notes & observations", "فارماسسٹ کے نوٹس اور مشاہدات")}
                  hint={validationErrors.note}
                >
                  <textarea
                    data-help="ownmeds_pharma.notes_input"
                    rows={2}
                    maxLength={500}
                    placeholder={t("Brand verification, physical condition, packaging remarks (max 500 chars)…", "برانڈ، پیکجنگ، یا طبعی حالت کے بارے میں نوٹس…")}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </Field>

                <div className="modal-actions">
                  <button
                    type="button"
                    data-help="ownmeds_pharma.cancel_button"
                    onClick={() => setIdentifyingMedicine(null)}
                  >
                    {t("Cancel", "منسوخ کریں")}
                  </button>
                  <button
                    type="button"
                    className="primary"
                    data-help="ownmeds_pharma.review_button"
                    onClick={handleValidateAndReview}
                  >
                    {t("Review identification", "شناخت کا جائزہ لیں")}
                  </button>
                </div>
              </>
            ) : (
              <div className="review-step pharmacy-stack">
                <div className="notice">
                  <h3>
                    {t("Confirm identification decision", "شناخت کے فیصلے کی تصدیق کریں")}
                  </h3>
                  <p>
                    {t(
                      "Once identified, personal medicines move to Retained status and cannot be re-identified.",
                      "ایک بار شناخت کے بعد، ذاتی ادویات محفوظ حالت میں چلی جاتی ہیں اور دوبارہ شناخت نہیں کی جا سکتیں۔",
                    )}
                  </p>
                </div>

                <div className="pharmacy-result-card">
                  <div><strong>{t("Status", "حیثیت")}:</strong> {tr(identificationStatus)}</div>
                  {selectedDrug && (
                    <div>
                      <strong>{t("Matched formulary drug", "منتخب فارمولری دوا")}:</strong> {selectedDrug.name} ({selectedDrug.code})
                    </div>
                  )}
                  <div>
                    <strong>{t("Kept at", "محفوظ مقام")}:</strong> {tr(storedAt)}
                  </div>
                  {notes && (
                    <div>
                      <strong>{t("Notes", "نوٹس")}:</strong> {notes}
                    </div>
                  )}
                </div>

                <div className="modal-actions">
                  <button
                    type="button"
                    data-help="ownmeds_pharma.cancel_button"
                    onClick={() => setIsReviewing(false)}
                    disabled={write.busy}
                  >
                    {t("Back to edit", "ترمیم پر واپس")}
                  </button>
                  <button
                    type="button"
                    className="primary"
                    data-help="ownmeds_pharma.confirm_button"
                    onClick={handleConfirmIdentify}
                    disabled={write.busy}
                  >
                    {write.busy ? t("Recording…", "محفوظ ہو رہا ہے…") : t("Confirm & identify", "تصدیق اور شناخت مکمل کریں")}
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
