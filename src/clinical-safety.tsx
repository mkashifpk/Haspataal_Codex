import { UiIcon } from "./UiIcon";
import { bilingual as t, tr } from "./i18n";

export function formatPatientAgeDob(patient: {
  dob?: string | null;
  age_years?: number | null;
}): string {
  const dob = patient.dob?.trim();
  if (dob) {
    const parsed = new Date(dob);
    if (!Number.isNaN(parsed.getTime())) {
      const now = new Date();
      let years = now.getFullYear() - parsed.getFullYear();
      const m = now.getMonth() - parsed.getMonth();
      if (m < 0 || (m === 0 && now.getDate() < parsed.getDate())) {
        years -= 1;
      }
      if (years >= 1) {
        return `${years} ${t("years", "سال")} (${dob})`;
      }
      let months =
        (now.getFullYear() - parsed.getFullYear()) * 12 +
        (now.getMonth() - parsed.getMonth());
      if (now.getDate() < parsed.getDate()) months -= 1;
      return `${Math.max(0, months)} ${t("months", "ماہ")} (${dob})`;
    }
    return dob;
  }
  if (patient.age_years !== null && patient.age_years !== undefined) {
    return `${patient.age_years} ${t("years", "سال")}`;
  }
  return t("Not recorded", "درج نہیں");
}

function isVerifiedNoAllergy(value: string): boolean {
  const norm = value.trim().toLowerCase();
  return ["none", "no", "no known", "no known allergies", "nkda", "nka", "nil", "نہیں", "کوئی نہیں"].includes(norm);
}

export function PatientAllergyBanner({
  allergies,
  compact = false,
}: {
  allergies?: string | null;
  compact?: boolean;
}) {
  const raw = allergies?.trim();
  if (!raw) {
    return (
      <div className={compact ? "allergy-chip not-recorded" : "allergy-banner not-recorded"} role="status">
        <UiIcon name="info" />
        <span>
          {t("Allergies: Not recorded — verify with patient/carer", "الرجی: درج نہیں — مریض یا تیماردار سے تصدیق کریں")}
        </span>
      </div>
    );
  }
  if (isVerifiedNoAllergy(raw)) {
    return (
      <div className={compact ? "allergy-chip verified-none" : "allergy-banner verified-none"} role="status">
        <UiIcon name="check" />
        <span>
          {t("Allergies:", "الرجی:")} <bdi>{raw}</bdi>
        </span>
      </div>
    );
  }
  return (
    <div className={compact ? "allergy-chip has-allergy" : "allergy-banner has-allergy"} role="alert">
      <UiIcon name="alert" />
      <span>
        {t("ALLERGY ALERT:", "الرجی انتباہ:")} <bdi>{raw}</bdi>
      </span>
    </div>
  );
}

export function PatientStickyBar({
  name,
  mrn,
  ageDob,
  gender,
  allergies,
  isDeceased,
  mlcNumbers,
}: {
  name: string;
  mrn: string;
  ageDob: string;
  gender?: string | null;
  allergies?: string | null;
  isDeceased?: boolean;
  mlcNumbers?: string[];
}) {
  return (
    <div className="patient-sticky-bar" role="region" aria-label={t("Active patient context", "موجودہ مریض کا تعارف")}>
      <strong>
        <bdi>{name}</bdi> · <bdi>{mrn}</bdi>
      </strong>
      <span>
        <bdi>{ageDob}</bdi> · {tr(gender || "unknown")}
      </span>
      <PatientAllergyBanner allergies={allergies} compact />
      {isDeceased && (
        <span className="vital-flag vital-critical" role="alert">
          <UiIcon name="alert" /> {t("Deceased", "وفات یافتہ")}
        </span>
      )}
      {!!mlcNumbers?.length && (
        <span className="vital-flag vital-abnormal" role="alert">
          <UiIcon name="shield" /> {t("MLC", "ایم ایل سی")}: <bdi>{mlcNumbers.join(", ")}</bdi>
        </span>
      )}
    </div>
  );
}

