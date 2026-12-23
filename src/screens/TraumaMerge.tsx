import { UiIcon } from "../UiIcon";
import { useId, useState } from "react";
import { useLoad } from "../components";
import { getPatient } from "../generated/patient_search";
import { PatientAllergyBanner } from "../clinical-safety";
import {
  Empty,
  ErrorBox,
  Field,
} from "../components";
import { bilingual as t } from "../i18n";
import type { ClinicalUser } from "../clinical-context";
import type { EstablishmentOut } from "../generated/facility_profile";
import type {
  PatientSearchHitOut,
  MergeIn,
  PatientDetailOut,
} from "../generated/trauma_merge";
import {
  searchPatients,
  merge,
} from "../generated/trauma_merge";
import {
  evaluateTraumaMergeView,
  canSearchPatients,
  canMergePatient,
  canApproveMerge,
  compareProfilesSideBySide,
  validateMergeRequest,
  explainTraumaMergeError,
} from "../trauma-merge-policy";
import { ClinicalWriteFeedback, useClinicalWrite } from "../clinical-write";

export interface TraumaMergeProps {
  user: ClinicalUser;
  establishment: EstablishmentOut;
  connected?: boolean;
  stream?: string | null;
  timeZone?: string;
  initialSourcePatient?: PatientSearchHitOut;
  initialTargetPatient?: PatientSearchHitOut;
  onNavigateScreen?: (screen: string) => void;
  onBack?: () => void;
}

export function TraumaMerge({
  user,
  establishment,
  connected = true,
  stream,
  timeZone = "Asia/Karachi",
  initialSourcePatient,
  initialTargetPatient,
  onNavigateScreen,
  onBack,
}: TraumaMergeProps) {
  // View evaluation & permissions
  const viewEval = evaluateTraumaMergeView(establishment);
  const canSearch = canSearchPatients(user);
  const canMerge = canMergePatient(user) && !viewEval.isReadOnly;

  // Search states for Source profile (to be absorbed)
  const [sourceQuery, setSourceQuery] = useState("");
  const [sourceSearching, setSourceSearching] = useState(false);
  const [sourceResults, setSourceResults] = useState<PatientSearchHitOut[]>([]);
  const [sourceSearchError, setSourceSearchError] = useState<string | null>(null);
  const [selectedSource, setSelectedSource] = useState<PatientSearchHitOut | null>(
    initialSourcePatient || null
  );

  // Search states for Target profile (surviving master)
  const [targetQuery, setTargetQuery] = useState("");
  const [targetSearching, setTargetSearching] = useState(false);
  const [targetResults, setTargetResults] = useState<PatientSearchHitOut[]>([]);
  const [targetSearchError, setTargetSearchError] = useState<string | null>(null);
  const [selectedTarget, setSelectedTarget] = useState<PatientSearchHitOut | null>(
    initialTargetPatient || null
  );

  // Merge form inputs
  const [mergeReason, setMergeReason] = useState("");
  const [cosignerUsername, setCosignerUsername] = useState("");
  const [cosignerPassword, setCosignerPassword] = useState("");
  const [confirmed, setConfirmed] = useState(false);

  // Post-merge result
  const mergeHeadingId = useId();
  const [mergedResult, setMergedResult] = useState<PatientDetailOut | null>(null);
  const sourceDetail = useLoad(
    () => (selectedSource ? getPatient(selectedSource.patient_id) : Promise.resolve(null)),
    [selectedSource?.patient_id]
  );
  const targetDetail = useLoad(
    () => (selectedTarget ? getPatient(selectedTarget.patient_id) : Promise.resolve(null)),
    [selectedTarget?.patient_id]
  );

  // Write controller
  const write = useClinicalWrite(user, "trauma_merge", (result: any) => {
    const detail = result?.data || result;
    setMergedResult(detail);
  });

  // Source profile search handler
  async function handleSearchSource() {
    if (!sourceQuery.trim() || sourceQuery.trim().length < 2) return;
    setSourceSearching(true);
    setSourceSearchError(null);
    try {
      const res = await searchPatients({ q: sourceQuery.trim(), limit: 10 });
      setSourceResults(res || []);
      if ((res || []).length === 0) {
        setSourceSearchError(t("No matching patient profiles found.", "کوئی مماثل مریض کا پروفائل نہیں ملا۔"));
      }
    } catch (err: any) {
      setSourceSearchError(err?.message || t("Error searching patient records.", "مریض کے ریکارڈ تلاش کرنے میں خرابی۔"));
    } finally {
      setSourceSearching(false);
    }
  }

  // Target profile search handler
  async function handleSearchTarget() {
    if (!targetQuery.trim() || targetQuery.trim().length < 2) return;
    setTargetSearching(true);
    setTargetSearchError(null);
    try {
      const res = await searchPatients({ q: targetQuery.trim(), limit: 10 });
      setTargetResults(res || []);
      if ((res || []).length === 0) {
        setTargetSearchError(t("No matching patient profiles found.", "کوئی مماثل مریض کا پروفائل نہیں ملا۔"));
      }
    } catch (err: any) {
      setTargetSearchError(err?.message || t("Error searching patient records.", "مریض کے ریکارڈ تلاش کرنے میں خرابی۔"));
    } finally {
      setTargetSearching(false);
    }
  }

  // Swap source and target
  function handleSwapProfiles() {
    const temp = selectedSource;
    setSelectedSource(selectedTarget);
    setSelectedTarget(temp);
  }

  // Reset form
  function handleReset() {
    setSelectedSource(null);
    setSelectedTarget(null);
    setSourceQuery("");
    setTargetQuery("");
    setSourceResults([]);
    setTargetResults([]);
    setMergeReason("");
    setCosignerUsername("");
    setCosignerPassword("");
    setConfirmed(false);
    setMergedResult(null);
    write.clearError();
  }

  // Validation
  const requiresCosigner = selectedSource?.registration_type === "Regular";
  const validationErrors = validateMergeRequest(
    selectedSource,
    selectedTarget,
    {
      target_patient_id: selectedTarget?.patient_id || 0,
      reason: mergeReason,
      cosigner_username: cosignerUsername,
      cosigner_password: cosignerPassword,
    }
  );
  const isValid = Object.keys(validationErrors).length === 0;
  const validationError: string | null = (Object.values(validationErrors)[0] as string) || null;

  // Profile discrepancies side by side
  const discrepancies =
    selectedSource && selectedTarget
      ? compareProfilesSideBySide(selectedSource, selectedTarget)
      : [];

  const hasIdentityConflicts = discrepancies.some(
    (d) => d.isConflict && (d.field === "Gender" || d.field === "CNIC")
  );

  // Submit Merge
  function handleSubmitMerge() {
    if (!selectedSource || !selectedTarget || !canMerge) return;
    if (!isValid) return;

    const sourceId = selectedSource.patient_id;
    const targetId = selectedTarget.patient_id;

    const mergePayload: MergeIn = {
      target_patient_id: targetId,
      reason: mergeReason.trim(),
      cosigner_username: cosignerUsername.trim() || null,
    };

    // Sensitive credentials passed via transientBody so they are zeroed out after submission
    const transientBody: Record<string, unknown> = {};
    if (cosignerPassword) {
      transientBody.cosigner_password = cosignerPassword;
    }

    write.start(
      {
        method: "POST",
        path: `/patients/${sourceId}/merge`,
        body: mergePayload,
        permission: "patient.merge",
        protection: "reconcile",
        reconcilePath: `/patients/${sourceId}`,
        label: t(
          `Merge profile #${sourceId} into master #${targetId}`,
          `پروفائل #${sourceId} کو ماسٹر #${targetId} میں ضم کریں`
        ),
      },
      undefined,
      transientBody
    );
  }

  return (
    <div className="trauma-merge">
      {/* Header */}
      <header className="section-heading">
        <div>
          <h1
            style={{
              fontSize: 24,
              fontWeight: 700,
              color: "var(--ink)",
              margin: 0,
            }}
          >
            {t("Trauma Profile Merge", "ٹراما پروفائل انضمام")}
          </h1>
          <p
            style={{
              fontSize: 13,
              color: "var(--muted)",
              margin: "4px 0 0 0",
            }}
          >
            {t(
              "Consolidate temporary trauma registrations (Unknown Male/Female) or duplicate entries into a permanent master record.",
              "عارضی ٹراما رجسٹریشن (نامعلوم مریض) یا ڈپلیکیٹ اندراجات کو مستقل ماسٹر ریکارڈ میں ضم کریں۔"
            )}
          </p>
        </div>
        <div className="reception-action-row">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              data-help="trauma_merge.back_button"
              style={{
                padding: "8px 14px",
                borderRadius: 6,
                border: "1px solid var(--line-strong)",
                background: "var(--canvas)",
                cursor: "pointer",
                fontWeight: 500,
              }}
            >
              {t("Back", "واپس")}
            </button>
          )}
          <button
            type="button"
            onClick={handleReset}
            data-help="trauma_merge.reset_button"
            style={{
              padding: "8px 14px",
              borderRadius: 6,
              border: "1px solid var(--line-strong)",
              background: "var(--paper)",
              cursor: "pointer",
              fontWeight: 500,
            }}
          >
            {t("Reset / Clear", "ری سیٹ / نیا تلاش")}
          </button>
        </div>
      </header>

      {/* Banner Notice / Restrictive View State */}
      {viewEval.bannerNotice && (
        <div
          style={{
            padding: "12px 16px",
            borderRadius: 6,
            background: "var(--info-surface)",
            border: "1px solid var(--info-ink)",
            color: "var(--info-ink)",
            fontSize: 14,
            fontWeight: 500,
          }}
        >
          {viewEval.bannerNotice}
        </div>
      )}

      {/* Audit Trail Mandate Notice (rule:1734acddbd) */}
      <div
        style={{
          padding: "10px 14px",
          borderRadius: 6,
          background: "var(--soft)",
          border: "1px solid var(--line)",
          fontSize: 13,
          color: "var(--ink)",
          lineHeight: 1.5,
        }}
      >
        <span style={{ fontWeight: 600 }}>{t("Audit Guarantee (MSDS AAC 15-20): ", "آڈٹ کی ضمانت: ")}</span>
        {t(
          "The source trauma record is permanently preserved for legal and clinical audit trail. All visits, admissions, prescriptions, lab results, and invoices are automatically re-associated under the master surviving record.",
          "ماخذ ٹراما ریکارڈ کو قانونی اور طبی آڈٹ کے لیے مستقل محفوظ رکھا جاتا ہے۔ تمام ملاقاتیں، داخلے، نسخے، لیب نتائج اور بل خودکار طور پر ماسٹر ریکارڈ سے منسلک ہو جائیں گے۔"
        )}
      </div>

      {/* Success Notification */}
      {mergedResult && (
        <div
          style={{
            padding: 16,
            borderRadius: 8,
            background: "var(--success-surface)",
            border: "2px solid var(--success-ink)",
            color: "var(--success-ink)",
          }}
        >
          <div className="trauma-merge-row">
            <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>
              {t("Profile Merge Completed Successfully", "پروفائل کامیابی سے ضم ہو گیا")}
            </h3>
            <span style={{ fontSize: 13, fontWeight: 600 }}>
              {t("Master MRN: ", "ماسٹر ایم آر این: ")}
              {mergedResult.mrn}
            </span>
          </div>
          <p style={{ margin: "8px 0 0 0", fontSize: 14 }}>
            {t(
              `Temporary profile has been absorbed into master record for ${mergedResult.full_name}. All clinical history is now consolidated under patient ID #${mergedResult.patient_id}.`,
              `عارضی پروفائل ${mergedResult.full_name} کے ماسٹر ریکارڈ میں ضم ہو چکا ہے۔ تمام طبی تاریخ اب مریض ID #${mergedResult.patient_id} کے تحت یکجا ہے۔`
            )}
          </p>
          <div className="reception-action-row" style={{ marginTop: 12 }}>
            <button
              type="button"
              onClick={handleReset}
              data-help="trauma_merge.merge_another"
              style={{
                padding: "8px 16px",
                borderRadius: 6,
                background: "var(--accent)",
                color: "var(--accent-text)",
                border: "none",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              {t("Merge Another Profile", "ایک اور پروفائل ضم کریں")}
            </button>
            {onNavigateScreen && (
              <button
                type="button"
                onClick={() => onNavigateScreen("er_board")}
                data-help="trauma_merge.go_to_er_board"
                style={{
                  padding: "8px 16px",
                  borderRadius: 6,
                  background: "var(--paper)",
                  color: "var(--success-ink)",
                  border: "1px solid var(--accent)",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                {t("Return to ER Tracking Board", "ایمرجنسی ٹریکنگ بورڈ پر واپس جائیں")}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Profile Lookup & Selection Dual Panel */}
      <div className="trauma-merge-columns">
        {/* Source Profile Panel (Being Absorbed) */}
        <div
          style={{
            border: "2px solid var(--line-strong)",
            borderRadius: 8,
            padding: 16,
            background: "var(--paper)",
            display: "flex",
            flexDirection: "column",
            gap: 12,
          }}
        >
          <div className="trauma-merge-row">
            <div>
              <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: "var(--danger-ink)" }}>
                {t("1. Source Profile (Absorbed)", "1. ماخذ پروفائل (منسلک ہونے والا)")}
              </h2>
              <span style={{ fontSize: 12, color: "var(--muted)" }}>
                {t("The temporary trauma profile or duplicate being merged away", "عارضی ٹراما پروفائل یا ڈپلیکیٹ جو ختم کیا جائے گا")}
              </span>
            </div>
            {selectedSource && (
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: "3px 8px",
                  borderRadius: 4,
                  background:
                    selectedSource.registration_type === "TraumaTemp"
                      ? "var(--error)"
                      : "var(--soft)",
                  color:
                    selectedSource.registration_type === "TraumaTemp"
                      ? "var(--danger-ink)"
                      : "var(--ink)",
                  border: "1px solid var(--line-strong)",
                }}
              >
                {selectedSource.registration_type}
              </span>
            )}
          </div>

          {!selectedSource ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div className="reception-control-row">
                <input
                  type="text"
                  aria-label={t("Find source profile", "ماخذ پروفائل تلاش کریں")}
                  placeholder={t("Search by MRN, Name, Phone, Unknown Male/Female...", "ایم آر این، نام، فون، نامعلوم سے تلاش کریں...")}
                  value={sourceQuery}
                  onChange={(e) => setSourceQuery(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSearchSource()}
                  disabled={!canSearch || sourceSearching}
                  data-help="trauma_merge.source_search_query"
                />
                <button
                  type="button"
                  onClick={handleSearchSource}
                  disabled={!canSearch || sourceSearching || sourceQuery.trim().length < 2}
                  data-help="trauma_merge.source_search_button"
                  style={{
                    padding: "8px 16px",
                    borderRadius: 6,
                    background: "var(--accent)",
                    color: "var(--accent-text)",
                    border: "none",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  {sourceSearching ? t("Searching...", "تلاش جاری...") : t("Search", "تلاش")}
                </button>
              </div>

              {sourceSearchError && (
                <div style={{ fontSize: 12, color: "var(--danger-ink)" }}>
                  {sourceSearchError}
                </div>
              )}

              {/* Search Results List */}
              {sourceResults.length > 0 && (
                <div
                  style={{
                    maxHeight: 220,
                    overflowY: "auto",
                    border: "1px solid var(--line)",
                    borderRadius: 6,
                  }}
                >
                  {sourceResults.map((patient) => (
                    <button
                      type="button"
                      key={patient.patient_id}
                      onClick={() => {
                        setSelectedSource(patient);
                        setSourceResults([]);
                      }}
                      data-help="trauma_merge.source_patient_select"
                      style={{
                        width: "100%",
                        padding: "10px 12px",
                        borderBottom: "1px solid var(--soft)",
                        borderLeft: "none",
                        borderRight: "none",
                        borderTop: "none",
                        cursor: "pointer",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        background: "var(--paper)",
                        textAlign: "start",
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = "var(--canvas)")}
                      onMouseLeave={(e) => (e.currentTarget.style.background = "var(--paper)")}
                    >
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 14, color: "var(--ink)" }}>
                          {patient.full_name || patient.temp_identifier || t("Unnamed Trauma Patient", "بے نام ٹراما مریض")}
                        </div>
                        <div style={{ fontSize: 12, color: "var(--muted)" }}>
                          MRN: {patient.mrn} • {patient.gender || "unknown"} • {patient.age_years ? `${patient.age_years}y` : patient.dob || "—"}
                          {patient.mobile ? ` • Phone: ${patient.mobile}` : ""}
                        </div>
                      </div>
                      <span
                        style={{
                          fontSize: 11,
                          padding: "2px 6px",
                          borderRadius: 4,
                          background: patient.registration_type === "TraumaTemp" ? "var(--error)" : "var(--soft)",
                          color: patient.registration_type === "TraumaTemp" ? "var(--danger-ink)" : "var(--muted)",
                          fontWeight: 600,
                        }}
                      >
                        {patient.registration_type}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            /* Selected Source Patient Card */
            <div
              style={{
                padding: 12,
                borderRadius: 6,
                background: "var(--error)",
                border: "1px solid var(--danger-ink)",
                display: "flex",
                flexDirection: "column",
                gap: 6,
              }}
            >
              <div className="trauma-merge-row">
                <span style={{ fontSize: 15, fontWeight: 700, color: "var(--danger-ink)" }}>
                  {selectedSource.full_name || selectedSource.temp_identifier || "—"}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedSource(null)}
                  data-help="trauma_merge.change_source"
                  style={{
                    background: "none",
                    border: "none",
                    color: "var(--danger-ink)",
                    fontSize: 12,
                    cursor: "pointer",
                    textDecoration: "underline",
                  }}
                >
                  {t("Change", "تبدیل کریں")}
                </button>
              </div>
              <div style={{ fontSize: 13, color: "var(--muted)" }}>
                <div><strong>MRN:</strong> {selectedSource.mrn} (ID: #{selectedSource.patient_id})</div>
                <div><strong>{t("Father/Husband:", "والد / شوہر:")}</strong> {selectedSource.father_or_husband_name || "—"}</div>
                <div><strong>{t("Gender / Age:", "جنس / عمر:")}</strong> {selectedSource.gender} • {selectedSource.age_years ? `${selectedSource.age_years} yrs` : "—"}</div>
                <div><strong>CNIC:</strong> {selectedSource.cnic || "—"}</div>
                <div><strong>{t("Mobile:", "موبائل:")}</strong> {selectedSource.mobile || "—"}</div>
                {selectedSource.outstanding?.has_outstanding_ar && (
                  <div style={{ color: "var(--danger-ink)", fontWeight: 600 }}>
                    {selectedSource.outstanding.banner_text || `Outstanding: Rs. ${selectedSource.outstanding.outstanding_ar_balance}`}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Target Profile Panel (Master Record that Survives) */}
        <div
          style={{
            border: "2px solid var(--line-strong)",
            borderRadius: 8,
            padding: 16,
            background: "var(--paper)",
            display: "flex",
            flexDirection: "column",
            gap: 12,
          }}
        >
          <div className="trauma-merge-row">
            <div>
              <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: "var(--success-ink)" }}>
                {t("2. Target Master Profile (Surviving)", "2. ہدف ماسٹر پروفائل (باقی رہنے والا)")}
              </h2>
              <span style={{ fontSize: 12, color: "var(--muted)" }}>
                {t("The permanent verified record that remains active", "مستقل تصدیق شدہ ریکارڈ جو فعال رہے گا")}
              </span>
            </div>
            {selectedTarget && (
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: "3px 8px",
                  borderRadius: 4,
                  background: "var(--success-surface)",
                  color: "var(--success-ink)",
                  border: "1px solid var(--success-ink)",
                }}
              >
                {selectedTarget.registration_type}
              </span>
            )}
          </div>

          {!selectedTarget ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div className="reception-control-row">
                <input
                  type="text"
                  aria-label={t("Find surviving profile", "باقی رہنے والا پروفائل تلاش کریں")}
                  placeholder={t("Search permanent record by MRN, CNIC, Phone, Name...", "مستقل ریکارڈ ایم آر این، شناختی کارڈ، فون، نام سے تلاش کریں...")}
                  value={targetQuery}
                  onChange={(e) => setTargetQuery(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSearchTarget()}
                  disabled={!canSearch || targetSearching}
                  data-help="trauma_merge.target_search_query"
                />
                <button
                  type="button"
                  onClick={handleSearchTarget}
                  disabled={!canSearch || targetSearching || targetQuery.trim().length < 2}
                  data-help="trauma_merge.target_search_button"
                  style={{
                    padding: "8px 16px",
                    borderRadius: 6,
                    background: "var(--accent)",
                    color: "var(--accent-text)",
                    border: "none",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  {targetSearching ? t("Searching...", "تلاش جاری...") : t("Search", "تلاش")}
                </button>
              </div>

              {targetSearchError && (
                <div style={{ fontSize: 12, color: "var(--danger-ink)" }}>
                  {targetSearchError}
                </div>
              )}

              {/* Target Results List */}
              {targetResults.length > 0 && (
                <div
                  style={{
                    maxHeight: 220,
                    overflowY: "auto",
                    border: "1px solid var(--line)",
                    borderRadius: 6,
                  }}
                >
                  {targetResults.map((patient) => (
                    <button
                      type="button"
                      key={patient.patient_id}
                      onClick={() => {
                        setSelectedTarget(patient);
                        setTargetResults([]);
                      }}
                      data-help="trauma_merge.target_patient_select"
                      style={{
                        width: "100%",
                        padding: "10px 12px",
                        borderBottom: "1px solid var(--soft)",
                        borderLeft: "none",
                        borderRight: "none",
                        borderTop: "none",
                        cursor: "pointer",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        background: "var(--paper)",
                        textAlign: "start",
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = "var(--canvas)")}
                      onMouseLeave={(e) => (e.currentTarget.style.background = "var(--paper)")}
                    >
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 14, color: "var(--ink)" }}>
                          {patient.full_name}
                        </div>
                        <div style={{ fontSize: 12, color: "var(--muted)" }}>
                          MRN: {patient.mrn} • {patient.gender || "unknown"} • CNIC: {patient.cnic || "—"}
                          {patient.mobile ? ` • Phone: ${patient.mobile}` : ""}
                        </div>
                      </div>
                      <span
                        style={{
                          fontSize: 11,
                          padding: "2px 6px",
                          borderRadius: 4,
                          background: "var(--success-surface)",
                          color: "var(--success-ink)",
                          fontWeight: 600,
                        }}
                      >
                        {patient.registration_type}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            /* Selected Target Patient Card */
            <div
              style={{
                padding: 12,
                borderRadius: 6,
                background: "var(--success-surface)",
                border: "1px solid var(--success-ink)",
                display: "flex",
                flexDirection: "column",
                gap: 6,
              }}
            >
              <div className="trauma-merge-row">
                <span style={{ fontSize: 15, fontWeight: 700, color: "var(--success-ink)" }}>
                  {selectedTarget.full_name}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedTarget(null)}
                  data-help="trauma_merge.change_target"
                  style={{
                    background: "none",
                    border: "none",
                    color: "var(--success-ink)",
                    fontSize: 12,
                    cursor: "pointer",
                    textDecoration: "underline",
                  }}
                >
                  {t("Change", "تبدیل کریں")}
                </button>
              </div>
              <div style={{ fontSize: 13, color: "var(--muted)" }}>
                <div><strong>MRN:</strong> {selectedTarget.mrn} (ID: #{selectedTarget.patient_id})</div>
                <div><strong>{t("Father/Husband:", "والد / شوہر:")}</strong> {selectedTarget.father_or_husband_name || "—"}</div>
                <div><strong>{t("Gender / Age:", "جنس / عمر:")}</strong> {selectedTarget.gender} • {selectedTarget.age_years ? `${selectedTarget.age_years} yrs` : "—"}</div>
                <div><strong>CNIC:</strong> {selectedTarget.cnic || "—"}</div>
                <div><strong>{t("Mobile:", "موبائل:")}</strong> {selectedTarget.mobile || "—"}</div>
                {selectedTarget.photo_document_id && (
                  <div style={{ color: "var(--success-ink)", fontWeight: 600, fontSize: 12 }}>
                    <UiIcon name="check" /> {t("Patient Photo On File", "مریض کی تصویر موجود ہے")}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Swap Profiles Control */}
      {selectedSource && selectedTarget && (
        <div style={{ display: "flex", justifyContent: "center" }}>
          <button
            type="button"
            onClick={handleSwapProfiles}
            data-help="trauma_merge.swap_profiles"
            style={{
              padding: "6px 14px",
              borderRadius: 6,
              border: "1px solid var(--line-strong)",
              background: "var(--canvas)",
              cursor: "pointer",
              fontSize: 13,
              fontWeight: 600,
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            ⇄ {t("Swap Source & Target Direction", "ماخذ اور ہدف کی سمت تبدیل کریں")}
          </button>
        </div>
      )}

      {/* Side-by-Side Comparison & Discrepancies Table (rule:ba9b5a51e2) */}
      {selectedSource && selectedTarget && (
        <div
          style={{
            border: "1px solid var(--line)",
            borderRadius: 8,
            overflow: "hidden",
            background: "var(--paper)",
          }}
        >
          <div
            style={{
              padding: "12px 16px",
              background: "var(--canvas)",
              borderBottom: "1px solid var(--line)",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "var(--ink)" }}>
              {t("Side-by-Side Verification (Mandatory Before Merge)", "پہلو بہ پہلو موازنہ (انضمام سے پہلے لازمی)")}
            </h3>
            <span style={{ fontSize: 12, color: "var(--muted)" }}>
              {t("Full demographic reconciliation", "مکمل آبادیاتی تطابق")}
            </span>
          </div>

          <div className="table-wrap" role="region" aria-label={t("Compare patient profiles", "مریض کے پروفائلز کا موازنہ")} tabIndex={0}>
          <table
            style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: 13,
                textAlign: "start",
            }}
            >
              <thead>
                <tr style={{ background: "var(--soft)", borderBottom: "1px solid var(--line-strong)" }}>
                  <th style={{ padding: "10px 14px", fontWeight: 600, color: "var(--muted)", width: "20%" }}>
                    {t("Demographic Attribute", "آبادیاتی خصوصیت")}
                  </th>
                  <th style={{ padding: "10px 14px", fontWeight: 600, color: "var(--danger-ink)", width: "32%" }}>
                    {t("Source Profile (Being Absorbed)", "ماخذ پروفائل (ختم ہونے والا)")}
                  </th>
                  <th style={{ padding: "10px 14px", fontWeight: 600, color: "var(--success-ink)", width: "32%" }}>
                    {t("Surviving Master Profile", "باقی رہنے والا ماسٹر پروفائل")}
                  </th>
                  <th style={{ padding: "10px 14px", fontWeight: 600, color: "var(--muted)", width: "16%" }}>
                    {t("Status", "حیثیت")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {discrepancies.map((d, idx) => (
                  <tr
                    key={d.field}
                    style={{
                      borderBottom: "1px solid var(--soft)",
                      background: d.isConflict ? "var(--error)" : idx % 2 === 0 ? "var(--paper)" : "var(--canvas)",
                    }}
                  >
                    <td style={{ padding: "10px 14px", fontWeight: 600, color: "var(--ink)" }}>
                      {d.field}
                    </td>
                    <td style={{ padding: "10px 14px", color: "var(--ink)" }}>
                      {d.sourceValue || "—"}
                    </td>
                    <td style={{ padding: "10px 14px", color: "var(--ink)" }}>
                      {d.targetValue || "—"}
                    </td>
                    <td style={{ padding: "10px 14px" }}>
                      {d.isConflict ? (
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 700,
                            padding: "2px 6px",
                            borderRadius: 4,
                            background: "var(--error)",
                            color: "var(--danger-ink)",
                          }}
                        >
                          {t("Conflict", "اختلاف")}
                        </span>
                      ) : (
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 600,
                            padding: "2px 6px",
                            borderRadius: 4,
                            background: "var(--success-surface)",
                            color: "var(--success-ink)",
                          }}
                        >
                          {t("OK / Verified", "درست")}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Hard identity conflict block */}
          {hasIdentityConflicts && (
            <div
              role="alert"
              style={{
                padding: "12px 16px",
                background: "var(--error)",
                borderTop: "1px solid var(--danger-ink)",
                color: "var(--danger-ink)",
                fontSize: 13,
                lineHeight: 1.5,
              }}
            >
              <strong>{t("CRITICAL IDENTITY CONFLICT: ", "شدید شناختی اختلاف: ")}</strong>
              {t(
                "A gender or CNIC contradiction indicates these profiles belong to two distinct human beings. Hospital safety policy strictly prohibits overrides. If one record has a data entry error, update it first via Patient Demographics before attempting consolidation.",
                "جنس یا شناختی کارڈ کا تضاد ظاہر کرتا ہے کہ یہ دو مختلف افراد ہیں۔ ہسپتال پالیسی اوور رائیڈ کی سختی سے ممانعت کرتی ہے۔ اگر اندراج میں غلطی ہے تو پہلے اسے درست کریں۔"
              )}
            </div>
          )}
        </div>
      )}

      {/* Clinical Safety Check before merge */}
      {selectedSource && selectedTarget && (
        <div className="panel stack" style={{ borderColor: "var(--line-strong)" }}>
          <h3>{t("Clinical Safety Check (Allergies & Flags)", "طبی حفاظتی جانچ (الرجی اور انتباہات)")}</h3>
          <div className="split">
            <div className="stack">
              <strong>{t("Source Profile", "ماخذ پروفائل")}: {selectedSource.full_name} ({selectedSource.mrn})</strong>
              <PatientAllergyBanner allergies={sourceDetail.data?.allergies} compact />
              {sourceDetail.data?.is_deceased && (
                <div className="error" role="alert">{t("Source profile is marked DECEASED.", "ماخذ پروفائل کو متوفی نشان زد کیا گیا ہے۔")}</div>
              )}
            </div>
            <div className="stack">
              <strong>{t("Surviving Master Profile", "باقی رہنے والا ماسٹر پروفائل")}: {selectedTarget.full_name} ({selectedTarget.mrn})</strong>
              <PatientAllergyBanner allergies={targetDetail.data?.allergies} compact />
              {targetDetail.data?.is_deceased && (
                <div className="error" role="alert">{t("Target master profile is marked DECEASED.", "ماسٹر پروفائل کو متوفی نشان زد کیا گیا ہے۔")}</div>
              )}
            </div>
          </div>
          {(sourceDetail.data?.allergies || targetDetail.data?.allergies) && (
            <p className="fine muted">
              {t(
                "Allergy records from both profiles should be reviewed carefully; confirm Surviving Master allergies in Patient Search after merge.",
                "دونوں پروفائلز کی الرجی کی تفصیلات کا بغور جائزہ لیں؛ انضمام کے بعد مریض کی تلاش میں ماسٹر الرجی کی تصدیق کریں۔"
              )}
            </p>
          )}
        </div>
      )}

      {/* Dual Control Co-Signer Section */}
      {selectedSource && selectedTarget && (
        <div
          style={{
            border: "1px solid var(--line)",
            borderRadius: 8,
            padding: 16,
            background: "var(--paper)",
            display: "flex",
            flexDirection: "column",
            gap: 12,
          }}
        >
          <div className="trauma-merge-row">
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "var(--ink)" }}>
              {t("3. Authorization & Co-Signature (rule:a0a7f261f7)", "3. اجازت اور شریک دستخط")}
            </h3>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                padding: "3px 8px",
                borderRadius: 4,
                background: requiresCosigner ? "var(--warning)" : "var(--soft)",
                color: requiresCosigner ? "var(--warning-ink)" : "var(--muted)",
              }}
            >
              {requiresCosigner
                ? t("Dual Control Required (Regular Profile)", "دوہری تصدیق لازمی ہے (مستقل پروفائل)")
                : t("Standard Supervisor Sign-off Optional", "معیاری ٹراما دستخط اختیاری")}
            </span>
          </div>

          {requiresCosigner && (
            <div
              style={{
                fontSize: 13,
                color: "var(--warning-ink)",
                background: "var(--warning)",
                padding: "8px 12px",
                borderRadius: 6,
                border: "1px solid var(--warning-ink)",
              }}
            >
              {t(
                "Merging a permanent (Regular) profile requires an authorized second person holding 'patient.merge.approve'. Please provide co-signer credentials below.",
                "مستقل پروفائل کو ضم کرنے کے لیے دوسرے مجاز افسر کے تصدیقی دستخط درکار ہیں۔"
              )}
            </div>
          )}

          <div className="trauma-merge-columns">
            <div>
              <label
                htmlFor={`${mergeHeadingId}-cosigner-user`}
                style={{
                  display: "block",
                  fontSize: 13,
                  fontWeight: 600,
                  color: "var(--ink)",
                  marginBottom: 6,
                }}
              >
                {t("Co-signer Username", "شریک تصدیق کنندہ کا یوزر نیم")}
                {requiresCosigner && <span style={{ color: "var(--danger-ink)" }}> *</span>}
              </label>
              <input
                id={`${mergeHeadingId}-cosigner-user`}
                type="text"
                placeholder={t("e.g. reception_supervisor", "مثلاً reception_supervisor")}
                value={cosignerUsername}
                onChange={(e) => setCosignerUsername(e.target.value)}
                data-help="trauma_merge.cosigner_username"
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: 6,
                  border: "1px solid var(--line-strong)",
                  boxSizing: "border-box",
                }}
              />
            </div>
            <div>
              <label
                htmlFor={`${mergeHeadingId}-cosigner-pass`}
                style={{
                  display: "block",
                  fontSize: 13,
                  fontWeight: 600,
                  color: "var(--ink)",
                  marginBottom: 6,
                }}
              >
                {t("Co-signer Password", "شریک تصدیق کنندہ کا پاس ورڈ")}
                {requiresCosigner && <span style={{ color: "var(--danger-ink)" }}> *</span>}
              </label>
              <input
                id={`${mergeHeadingId}-cosigner-pass`}
                type="password"
                placeholder="••••••••"
                value={cosignerPassword}
                onChange={(e) => setCosignerPassword(e.target.value)}
                data-help="trauma_merge.cosigner_password"
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: 6,
                  border: "1px solid var(--line-strong)",
                  boxSizing: "border-box",
                }}
              />
              <span style={{ fontSize: 11, color: "var(--muted)" }}>
                {t("Sensitive credential; never stored or logged.", "حساس معلومات؛ کبھی محفوظ نہیں کی جاتیں۔")}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Merge Reason & Final Confirmation */}
      {selectedSource && selectedTarget && (
        <div
          style={{
            border: "1px solid var(--line)",
            borderRadius: 8,
            padding: 16,
            background: "var(--paper)",
            display: "flex",
            flexDirection: "column",
            gap: 14,
          }}
        >
          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "var(--ink)" }}>
            {t("4. Clinical Reason & Confirmation", "4. طبی وجہ اور حتمی تصدیق")}
          </h3>

          <div>
            <label
              htmlFor={`${mergeHeadingId}-reason`}
              style={{
                display: "block",
                fontSize: 13,
                fontWeight: 600,
                color: "var(--ink)",
                marginBottom: 6,
              }}
            >
              {t("Merge Justification / Audit Reason", "انضمام کا جواز / آڈٹ وجہ")}{" "}
              <span style={{ color: "var(--danger-ink)" }}>*</span>
            </label>
            <textarea
              id={`${mergeHeadingId}-reason`}
              rows={3}
              maxLength={500}
              placeholder={t(
                "e.g. Patient identified via family with CNIC; temporary ER trauma registration consolidated into verified master file.",
                "مثلاً مریض کے اہل خانہ نے شناختی کارڈ سے شناخت کی؛ عارضی ٹراما پروفائل تصدیق شدہ ماسٹر فائل میں ضم کی جا رہی ہے۔"
              )}
              value={mergeReason}
              onChange={(e) => setMergeReason(e.target.value)}
              data-help="trauma_merge.reason_input"
              style={{
                width: "100%",
                padding: "8px 12px",
                borderRadius: 6,
                border: "1px solid var(--line-strong)",
                boxSizing: "border-box",
              }}
            />
            <span style={{ fontSize: 11, color: "var(--muted)" }}>
              {t("Min 5 characters, max 500 characters. Recorded in indelible audit trail.", "کم از کم 5 حروف، زیادہ سے زیادہ 500 حروف۔ مستقل آڈٹ میں محفوظ ہوگا۔")}
            </span>
          </div>

          {/* Explicit Confirmation Checkbox */}
          <div
            style={{
              padding: 12,
              borderRadius: 6,
              background: "var(--canvas)",
              border: "1px solid var(--line-strong)",
            }}
          >
            <label
              className="check"
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: 10,
                fontSize: 13,
                color: "var(--ink)",
                cursor: "pointer",
                fontWeight: 500,
              }}
            >
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
                data-help="trauma_merge.confirm_checkbox"
                style={{ marginTop: 3 }}
              />
              <span>
                {t(
                  "I confirm that I have reviewed both profiles side-by-side. I verify that the clinical history of source record (MRN: ",
                  "میں تصدیق کرتا ہوں کہ میں نے دونوں پروفائلز کا پہلو بہ پہلو جائزہ لیا ہے۔ ماخذ ریکارڈ (ایم آر این: "
                )}
                <strong>{selectedSource.mrn}</strong>
                {t(
                  ") should be permanently unified under surviving master profile (MRN: ",
                  ") کی تمام طبی تاریخ باقی رہنے والے ماسٹر پروفائل (ایم آر این: "
                )}
                <strong>{selectedTarget.mrn}</strong>
                {t(
                  "). This consolidation is irrevocable.",
                  ") کے تحت یکجا کی جائے۔ یہ عمل ناقابل تنسیخ ہے۔"
                )}
              </span>
            </label>
          </div>

          {/* Validation Error Message */}
          {!isValid && validationError && (
            <div style={{ fontSize: 13, color: "var(--danger-ink)", fontWeight: 600 }}>
              <UiIcon name="alert" /> {validationError}
            </div>
          )}

          {/* Write error custom explanation */}
          {Boolean(write.error) && (
            <div
              style={{
                color: "var(--danger-ink)",
                fontSize: 13,
                padding: "8px 12px",
                background: "var(--error)",
                borderRadius: 6,
                border: "1px solid var(--danger-ink)",
                lineHeight: 1.5,
              }}
            >
              {explainTraumaMergeError(write.error)}
            </div>
          )}

          {/* Write error / feedback */}
          <ClinicalWriteFeedback write={write} />

          {/* Submit Action Button */}
          <div className="actions">
            <button
              type="button"
              onClick={handleReset}
              disabled={write.blocked}
              data-help="trauma_merge.cancel_merge"
              style={{
                padding: "10px 18px",
                borderRadius: 6,
                border: "1px solid var(--line-strong)",
                background: "var(--paper)",
                cursor: "pointer",
                fontWeight: 600,
              }}
            >
              {t("Cancel", "منسوخ")}
            </button>
            <button
              type="button"
              className="btn-danger"
              onClick={handleSubmitMerge}
              disabled={
                !canMerge ||
                !isValid ||
                !confirmed ||
                write.blocked ||
                hasIdentityConflicts
              }
              data-help="trauma_merge.submit_merge"
              style={{
                padding: "10px 24px",
                borderRadius: 6,
                border: "none",
                fontWeight: 700,
                fontSize: 14,
                cursor:
                  !canMerge || !isValid || !confirmed || write.blocked || hasIdentityConflicts
                    ? "not-allowed"
                    : "pointer",
              }}
            >
              {write.busy
                ? t("Merging Profiles...", "پروفائلز ضم ہو رہے ہیں...")
                : t("Confirm & Merge Profiles", "تصدیق اور پروفائلز ضم کریں")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
export default TraumaMerge;