export type VitalMetric =
  | "hr"
  | "rr"
  | "bp_sys"
  | "bp_dia"
  | "spo2"
  | "temp"
  | "gcs"
  | "glucose"
  | "pain";

export interface VitalAlert {
  level: "critical" | "abnormal";
  tagEn: string;
  tagUr: string;
}

export function classifyVital(
  metric: VitalMetric,
  value: number | null | undefined,
): VitalAlert | null {
  if (value === null || value === undefined || Number.isNaN(value)) return null;
  switch (metric) {
    case "spo2":
      if (value < 90) return { level: "critical", tagEn: "Crit Low", tagUr: "شدید کم" };
      if (value < 94) return { level: "abnormal", tagEn: "Low", tagUr: "کم" };
      return null;
    case "hr":
      if (value < 45 || value > 130) return { level: "critical", tagEn: value < 45 ? "Crit Low" : "Crit High", tagUr: value < 45 ? "شدید کم" : "شدید زیادہ" };
      if (value < 55 || value > 110) return { level: "abnormal", tagEn: value < 55 ? "Low" : "High", tagUr: value < 55 ? "کم" : "زیادہ" };
      return null;
    case "rr":
      if (value < 8 || value > 30) return { level: "critical", tagEn: value < 8 ? "Crit Low" : "Crit High", tagUr: value < 8 ? "شدید کم" : "شدید زیادہ" };
      if (value < 12 || value > 22) return { level: "abnormal", tagEn: value < 12 ? "Low" : "High", tagUr: value < 12 ? "کم" : "زیادہ" };
      return null;
    case "bp_sys":
      if (value < 85 || value >= 180) return { level: "critical", tagEn: value < 85 ? "Crit Low" : "Crit High", tagUr: value < 85 ? "شدید کم" : "شدید زیادہ" };
      if (value < 95 || value >= 140) return { level: "abnormal", tagEn: value < 95 ? "Low" : "High", tagUr: value < 95 ? "کم" : "زیادہ" };
      return null;
    case "bp_dia":
      if (value >= 110 || value < 50) return { level: "critical", tagEn: value < 50 ? "Crit Low" : "Crit High", tagUr: value < 50 ? "شدید کم" : "شدید زیادہ" };
      if (value >= 90 || value < 60) return { level: "abnormal", tagEn: value < 60 ? "Low" : "High", tagUr: value < 60 ? "کم" : "زیادہ" };
      return null;
    case "temp":
      if (value < 35.0 || value >= 39.5) return { level: "critical", tagEn: value < 35.0 ? "Hypothermia" : "High Fever", tagUr: value < 35.0 ? "شدید کم" : "شدید بخار" };
      if (value < 36.0 || value >= 38.0) return { level: "abnormal", tagEn: value < 36.0 ? "Low" : "Fever", tagUr: value < 36.0 ? "کم" : "بخار" };
      return null;
    case "gcs":
      if (value <= 8) return { level: "critical", tagEn: "Severe", tagUr: "شدید" };
      if (value <= 13) return { level: "abnormal", tagEn: "Reduced", tagUr: "کم" };
      return null;
    case "glucose":
      if (value < 54 || value >= 400) return { level: "critical", tagEn: value < 54 ? "Crit Low" : "Crit High", tagUr: value < 54 ? "شدید کم" : "شدید زیادہ" };
      if (value < 70 || value >= 200) return { level: "abnormal", tagEn: value < 70 ? "Low" : "High", tagUr: value < 70 ? "کم" : "زیادہ" };
      return null;
    case "pain":
      if (value >= 8) return { level: "critical", tagEn: "Severe", tagUr: "شدید" };
      if (value >= 5) return { level: "abnormal", tagEn: "Moderate", tagUr: "درمیانہ" };
      return null;
    default:
      return null;
  }
}

export function VitalBadge({ metric, value }: { metric: VitalMetric; value: number | null | undefined }) {
  const alert = classifyVital(metric, value);
  if (!alert) return null;
  return (
    <span className={`vital-flag ${alert.level === "critical" ? "vital-critical" : "vital-abnormal"}`}>
      {t(alert.tagEn, alert.tagUr)}
    </span>
  );
}
