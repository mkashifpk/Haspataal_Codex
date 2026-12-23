import { UiIcon } from "./UiIcon";
import { WorkspaceIcon } from "./WorkspaceIcon";
import { RecordReviewWorklist } from "./screens/RecordReviewWorklist";
import { RecordDeficiencies, canReadDeficiencies, deficiencyLimit, isDeficiencyScreen } from "./screens/RecordDeficiencies";
import { deficiencies as readDeficiencies } from "./generated/record_deficiencies";
import { RecordReviewCycles } from "./screens/RecordReviewCycles";
import { RecordReviewOverview, RecordReviewReport } from "./screens/RecordReviewReport";
import { MortalityRegister } from "./screens/MortalityRegister";
import { MedicoLegalRegister } from "./screens/MedicoLegalRegister";
import { DiseaseStatistics, IcdCodeLists } from "./screens/IcdReports";
import { EmergencyRegister, EmergencyStatistics } from "./screens/EmergencyReports";
import { DiagnosticsQuality } from "./screens/DiagnosticsQuality";
import { DiagnosticCorrelation, EstimateStatistics, MedicationStatistics, SurgicalStatistics } from "./screens/FinalClinicalReports";
import { InfectionCases } from "./screens/InfectionCases";
import { SsiSurveillance } from "./screens/SsiSurveillance";
import { IpcAudits } from "./screens/IpcAudits";
import { InfectionStatistics } from "./screens/InfectionStatistics";
import { IpcStaffTraining } from "./screens/IpcStaffTraining";
import { HrPersonnel } from "./screens/HrPersonnel";
import { isPersonnelReviewScreen, PersonnelReview } from "./screens/PersonnelReview";
import { MyPersonnelRecord } from "./screens/MyPersonnelRecord";
import { EquipmentWriteOff } from "./screens/EquipmentWriteOff";
import { EquipmentRequisitions } from "./screens/EquipmentRequisitions";
import { MsdsAuthorizedPersonnel } from "./screens/MsdsAuthorizedPersonnel";
import { MsdsReadiness } from "./screens/MsdsReadiness";
import { MsdsInspectionPack } from "./screens/MsdsInspectionPack";
import { PhcCpsaDocuments } from "./screens/PhcCpsaDocuments";
import { PhcInspectorAccounts } from "./screens/PhcInspectorAccounts";
import { InspectionHome } from "./screens/InspectionHome";
import { InterviewPractice } from "./screens/InterviewPractice";
import { MockInterviews } from "./screens/MockInterviews";
import { InterviewBank } from "./screens/InterviewBank";
import { InterviewReadiness } from "./screens/InterviewReadiness";
import { TreatingDoctors } from "./screens/TreatingDoctors";
import { IndicatorTargets, QualityIndicators } from "./screens/QualityIndicators";
import { Committees } from "./screens/Committees";
import { listCommittees } from "./generated/my_committees";
import { ConsentRegister } from "./screens/ConsentRegister";
import { ConsentPolicySetup } from "./screens/ConsentPolicySetup";
import { LabourRegisterColumns } from "./screens/LabourRegisterColumns";
import { ObstetricRegister } from "./screens/ObstetricRegister";
import { BloodCenterRegisters } from "./screens/BloodCenterRegisters";
import { BloodRegisters } from "./screens/BloodRegisters";
import { AdrReport } from "./screens/AdrReport";
import { PreventiveProgrammes } from "./screens/PreventiveProgrammes";
import { HomeVisitRegister } from "./screens/HomeVisitRegister";
import { HomeVisitPolicy } from "./screens/HomeVisitPolicy";
import { EducationMaterials } from "./screens/EducationMaterials";
import { PatientFeedback } from "./screens/PatientFeedback";
import { RecordFeedback } from "./screens/RecordFeedback";
import {QaRounds} from './screens/QaRounds';
import {ActionRegister} from './screens/ActionRegister';
import {IncidentStatistics} from './screens/IncidentStatistics';
import {IncidentScreening} from './screens/IncidentScreening';
import {IncidentRegister} from './screens/IncidentRegister';
import {IncidentTypes} from './screens/IncidentTypes';
import {ComplaintStatistics} from './screens/ComplaintStatistics';
import {ComplaintRegister} from './screens/ComplaintRegister';
import {ComplaintAppeals} from './screens/ComplaintAppeals';
import {ComplaintIntake,type ComplaintDesk} from './screens/ComplaintIntake';
import {MyActions} from './screens/MyActions';
import {listActions as ownedQualityActions} from './generated/my_actions';
import {MyComplaintInvestigations} from './screens/MyComplaintInvestigations';
import {listComplaints as assignedComplaints} from './generated/my_complaint_investigations';
import { WasteLog } from './screens/WasteLog';
import {MyInvestigations} from './screens/MyInvestigations';
import {listIncidents as assignedIncidents} from './generated/my_investigations';
import { DirectoryPermissions } from './DirectoryPicker';
import { resetDevDataset } from './dev-dataset';
if(__BUILD_IS_DEV__)resetDevDataset(localStorage);
import { MockDrills } from './screens/MockDrills';
import { ComplianceRegister } from './screens/ComplianceRegister';
import { screenNavigation, handbookPermits, handbookWindow, directWorkspace, type FacilityDestination } from "./screen-navigation";
import { deliveredHelpScreens } from "./foundation-help";
import { help as handbookHelp } from "./help";
import { MedicationAdministration } from './screens/MedicationAdministration';
import { VerbalOrders } from './screens/VerbalOrders';
import { VitalsFlowsheet } from './screens/VitalsFlowsheet';
import { DoctorInpatients } from './screens/DoctorInpatients';
import { MedicationOrdersDoctor } from './screens/MedicationOrdersDoctor';
import { CostEstimates } from './screens/CostEstimates';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { api, call, resetRequests } from "./bridge";
import type { MeOut, LicenseStatusOut, HealthOut } from "./generated/login";
import type { EstablishmentOut } from "./generated/facility_profile";
import type { HandbookOut } from "./generated/help_center";
import { Details, DialogFrame, ErrorBox, Field, Modal, useLoad } from "./components";
import { Connection } from "./screens/Connection";
import { Login, ChangePassword } from "./screens/Login";
import { Settings, TerminalIdentity } from "./screens/Settings";
import {
  CriticalNotificationToast,
  Notifications,
} from "./screens/Notifications";
import { Approvals } from "./screens/Approvals";
import { Facility } from "./screens/Facility";
import { Incidents } from "./screens/Incidents";
import { CashShift } from "./screens/CashShift";
import { PatientSearch } from "./screens/PatientSearch";
import { Registration } from "./screens/Registration";
import { QueueManagement } from "./screens/QueueManagement";
import { RefundRequests } from "./screens/RefundRequests";
import { CashBack } from "./screens/CashBack";
import { PatientDocuments } from "./screens/PatientDocuments";
import { Tariff } from "./screens/Tariff";
import { Receivables } from "./screens/Receivables";
import { DoctorQueue } from "./screens/DoctorQueue";
import { ICDPicker } from "./screens/ICDPicker";
import { Consultation } from "./screens/Consultation";
import { EPrescription } from "./screens/EPrescription";
import { LabOrdersResults } from "./screens/LabOrdersResults";
import { LabOnlyWalkIn } from './screens/LabOnlyWalkIn';
import { LabSendOuts } from './screens/LabSendOuts';
import { ImagingQualitySetup } from './screens/ImagingQualitySetup';
import { DiagnosticServicesList } from './screens/DiagnosticServicesList';
import { LabBench } from './screens/LabBench';
import { ImagingRepeats } from './screens/ImagingRepeats';
import { ConsentsAdmissions } from './screens/ConsentsAdmissions';
import { BloodSources } from './screens/BloodSources';
import { BloodRequest } from './screens/BloodRequest';
import { BloodBank } from './screens/BloodBank';
import { BloodDonors } from './screens/BloodDonors';
import { DonorAssessment } from './screens/DonorAssessment';
import { BloodCollection } from './screens/BloodCollection';
import { BloodCenterLab } from './screens/BloodCenterLab';
import { BloodCenterRelease } from './screens/BloodCenterRelease';
import { TransfusionBedside } from './screens/TransfusionBedside';
import { TransfusionBedsideER } from './screens/TransfusionBedsideER';
import { TransfusionBedsideOT } from './screens/TransfusionBedsideOT';
import { OtSettlement } from './screens/OtSettlement';
import { AccountantCockpit } from './screens/AccountantCockpit';
import { BillingAdmin } from './screens/BillingAdmin';
import { DiagnosticPartners } from './screens/DiagnosticPartners';
import { OwnerDashboard } from './screens/OwnerDashboard';
import { RiskDashboard } from './screens/RiskDashboard';
import { OnboardingWizard } from './screens/OnboardingWizard';
import { ITConsole } from './screens/ITConsole';
import { StaffDirectory } from './screens/StaffDirectory';
import { Badges } from './screens/Badges';
import { IdCard } from './screens/IdCard';
import { DutyRosterHr } from './screens/DutyRosterHr';
import { SupportRoster } from './screens/SupportRoster';
import { Attendance } from './screens/Attendance';
import { HolidayCalendar } from './screens/HolidayCalendar';
import { HolidayCalendarAdmin } from './screens/HolidayCalendarAdmin';
import { LeaveApprovals } from './screens/LeaveApprovals';
import { SelfService } from './screens/SelfService';
import { Payroll } from './screens/Payroll';
import { OpsConsole } from './screens/OpsConsole';
import { EquipmentMaintenance } from "./screens/EquipmentMaintenance";
import { BadgeStationKiosk } from './screens/BadgeStationKiosk';
import { LabAdmin } from './screens/LabAdmin';
import { PharmacyStorageLog } from './screens/PharmacyStorageLog';
import { PharmacyAdmin } from './screens/PharmacyAdmin';
import { DrugRecalls } from './screens/DrugRecalls';
import { MedicationSafetySetup } from './screens/MedicationSafetySetup';
import { ClinicalPrivileges } from './screens/ClinicalPrivileges';
import { TheatreChecklistSetup } from './screens/TheatreChecklistSetup';
import { CSSDSetup } from './screens/CSSDSetup';
import { CSSDBoard } from './screens/CSSDBoard';
import { CSSDStock } from './screens/CSSDStock';
import { OTScheduling } from './screens/OTScheduling';
import { OTBoard } from './screens/OTBoard';
import { PreAnaesthesiaClinic } from './screens/PreAnaesthesiaClinic';
import { ConsentsAnaesthesia } from './screens/ConsentsAnaesthesia';
import { SafetyChecklist } from './screens/SafetyChecklist';
import { OTConsumablesNurse } from './screens/OTConsumablesNurse';
import { OTIntraop } from './screens/OTIntraop';
import { SterilePacksOT } from './screens/SterilePacksOT';
import { SterilePacksWard } from './screens/SterilePacksWard';
import { AnaesthesiaRecord } from './screens/AnaesthesiaRecord';
import { SurgicalRecordSurgeon } from './screens/SurgicalRecordSurgeon';
import { RecoveryBoard } from './screens/RecoveryBoard';
import { MaternityPolicy } from './screens/MaternityPolicy';
import { ObstetricAssessment } from './screens/ObstetricAssessment';
import { NewbornRegistration } from './screens/NewbornRegistration';
import { LabourRegister } from './screens/LabourRegister';
import { MedicationSafetyWard } from './screens/MedicationSafetyWard';
import { WardTransfer } from './screens/WardTransfer';
import { WardTransferHeadNurse } from './screens/WardTransferHeadNurse';
import { WardIndent } from './screens/WardIndent';
import { DischargeSummary } from './screens/DischargeSummary';
import { TriageScale } from './screens/TriageScale';
import { ERBoard } from './screens/ERBoard';
import { ERBoardDoctor } from './screens/ERBoardDoctor';
import { ERVisit } from './screens/ERVisit';
import { ERVisitDoctor } from './screens/ERVisitDoctor';
import { MLCCases } from './screens/MLCCases';
import { MLCCasesDoctor } from './screens/MLCCasesDoctor';
import { DeathRecord } from './screens/DeathRecord';
import { BodyReleaseWard } from './screens/BodyReleaseWard';
import { BodyReleaseER } from './screens/BodyReleaseER';
import { CodeRed } from './screens/CodeRed';
import { TraumaMerge } from './screens/TraumaMerge';
import { Wristbands } from './screens/Wristbands';
import { OwnMedicinesWard } from './screens/OwnMedicinesWard';
import { OwnMedicinesPharmacy } from './screens/OwnMedicinesPharmacy';
import { BedMatrix } from './screens/BedMatrix';
import { MyBeds } from './screens/MyBeds';
import { WardEducation } from './screens/WardEducation';
import { NursingAssessment } from './screens/NursingAssessment';
import { PendingAdmissions } from './screens/PendingAdmissions';
import { RollCall } from './screens/RollCall';
import { DutyRoster } from './screens/DutyRoster';
import { ImagingOutsourced } from './screens/ImagingOutsourced';
import { RadiologyWorklist } from './screens/RadiologyWorklist';
import { LabVerification } from './screens/LabVerification';
import { CriticalResultsDoctor, DoctorCriticalAlert } from './screens/CriticalResultsDoctor';
import { CriticalResultsBench } from './screens/CriticalResultsBench';
import { CriticalResultsWard } from './screens/CriticalResultsWard';
import { ExternalReferral } from "./screens/ExternalReferral";
import { ReferralRegister } from "./screens/ReferralRegister";
import { PatientEducation } from "./screens/PatientEducation";
import { HomeVisitRecord } from "./screens/HomeVisitRecord";
import { PatientProgrammes } from "./screens/PatientProgrammes";
import { PatientProgrammesTriage } from "./screens/PatientProgrammesTriage";
import { PrescriptionQueue } from "./screens/PrescriptionQueue";
import { Dispense } from "./screens/Dispense";
import { OrderQueries } from "./screens/OrderQueries";
import { OTCMode } from "./screens/OTCMode";
import { CharityOverride } from "./screens/CharityOverride";
import type {CharityHandoff} from "./charity-policy";
import { Help } from "./screens/Help";
import { setLanguage, tr } from "./i18n";
import { hasUnsavedChanges } from "./unsaved";
import { createMetadataFlight } from "./metadata-flight";
import { createBootstrapSeed } from "./bootstrap-seed";
type WorkspaceSnapshot = {establishment:EstablishmentOut;settings:any;me:MeOut;permittedWorkspaces:MeOut["workspaces"]};
const labels: Record<string, [string, string]> = {
  equipment_maintenance: ["Medical equipment and maintenance", "طبی آلات اور دیکھ بھال"],
  equipment_maintenance_ops: ["Medical equipment and maintenance", "طبی آلات اور دیکھ بھال"],
 patient_education_ward: ["Ward health education","وارڈ میں صحت کی رہنمائی"],
 mar: ["Medication administration record","دوا دینے کا ریکارڈ"],
 verbal_orders_ward: ["Verbal and telephone orders","زبانی اور ٹیلی فون احکام"],
 verbal_orders_er: ["Emergency Department Verbal and Telephone Orders", "ایمرجنسی ڈیپارٹمنٹ کے زبانی اور ٹیلی فون احکام"],
 vitals_tracker: ["Vitals flowsheet","حیاتیاتی پیمائش کا چارٹ"],
 nursing_assessment: ["Nursing assessment and care plan","نرسنگ جائزہ و نگہداشت منصوبہ"],
 my_beds: ["My beds this shift","اس شفٹ میں میرے بستر"],
 doctor_inpatients: ["Inpatient rounds & discharge","داخل مریضوں کا معائنہ و ڈسچارج"],
 explain_estimate: ["Explain a cost estimate","تخمینہ سمجھائیں"],
 cost_estimates_billing: ["Cost estimates","متوقع اخراجات"],
 cost_estimates_admissions: ["Cost estimates","متوقع اخراجات"],
 consents_admissions: ["General consent at admission","داخلے پر عمومی رضامندی"],
 consents_ward: ["Consents of my patients","میرے مریضوں کی رضامندی"],
 consents_doctor: ["Consents: informed consent and refusal","رضامندی: باخبر رضامندی اور انکار"],
 consents_triage: ["Consents in emergency department","ایمرجنسی میں رضامندیاں"],
 er_board_doctor: ["ER board", "ایمرجنسی بورڈ"],
 er_visit_doctor: ["ER visit: triage, stages, departure", "ایمرجنسی وزٹ چارٹ"],
 mlc_cases: ["Medico-legal cases", "میڈیکو لیگل کیسز"],
 mlc_cases_doctor: ["Medico-legal cases", "میڈیکو لیگل کیسز"],
 death_record: ["Death record & certificate", "ڈیتھ ریکارڈ اور سرٹیفکیٹ"],
 body_release_ward: ["Bodies awaiting handover", "میت کی حوالگی کا رجسٹر"],
 body_release_er: ["Bodies awaiting handover (ER)", "میت کی حوالگی کا رجسٹر (ایمرجنسی)"],
 blood_sources: ["Licensed blood sources","مجاز بلڈ سنٹرز و ذرائع"],
 blood_request: ["Request blood","خون کی درخواست"],
 transfusion_bedside: ["Bedside transfusion observation", "خون کی منتقلی کی نگرانی"],
 transfusion_bedside_er: ["Bedside transfusion observation (ER)", "خون کی منتقلی کی نگرانی (ایمرجنسی)"],
 transfusion_bedside_ot: ["Bedside transfusion observation (OT)", "خون کی منتقلی کی نگرانی (او ٹی)"],
 clinical_privileges: ["Clinical privileges", "کلینیکل اختیارات"],
 theatre_checklist_setup: ["Surgical safety checklist and theatre policy", "سرجیکل سیفٹی چیک لسٹ اور تھیٹر پالیسی"],
 cssd_setup: ["Sterile supply: sets, sterilizers, recalls", "سٹرائل سپلائی: سیٹس، سٹرلائزرز اور ریکالز"],
 cssd_board: ["Sterilization board", "سٹرلائزیشن بورڈ"],
 cssd_stock: ["Sterile stock and issue", "سٹرائل سٹاک اور اجراء"],
 ot_scheduling: ["OT request queue & calendar", "او ٹی شیڈولنگ اور کیلنڈر"],
 ot_board: ["Live OT status board", "براہ راست آپریشن تھیٹر سٹیٹس بورڈ"],
 pre_anaesthesia_clinic: ["Pre-anaesthesia clinic", "پری اینستھیزیا کلینک"],
 consents_anaesthesia: ["Consents to anaesthesia", "اینستھیزیا رضامندی"],
 safety_checklist: ["Surgical safety checklist", "جراحی سیفٹی چیک لسٹ"],
 safety_checklist_admin: ["Surgical safety checklist", "جراحی سیفٹی چیک لسٹ"],
 safety_checklist_anaesthesia: ["Surgical safety checklist", "جراحی سیفٹی چیک لسٹ"],
 ot_consumables_nurse: ["Consumables scan", "سامان کا اسکین"],
 ot_intraop: ["Intra-op consumables", "انٹرا آپریٹو سامان"],
 sterile_packs_ot: ["Sterile packs scan", "سٹرائل پیکس کا اسکین"],
 sterile_packs_ot_admin: ["Sterile packs audit", "سٹرائل پیکس کا آڈٹ"],
 sterile_packs_ward: ["Sterile packs scan", "سٹرائل پیکس کا اسکین"],
  anaesthesia_record: ["Anaesthesia record", "اینستھیزیا ریکارڈ"],
  surgical_record_surgeon: ["Surgical record", "سرجیکل ریکارڈ"],
  recovery_board: ["Recovery board", "ریکوری بورڈ"],
  recovery_board_admin: ["Recovery board", "ریکوری بورڈ"],
  recovery_board_anaesthesia: ["Recovery board", "ریکوری بورڈ"],
 blood_bank: ["Blood bank","بلڈ بینک"],
 blood_donors: ["Blood donors","خون کے عطیہ دہندگان"],
 donor_assessment: ["Donor assessment","عطیہ دہندہ کا معائنہ"],
 blood_collection: ["Blood collection","خون کا حصول"],
 blood_center_lab: ["Blood center laboratory","بلڈ سنٹر لیبارٹری"],
 wristbands_admissions: ["Identity wristbands","شناختی پٹیاں"],
 wristbands_ward: ["Identity wristbands","شناختی پٹیاں"],
 own_medicines_ward: ["Patient's own medicines","مریض کی اپنی ادویات"],
 own_medicines_pharmacy: ["Identify patients' own medicines","مریض کی ادویات کی شناخت"],
  bed_matrix: ["Live bed matrix", "بستروں کی تازہ صورت حال"],
  roll_call: ["Roll call", "حاضری کی فہرست"],
  pending_admissions: ["Pending admissions & allocation", "منتظر داخلے اور بستر کی تعیناتی"],
  duty_roster: ["Nursing duty roster", "نرسنگ ڈیوٹی روسٹر"],
  imaging_repeats: ["Repeated images register","دوبارہ عکس کا رجسٹر"],
  imaging_outsourced: ["Outsourced examinations","بیرونی مرکز کے معائنے"],
  radiology_worklist: ["Imaging worklist", "عکس نگاری کی فہرست"],
  charity_override: ["Zakat / charity override", "زکوٰۃ / فلاحی امداد"],
  otc: ["OTC mode", "بغیر نسخہ فروخت"],
  order_queries: ["Order queries", "حکم کے سوالات"],
  dispense: ["Dispense", "دوا فراہم کریں"],
  rx_queue: ["Prescription queue", "نسخوں کی قطار"],
  home_visit_record: ["Record a home visit", "گھر کے دورے کا اندراج"],
  patient_programmes: ["Preventive programmes of a patient", "مریض کے حفاظتی پروگرام"],
  patient_programmes_triage: ["Preventive programmes of a patient (Triage)", "مریض کے حفاظتی پروگرام (ٹرائیج)"],
  patient_education: ["Health education given", "دی گئی صحت کی رہنمائی"],
  referral_register: ["Referral register", "حوالہ رجسٹر"],
  external_referral: ["Refer out (external referral)", "بیرونی مرکز کو حوالہ"],
  lab_orders_results: ["Lab & imaging orders + results", "لیب و عکس کے احکامات اور نتائج"],
  eprescription: ["E-prescription builder", "دوائی کا نسخہ"],
  consultation: ["Consultation (EMR)", "معائنہ (طبی ریکارڈ)"],
  icd_picker: ["ICD code picker", "تشخیصی کوڈ کا انتخاب"],
  doctor_queue: ["My live queue", "میری جاری قطار"],
  app_shell: ["Workspace home", "کام کی جگہ"],
  workspace_picker: ["Workspaces", "کام کی جگہیں"],
  notifications: ["Notifications", "اطلاعات"],
  approval_queue: ["Approvals", "منظوریاں"],
  charity_approvals: ["Charity approvals", "فلاحی منظوری"],
  my_cash_shift: ["My cash shift", "میری کیش شفٹ"],
  lab_only_walkin: ['Lab-only walk-in','صرف لیب کے لیے آمد'],
  lab_verification: ['Verification queue','تصدیق کی قطار'],
  imaging_quality_setup: ['Imaging turnaround, critical findings and policy','عکس نگاری کی مدت، اہم نتائج اور پالیسی'],
  diagnostic_services_list: ['Diagnostic services list','تشخیصی خدمات کی فہرست'],
  lab_send_outs: ['Samples sent to partner laboratories','شراکت دار لیب کو بھیجے گئے نمونے'],
  lab_bench: ['Scanner-first lab bench','اسکینر سے لیب بنچ'],
  critical_results_doctor: ['Critical results to acknowledge','تسلیم کرنے والے اہم نتائج'],
  critical_results_radiology: ["Critical results to tell","فوری بتانے والے اہم نتائج"],
  critical_results_verifier: ['Critical results to tell','فوری بتانے والے اہم نتائج'],
  critical_results_bench: ['Critical results to tell','فوری بتانے والے اہم نتائج'],
  critical_results_ward: ["Critical results of my patients","میرے مریضوں کے ہنگامی نتائج"],
  critical_results_er: ["Emergency Department Critical Communication", "ایمرجنسی شعبے میں تشویشناک نتائج کی اطلاع"],
  queue_management: ["Queue management", "قطاروں کا انتظام"],
  refund_waiver_credit: [
    "Refund / waiver / credit",
    "واپسی، رعایت اور ادھار",
  ],
  cash_back_prompts: ["Cash-back", "رقم کی واپسی"],
  patient_search: ["Patient search", "مریض کی تلاش"],
  patient_documents: ["Patient document vault", "مریض کی دستاویزات"],
  tariff_display: ["Tariff", "نرخ نامہ"],
  receivables: [
    "Outstanding dues (Udhaar)",
    "بقایا جات (ادھار)",
  ],
  registration: [
    "New registration + OPD slip",
    "نئی رجسٹریشن اور او پی ڈی پرچی",
  ],
  report_incident: ["Report an incident", "واقعے کی رپورٹ"],
  facility_profile: ["Facility & services", "ہسپتال اور خدمات"],
  settings: ["Settings", "ترتیبات"],
};
const receptionLayoutScreens = new Set([
  "patient_documents", "patient_search", "registration", "queue_management",
  "refund_waiver_credit", "cash_back_prompts", "trauma_merge", "my_cash_shift",
  "record_complaint_reception", "tariff_display", "record_feedback_reception",
]);
const doctorLayoutScreens = new Set([
  "doctor_queue", "consultation", "eprescription", "external_referral",
  "lab_orders_results", "critical_results_doctor", "doctor_inpatients",
  "discharge_summary", "death_record", "mlc_cases_doctor", "er_board_doctor",
  "er_visit_doctor", "medication_orders_doctor", "consents_doctor",
  "surgical_record_surgeon", "report_infection_doctor", "appraise_staff_doctor",
  "home_visit_record", "patient_programmes", "blood_request", "obstetric_assessment",
  "donor_assessment", "patient_education", "explain_estimate",
  "record_review_worklist_doctor", "record_deficiencies_doctor", "patient_search",
  "patient_documents",
]);
const doctorRegisterScreens = new Set([
  "discharge_summary", "death_record", "mlc_cases_doctor", "er_board_doctor",
  "er_visit_doctor",
]);
const sharedPersonalNavScreens = new Set([
  "icd_picker", "tariff_display", "report_incident", "settings",
  "my_personnel_record", "my_committees", "interview_practice", "mock_interviews",
  "equipment_requisitions", "my_actions", "my_investigations", "my_complaint_investigations",
]);
const shellInboxNavScreens = new Set([
  "app_shell", "workspace_picker", "notifications", "approval_queue", "charity_approvals",
]);
const pharmacyLayoutScreens = new Set([
  "rx_queue", "dispense", "otc", "charity_override", "own_medicines_pharmacy",
  "order_queries", "my_cash_shift", "patient_education", "record_complaint_reception",
  "pharmacy_storage_log", "medication_safety_ward",
]);
const laboratoryLayoutScreens = new Set([
  "lab_bench", "critical_results_bench", "lab_send_outs", "blood_bank",
  "blood_donors", "blood_collection", "blood_center_lab",
]);
const verifierLayoutScreens = new Set([
  "lab_verification", "critical_results_verifier", "blood_center_release",
]);
const radiologyLayoutScreens = new Set([
  "radiology_worklist", "critical_results_radiology", "imaging_outsourced",
  "imaging_repeats", "imaging_quality_setup", "radiology_quality",
]);
const admissionsLayoutScreens = new Set([
  "pending_admissions", "bed_matrix", "wristbands_admissions", "consents_admissions",
  "cost_estimates_admissions", "ward_transfer", "record_complaint_admissions", "tariff_display",
]);
const wardLayoutScreens = new Set([
  "critical_results_ward", "my_beds", "body_release_ward", "vitals_tracker", "mar",
  "verbal_orders_ward", "wristbands_ward", "own_medicines_ward", "medication_safety_ward",
  "consents_ward", "record_complaint_ward", "sterile_packs_ward", "report_infection_ward",
  "nursing_assessment", "transfusion_bedside", "newborn_registration", "labour_register", "patient_education_ward",
]);
const headNurseLayoutScreens = new Set([
  "duty_roster", "roll_call", "ward_indent", "leave_approvals", "appraise_staff_head_nurse",
  "ward_transfer_head_nurse", "record_review_worklist_nursing", "record_deficiencies_nursing",
]);
const triageLayoutScreens = new Set([
  "code_red", "mlc_cases", "er_board", "er_visit", "body_release_er", "critical_results_er",
  "verbal_orders_er", "wristbands_er", "consents_triage", "record_complaint_er",
  "patient_programmes_triage", "transfusion_bedside_er",
]);
const theatreNurseLayoutScreens = new Set([
  "ot_consumables_nurse", "safety_checklist", "recovery_board", "sterile_packs_ot", "transfusion_bedside_ot",
]);
const sterileSupplyLayoutScreens = new Set(["cssd_board", "cssd_stock"]);
const cashierLayoutScreens = new Set(["receivables", "my_cash_shift", "cash_back_prompts", "tariff_display"]);
const anaesthesiaLayoutScreens = new Set([
  "consents_anaesthesia", "safety_checklist_anaesthesia", "recovery_board_anaesthesia",
  "pre_anaesthesia_clinic", "anaesthesia_record",
]);
const theatreAdminLayoutScreens = new Set([
  "ot_scheduling", "ot_intraop", "ot_settlement", "safety_checklist_admin",
  "recovery_board_admin", "sterile_packs_ot_admin",
]);
const emergencyRegisterScreens = new Set(["code_red", "mlc_cases", "mlc_cases_doctor", "er_board", "er_board_doctor", "er_visit", "er_visit_doctor", "body_release_er", "triage_scale", "trauma_merge"]);

const frontDeskScreens = new Set([
  'roll_call',
  'cost_estimates_billing',
  'explain_estimate',
  'patient_education_ward',
  'mar',
  'verbal_orders_ward',
  'verbal_orders_er',
  'vitals_tracker',
  'nursing_assessment',
  'my_beds',
  'doctor_inpatients',
  'cost_estimates_admissions',
  'consents_admissions',
  'wristbands_admissions',
  'wristbands_ward',
  'own_medicines_ward',
  'own_medicines_pharmacy',
  'pharmacy_storage_log',
  'medication_safety_ward',
  'record_complaint_reception',
  'critical_results_ward',
  'critical_results_er',
  'consents_triage',
  'er_board_doctor',
  'er_visit_doctor',
  'mlc_cases',
  'mlc_cases_doctor',
  'death_record',
  'body_release_ward',
  'body_release_er',
  'patient_programmes_triage',
  'transfusion_bedside_er',
  'transfusion_bedside_ot',
  'ot_settlement',
  'clinical_privileges',
  'theatre_checklist_setup',
  'cssd_setup',
  'cssd_board',
  'cssd_stock',
  'ot_scheduling',
  'ot_board',
  'pre_anaesthesia_clinic',
  'consents_anaesthesia',
  'safety_checklist',
  'safety_checklist_admin',
  'safety_checklist_anaesthesia',
  'ot_consumables_nurse',
  'ot_intraop',
  'ot_settlement',
  'sterile_packs_ot',
  'sterile_packs_ot_admin',
  'sterile_packs_ward',
  'anaesthesia_record',
  'surgical_record_surgeon',
  'recovery_board',
  'recovery_board_admin',
  'recovery_board_anaesthesia',
  'consents_ward',
  'consents_doctor',
  'blood_sources',
  'blood_request',
  'blood_bank',
  'blood_donors',
  'donor_assessment',
  'blood_collection',
  'blood_center_lab',
  'bed_matrix',
  'pending_admissions',
  'duty_roster',
  'imaging_repeats',
  'imaging_outsourced',
  'radiology_worklist',
  'imaging_quality_setup',
  'diagnostic_services_list',
  'critical_results_doctor',
  'critical_results_radiology',
  'critical_results_bench',
  'critical_results_verifier',
  'lab_only_walkin',
  'lab_verification',
  'lab_bench',
  'lab_send_outs',
  "charity_override",
  "otc",
  "order_queries",
  "dispense",
  "rx_queue",
  // Navigation and contextual help must share the active workspace's server scope.
  "patient_search",
  "my_cash_shift",
  "registration",
  "home_visit_record",
  "patient_programmes",
  "patient_education",
  "referral_register",
  "external_referral",
  "lab_orders_results",
  "eprescription",
  "consultation",
  "icd_picker",
  "doctor_queue",
  "queue_management",
  "refund_waiver_credit",
  "cash_back_prompts",
  "patient_documents",
  "tariff_display",
  "receivables",
]);
export function App() {
  const [actionEntry,setActionEntry]=useState<number>();
  const [clinicalChartEntry,setClinicalChartEntry]=useState<{screen:string;id:number}>();
  const [adrEntry, setAdrEntry] = useState<{userId: number; incidentId: number; drugId: number | null}>();
  const [charitySelection,setCharitySelection]=useState<{userId:number;prescriptionId:number}>();
  const [querySelection,setQuerySelection]=useState<{userId:number;prescriptionId:number;itemId?:number|null}>();
  const [pharmacySelection,setPharmacySelection]=useState<{userId:number;prescriptionId:number;assistance?:CharityHandoff}>();
  const [clinicalSelection,setClinicalSelection]=useState<{userId:number;ticketId:number}>();
  const [hrEmployeeEntry,setHrEmployeeEntry]=useState<{userId:number;employeeId:number}>();
  const [user, setUser] = useState<MeOut | null>(null),
    [server, setServer] = useState<any>(),
    [connected, setConnected] = useState(false),
    [prefs, setPrefs] = useState<any>({
      language: "en",
      theme: "Light",
      ui_scale_pct: 100,
      pdf_download: "Separate",
    }),
    [workspace, setWorkspace] = useState<string | null>(null),
    [screen, setScreen] = useState("connect_server"),
    [license, setLicense] = useState<LicenseStatusOut>(),
    [loginHealth, setLoginHealth] = useState<HealthOut>(),
    [healthError, setHealthError] = useState<unknown>(),
    [est, setEst] = useState<EstablishmentOut>(),
    [outline, setOutline] = useState<HandbookOut>(),
    [meta, setMeta] = useState<any>(),
    [unread, setUnread] = useState<number>(),
    [revision, setRevision] = useState(0),
    [deficiencyRevision, setDeficiencyRevision] = useState(0),
    [stream, setStream] = useState("Connecting"),
    [error, setError] = useState<unknown>(),
    [helpOpen, setHelpOpen] = useState(false),
    [helpPage, setHelpPage] = useState<string>(),
    [infoOpen, setInfoOpen] = useState(false),
    [logoutOpen, setLogoutOpen] = useState(false),
    [logoutBusy, setLogoutBusy] = useState(false),
    [maintenance, setMaintenance] = useState<any>(),
    [critical, setCritical] = useState<any>(),
    [criticalNotices, setCriticalNotices] = useState<any[]>([]),
    [notice, setNotice] = useState(""),
    [booting, setBooting] = useState(true),
    [clock, setClock] = useState(Date.now());
  const taskMain = useRef<HTMLElement>(null);
  const focusOnRoute = useRef<string | null>(null);

  function focusTask() {
    const main = taskMain.current;
    const heading = main?.querySelector("h1");
    if (heading) heading.tabIndex = -1;
    (heading ?? main)?.focus();
  }

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    if (focusOnRoute.current === screen) {
      focusOnRoute.current = null;
      focusTask();
    }
  }, [screen, workspace]);
  useEffect(() => {
    if (["Finish or retry the pending action before leaving this screen.", "Finish or retry the pending action before changing workspace."].includes(notice)
      && !document.querySelector('[data-write-pending="true"]')) setNotice("");
  }, [clock, notice]);
  const [sessionRecovery, setSessionRecovery] = useState<string | null>(null),
    [sessionPassword, setSessionPassword] = useState(""),
    [sessionBusy, setSessionBusy] = useState(false),
    [sessionError, setSessionError] = useState<unknown>();
  const reauthFlight = useRef(false);
  const kioskEntryButton = useRef<HTMLButtonElement>(null);
  const [metadataFlight] = useState(createMetadataFlight);
  const metadataEpoch = useRef(0);
  const [bootstrapSeed] = useState(() => createBootstrapSeed<WorkspaceSnapshot>());
  const catalogueEpoch = useRef<number | undefined>(undefined);
  const [referenceError, setReferenceError] = useState<unknown>();
  const [readyContext, setReadyContext] = useState<{userId:number;workspace:string|null;epoch:number}>();
  const logoutFlight = useRef(false);
  const [facilitySetupEntry, setFacilitySetupEntry] = useState<string>();
  const first = useRef(true),
    loaded = useRef(false),
    liveState = useRef({ user, workspace, screen, facilitySetupEntry });
  liveState.current = { user, workspace, screen, facilitySetupEntry };
  const ur = prefs.language === "ur";
  setLanguage(prefs.language);
  const t = (en: string, urText: string) => (ur ? urText : en);
  const refreshState = useCallback(async () => {
    try {
      const s = await call("state");
      setServer(s.server);
      setConnected(s.connected);
      setUser(s.user);
      setWorkspace(s.workspace);
      setPrefs(s.prefs);
      setSessionRecovery(s.sessionRecovery || null);
      if (first.current) {
        first.current = false;
        setFacilitySetupEntry(s.facilityTarget);
        setScreen(
          !s.server
            ? "connect_server"
            : s.user
              ? s.workspace
                ? s.facilityTarget || "app_shell"
                : "workspace_picker"
              : "login",
        );
      }
    } catch (e) {
      setError(e);
    } finally {
      setBooting(false);
    }
  }, []);
  const refreshReferences = useCallback((userId: number, epoch: number) => {
    const current = () => metadataEpoch.current === epoch && liveState.current.user?.user_id === userId;
    return metadataFlight(`references:${epoch}:${userId}`, async () => {
      try {
        const [count] = await Promise.all([
          api<{unread:number}>("GET", "/notifications/unread-count"),
          ...(catalogueEpoch.current !== epoch ? [Promise.all([
            api("GET", "/meta/enums"), api("GET", "/meta/workspaces"),
            api("GET", "/meta/error-codes"), api("GET", "/meta/events"),
          ])] : []),
        ]);
        if (!current()) return;
        catalogueEpoch.current = epoch;
        setUnread(count.unread);
        setReferenceError(undefined);
      } catch (error) {
        if (current()) setReferenceError(error);
      }
    });
  }, [metadataFlight]);
  const refreshData = useCallback(async () => {
    const current = liveState.current;
    if (!current.user || current.user.must_change_password) return;
    const userId = current.user.user_id;
    const epoch = metadataEpoch.current;
    const isCurrent = () => metadataEpoch.current === epoch && liveState.current.user?.user_id === userId && liveState.current.workspace === current.workspace;
    return metadataFlight(`${epoch}:${userId}:${current.workspace || ""}`, async () => {
    try {
      const key = `${epoch}:${userId}:${current.workspace || ""}`;
      const seed = bootstrapSeed.take(key);
      // On first login defer the handbook until the authoritative workspace is
      // known. A selected workspace reads only its own handbook, once.
      const handbookRead = current.workspace ? api<HandbookOut>("GET", "/meta/handbook?workspace=" + encodeURIComponent(current.workspace)) : undefined;
      const [snapshot, scopedHandbook] = await Promise.all([
        seed ? Promise.resolve(seed) : Promise.all([
          api<EstablishmentOut>("GET", "/establishment"), api("GET", "/meta/settings"),
          api<MeOut>("GET", "/auth/me"), api<MeOut["workspaces"]>("GET", "/auth/workspaces"),
        ]).then(([establishment,settings,me,permittedWorkspaces]) => ({establishment,settings,me,permittedWorkspaces})),
        handbookRead,
      ]);
      const {establishment,settings,me,permittedWorkspaces} = snapshot;
      if (!isCurrent()) return;
      setEst(establishment);
      setMeta(settings);
      setUser({ ...me, workspaces: permittedWorkspaces });
      setPrefs(me.preferences);
      if (!loaded.current) {
        const available = permittedWorkspaces.filter(
          (w) =>
            establishment.views.workspaces.find((v) => v.workspace === w.code)
              ?.view !== "hidden",
        );
        if (
          !current.workspace &&
          ["login", "workspace_picker", "app_shell"].includes(
            liveState.current.screen,
          )
        ) {
          const direct = directWorkspace(available);
          if (direct) {
            await call("workspace", { code: direct.code });
            if (!isCurrent()) return;
            loaded.current = true;
            bootstrapSeed.offer(`${epoch}:${userId}:${direct.code}`, snapshot);
            setOutline(undefined);
            setHelpOpen(false);
            setHelpPage(undefined);
            setWorkspace(direct.code);
            setScreen(currentScreen => ["login", "workspace_picker", "app_shell"].includes(currentScreen) ? "app_shell" : currentScreen);
            return; // Scoped handbook must arrive before publishing its menu.
          } else {
            setScreen("workspace_picker");
          }
        }
        loaded.current = true;
      }
      if (
        current.workspace &&
        (!me.workspaces.some((w) => w.code === current.workspace) ||
          establishment.views.workspaces.some(
            (v) => v.workspace === current.workspace && v.view === "hidden",
          ))
      ) {
        await call("workspace", { code: null });
        if (!isCurrent()) return;
        setWorkspace(null);
        setScreen("workspace_picker");
        return;
      }
      const handbook = scopedHandbook || await api<HandbookOut>("GET", "/meta/handbook");
      if (!isCurrent()) return;
      setOutline(handbook);
      if (current.facilitySetupEntry &&
          (handbookWindow(handbook, current.facilitySetupEntry, current.workspace) !== current.workspace ||
           establishment.views.screens.some(view => view.screen_id === current.facilitySetupEntry && view.view === "hidden"))) {
        setFacilitySetupEntry(entry => entry === current.facilitySetupEntry ? undefined : entry);
        setScreen(previous => previous === current.facilitySetupEntry ? "app_shell" : previous);
      }
      setReadyContext({userId,workspace:current.workspace,epoch});
      // Reference lists and badge counts cannot delay an authorized workspace.
      void refreshReferences(userId, epoch);
    } catch (e) {
      if (isCurrent()) setError(e);
    }
    });
  }, [metadataFlight, bootstrapSeed, refreshReferences]);
  useEffect(() => {
    if (!helpOpen || !user || !workspace || !connected) return;
    const userId = user.user_id, context = workspace, epoch = metadataEpoch.current;
    let cancelled = false;
    void api<HandbookOut>('GET', '/meta/handbook?workspace=' + encodeURIComponent(context))
      .then(value => {
        if (!cancelled && metadataEpoch.current === epoch && liveState.current.user?.user_id === userId && liveState.current.workspace === context) setOutline(value);
      })
      .catch(error => { if (!cancelled) setError(error); });
    return () => { cancelled = true; };
  }, [helpOpen, user?.user_id, workspace, connected]);
  useEffect(() => {
    void refreshState();
    const timer = setInterval(() => setClock(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [refreshState]);
  useEffect(() => {
    if (!window.terminal) return;
    return window.terminal.subscribe((e) => {
      if (e.type === "login") {
        metadataEpoch.current++;
        bootstrapSeed.clear();
        setReferenceError(undefined);
        setReadyContext(undefined);
        if (e.license) setLicense(e.license);
        loaded.current = false;
        setUser(e.user);
        setScreen(e.user.must_change_password ? "login" : "app_shell");
        setSessionRecovery(null);
      }
      if (e.type === "session-recovery") {
        setSessionPassword("");
        setSessionRecovery(e.message);
      }
      if (e.type === "session-restored") {
        metadataEpoch.current++;
        bootstrapSeed.clear();
        setReferenceError(undefined);
        setReadyContext(undefined);
        setSessionRecovery(null);
        setSessionPassword("");
        setSessionError(undefined);
        setUser(e.user);
        if (e.user.must_change_password) setScreen("login");
        void refreshData();
      }
      if (e.type === "logout") {
        setFacilitySetupEntry(undefined);
        metadataEpoch.current++;
        bootstrapSeed.clear();
        setReferenceError(undefined);
        setReadyContext(undefined);
        setSessionRecovery(null);
        setSessionPassword("");
        resetRequests();
        loaded.current = false;
        setUser(null);
        setEst(undefined);
        setOutline(undefined);
        setMeta(undefined);
        setUnread(undefined);
        setWorkspace(null);
        setCritical(undefined);
        setCriticalNotices([]);
        setMaintenance(undefined);
        setHelpOpen(false);
        setHelpPage(undefined);
        setLogoutOpen(false);
        setScreen("login");
        setNotice(e.reason);
        void refreshState();
      }
      if (e.type === "prefs") setPrefs({ ...e.prefs });
      if (e.type === "connection") setConnected(e.connected);
      if (e.type === "permissions") {
        metadataEpoch.current++;
        bootstrapSeed.clear();
        setReferenceError(undefined);
        setReadyContext(undefined);
        setOutline(undefined);
        setHelpOpen(false);
        setHelpPage(undefined);
        setUser(e.user);
        void refreshData();
      }
      if (e.type === "error")
        setError(new Error(e.error?.message || "Terminal error"));
      if (e.type === "stream") {
        setStream(e.status);
        if (e.resync) {
          setRevision((n) => n + 1);
          setDeficiencyRevision((n) => n + 1);
          void refreshData();
        }
      }
      if (e.type === "event") {
        setRevision((n) => n + 1);
        if (e.event_type === "notification.created" && e.payload.category === "record_deficiency")
          setDeficiencyRevision((n) => n + 1);
        if (e.event_type === "system.license") {
          // The documented DEV fixture belongs to this authenticated socket;
          // an ordinary REST read would erase it with the global DEV state.
          if (e.simulated === true && e.event_id < 0) setLicense(e.payload);
          else
            void api<LicenseStatusOut>("GET", "/meta/license")
              .then(setLicense)
              .catch(setError);
        }
        if (["system.license", "system.maintenance"].includes(e.event_type)) {
          loaded.current = false;
          void refreshData();
        }
        if (e.event_type === "system.maintenance")
          setMaintenance(
            e.payload.enabled || e.payload.maintenance_mode
              ? e.payload
              : undefined,
          );
        if (e.event_type === "admission.code_red")
          setCritical({ kind: "code_red", ...e.payload });
        if (
          e.event_type === "notification.created" &&
          e.payload.severity === "critical"
        )
          setCriticalNotices((current) => [
            ...current.filter(
              (n) => n.notification_id !== e.payload.notification_id,
            ),
            { ...e.payload, id: e.event_id },
          ]);
        if (
          [
            "establishment.changed",
            "notification.created",
            "approval.resolved",
          ].includes(e.event_type)
        )
          void refreshData();
      }
    });
  }, [refreshData, refreshState, bootstrapSeed]);
  useEffect(() => {
    if (user && !user.must_change_password) {
      void call("stream").catch(setError);
      void refreshData();
    }
  }, [user?.user_id, user?.must_change_password, workspace, refreshData]);
  useEffect(() => {
    if (!server) return;
    let cancelled = false;
    const read = () =>
      api<LicenseStatusOut>("GET", "/meta/license")
        .then((v) => {
          if (!cancelled) setLicense(v);
        })
        .catch((e) => {
          if (!cancelled) setError(e);
        });
    void read();
    const id = setInterval(
      read,
      license?.reason?.startsWith("standby_") ? 30000 : 600000,
    );
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [server?.current, !!license?.reason?.startsWith("standby_"), user?.user_id]);
  useEffect(() => {
    if (!server) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    setLoginHealth(undefined);
    setHealthError(undefined);
    const ping = async () => {
      try {
        await api("GET", "/health/live");
        const health = await api<HealthOut>("GET", "/health");
        if (!cancelled) {
          if (user) setMaintenance(health.maintenance_mode ? {message:health.maintenance_message} : undefined);
          else setLoginHealth(health);
          setHealthError(undefined);
        }
      } catch (e) {
        if (!cancelled) {
          setLoginHealth(undefined);
          setHealthError(e);
        }
      } finally {
        if (!cancelled) timer = setTimeout(ping, 5000);
      }
    };
    void ping();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [user?.user_id, server?.current]);
  useEffect(() => {
    const receive = (event: Event) => setMaintenance({message:(event as CustomEvent<string>).detail});
    window.addEventListener("haspataal-maintenance", receive);
    return () => window.removeEventListener("haspataal-maintenance", receive);
  }, []);
  useEffect(() => {
    document.documentElement.lang = prefs.language;
    document.documentElement.dir = ur ? "rtl" : "ltr";
    document.documentElement.dataset.theme = prefs.theme;
  }, [prefs, ur]);
  useEffect(() => {
    const deepLink = () => {
      if (!window.location.hash.startsWith("#help/")) return;
      try {
        const requested = decodeURIComponent(window.location.hash.slice(6));
        setHelpPage(
          requested.startsWith("screens/") ? requested.slice(8) : requested,
        );
        setHelpOpen(true);
      } catch {
        setError(new Error("This handbook link is invalid."));
      }
    };
    window.addEventListener("hashchange", deepLink);
    deepLink();
    return () => window.removeEventListener("hashchange", deepLink);
  }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "F1") {
        e.preventDefault();
        setHelpPage(document.activeElement?.closest("[data-help-screen]")?.getAttribute("data-help-screen") || undefined);
        setHelpOpen(true);
      }
      if ((e.ctrlKey !== e.metaKey) && !e.altKey && !e.shiftKey && e.key === ",") {
        e.preventDefault();
        if (navigate("settings")) setLogoutOpen(false);
      }
      if ((e.ctrlKey !== e.metaKey) && !e.altKey && ["+", "=", "-", "0"].includes(e.key) && (!e.shiftKey || e.key === "+" || e.key === "="))
        e.preventDefault();
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  });
  const dirty = hasUnsavedChanges;
  async function signOut(all: boolean) {
    if (logoutFlight.current) return;
    if (document.querySelector('[data-write-pending="true"]')) {
      setNotice(
        t(
          "Wait for the pending action to finish.",
          "جاری عمل مکمل ہونے کا انتظار کریں۔",
        ),
      );
      return;
    }
    if (
      dirty() &&
      !window.confirm(
        t(
          "Sign out and discard unsaved input?",
          "سائن آؤٹ کرکے غیر محفوظ اندراج ختم کریں؟",
        ),
      )
    )
      return;
    logoutFlight.current = true;
    setLogoutBusy(true);
    try {
      await call("logout", { all });
    } catch (cause) {
      // Revocation can arrive before the HTTP reply. A server-ended session
      // is already closed; do not attach an old logout error to a new login.
      if (liveState.current.user) setError(cause);
    } finally {
      logoutFlight.current = false;
      setLogoutBusy(false);
    }
  }
  const [doctorAdmissionEntry,setDoctorAdmissionEntry]=useState<{userId:number;admissionId:number}>();
  const [estimateAdmissionEntry,setEstimateAdmissionEntry]=useState<{userId:number;admissionId:number}>();
  const [wardAdmissionEntry,setWardAdmissionEntry]=useState<{userId:number;admissionId:number}>();
  const [bedAdmissionEntry,setBedAdmissionEntry]=useState<{userId:number;admissionId:number}>();
  const facilitySetupScope = screen === 'facility_profile' && !!user?.permissions.includes('establishment.manage');
  const facilitySetupHandbook = useLoad(() => facilitySetupScope && user ? call<HandbookOut>('service-setup-handbook').then(data=>({userId:user.user_id,data})) : Promise.resolve(undefined), [facilitySetupScope,user?.user_id,revision]);
  const facilitySetupOutline = facilitySetupScope && !facilitySetupHandbook.loading && !facilitySetupHandbook.error &&
    facilitySetupHandbook.data?.userId === user?.user_id ? facilitySetupHandbook.data?.data : undefined;
  const imagingSetupEntry = facilitySetupEntry === 'imaging_quality_setup';

  async function openFacilityDestination(destination: FacilityDestination) {
    if (sessionRecovery || !destination.window || screen !== "facility_profile" ||
        handbookWindow(facilitySetupOutline, destination.id, workspace) !== destination.window) return;
    if (destination.window === workspace) {
      navigate(destination.id, true);
      return;
    }
    try {
      await call("workspace", { code: destination.window, newWindow: true, facilityTarget: destination.id });
    } catch (error) {
      setError(error);
    }
  }

  function navigate(next: string, fromFacility = false) {
    if (sessionRecovery) return false;
    const viaSetup = fromFacility && screen === "facility_profile" && !!workspace &&
      handbookWindow(facilitySetupOutline, next, workspace) === workspace;
    if (est?.views.screens.find(s=>s.screen_id===next)?.view === "setup" && !viaSetup) return false;
    if (frontDeskScreens.has(next) && !workspace) return false;
    const routeOutline = outline;
    if (user && !["login", "connect_server", "settings", "help_center"].includes(next) && !handbookPermits(routeOutline, next)) return false;
    const required: Record<string, string[]> = {
      radiology_worklist: ["imaging.order.update", "imaging.order.view"],
      rx_queue: ["pharmacy.queue.view", "prescription.view"],
      dispense: ["pharmacy.dispense", "prescription.view", "ipd.discharge.clear_pharmacy"],
      own_medicines_pharmacy: ["patient.own_medicine.identify", "patient.own_medicine.record", "medication.safety.view", "prescription.view"],
      critical_results_ward: ["diagnostics.critical.view", "patient.view"],
      order_queries: ["prescription.view", "prescription.query.raise"],
      otc: ["pharmacy.otc.sell", "pharmacy.formulary.view"],
      facility_profile: ["establishment.manage"],
      report_incident: ["incident.report"],
      patient_search: ["patient.search", "patient.view"],
      patient_documents: ["patient.document.view", "patient.document.upload"],
      registration: ["opd.ticket.create"],
      my_cash_shift: ["finance.shift.operate"],
      queue_management: ["opd.queue.view", "opd.ticket.view"],
      refund_waiver_credit: ["opd.ticket.view", "opd.queue.doctor"],
      cash_back_prompts: ["opd.ticket.view", "opd.queue.doctor"],
      id_card: ["hr.idcard.print"],
      attendance: ["hr.attendance.view", "hr.attendance.manual", "hr.shift.manage", "attendance.roll_call"],
      duty_roster_hr: ["roster.manage.all", "roster.manage.nursing", "roster.manage.support", "roster.view.all"],
    };
    if (
      (frontDeskScreens.has(next) &&
        !routeOutline?.shared_screens.some(s => s.id === next) && !routeOutline?.workspaces.some((w) =>
          w.screens.some((s) => s.id === next),
        )) ||
      est?.views.screens.some(
        (v) => v.screen_id === next && v.view === "hidden",
      ) ||
      (required[next] &&
        !required[next].some((p) => user?.permissions.includes(p)))
    ) {
      setNotice(
        tr(
          "This screen is not available with your current permissions and hospital services.",
        ),
      );
      return false;
    }
    if (
      next !== screen &&
      document.querySelector('[data-write-pending="true"]')
    ) {
      setNotice(
        "Finish or retry the pending action before leaving this screen.",
      );
      return false;
    }
    if (
      next !== screen &&
      dirty() &&
      !window.confirm("Leave this screen and discard unsaved input?")
    )
      return false;
    setFacilitySetupEntry(viaSetup ? next : undefined);
    setMeetingActions(undefined);
    setOutbreakReport(undefined);
    if(next==='my_actions')setActionEntry(undefined);
    setAdrEntry(undefined);
    setClinicalChartEntry(undefined);
    if (["badges","id_card","onboarding_wizard"].includes(next)) setHrEmployeeEntry(undefined);
    if (next === screen) {
      window.scrollTo(0, 0);
      focusTask();
    } else {
      focusOnRoute.current = next;
      setScreen(next);
    }
    setError(undefined);
    setNotice("");
    return true;
  }
  async function selectWorkspace(code: string, newWindow = false) {
    if (!newWindow && document.querySelector('[data-write-pending="true"]')) {
      setNotice(
        "Finish or retry the pending action before changing workspace.",
      );
      return false;
    }
    try {
      if (
        !newWindow &&
        dirty() &&
        !window.confirm("Discard unsaved input and switch workspace?")
      )
        return false;
      await call("workspace", { code, newWindow });
      if (!newWindow) {
        // Reopening the same workspace does not retrigger the workspace effect.
        // Keep its authorized menu while explicitly refreshing the server data.
        if (code === liveState.current.workspace) void refreshData();
        else setOutline(undefined);
        setWorkspace(code);
        if (liveState.current.screen === "workspace_picker") {
          setScreen("app_shell");
        }
      }
      return true;
    } catch (e) {
      setError(e);
      return false;
    }
  }
  function route(url: string) {
    const actionLink=url.match(/^\/?quality\/actions\/([1-9]\d*)(?:$|[/?])/);
    if (actionLink) { if(navigate('my_actions'))setActionEntry(Number(actionLink[1])); return; }
    if (/^\/?quality\/actions(?:$|[/?])/.test(url)) { if(navigate('my_actions'))setActionEntry(undefined); return; }
    const normalized = url
      .replace(/^\//, "")
      .replaceAll("-", "_")
      .split(/[/?]/)[0];
    const known: Record<string, string> = {
      prescriptions: "rx_queue",
      rx_queue: "rx_queue",
      dispensations: "dispense",
      dispense: "dispense",
      prescription_queries: "order_queries",
      order_queries: "order_queries",
      otc_sales: "otc",
      otc: "otc",
      charity_override: "charity_override",
      approvals: "approval_queue",
      notifications: "notifications",
      actions: 'my_actions',
      complaints: handbookPermits(outline,'complaints_register') ? 'complaints_register' : complaintInvestigations.data?.length ? 'my_complaint_investigations' : ['record_complaint_reception','record_complaint_admissions','record_complaint_er','record_complaint_ward'].find(id=>handbookPermits(outline,id)) ?? 'notifications',
      incidents: investigations.data?.length ? "my_investigations" : "report_incident",
      settings: "settings",
      establishment: "facility_profile",
      cash_shifts: "my_cash_shift",
      my_cash_shift: "my_cash_shift",
      patients: "patient_search",
      patient_search: "patient_search",
      registration: "registration",
      registrations: "registration",
      opd_queues: "queue_management",
      queue_management: "queue_management",
      refund_waiver_credit: "refund_waiver_credit",
      cash_back_prompts: "cash_back_prompts",
    };
    if (known[normalized]) navigate(known[normalized]);
    else setNotice("The related destination is outside this foundation build.");
  }
  const workspaceName = user?.workspaces.find((w) => w.code === workspace);
  const visible =
    user?.workspaces.filter(
      (w) =>
        est?.views.workspaces.find((v) => v.workspace === w.code)?.view !==
        "hidden",
    ) || [];
  useEffect(()=>{setActionEntry(undefined);},[user?.user_id]);
  useEffect(()=>{setAdrEntry(undefined);setHrEmployeeEntry(undefined);setClinicalChartEntry(undefined);},[user?.user_id,workspace]);
  const workspaceReady = !!user && !!outline && !!est && !!meta && readyContext?.userId === user.user_id && readyContext.workspace === workspace && readyContext.epoch === metadataEpoch.current;
  const [workspaceLoadingSlow, setWorkspaceLoadingSlow] = useState(false);
  const [workspaceRetryCount, setWorkspaceRetryCount] = useState(0);
  useEffect(() => {
    setWorkspaceLoadingSlow(false);
    if (!user || user.must_change_password || workspaceReady) return;
    const timer = setTimeout(() => setWorkspaceLoadingSlow(true), 12000);
    return () => clearTimeout(timer);
  }, [user?.user_id, user?.must_change_password, workspace, workspaceReady, workspaceRetryCount]);
  function retryWorkspaceLoading() {
    metadataEpoch.current++;
    bootstrapSeed.clear();
    setWorkspaceLoadingSlow(false);
    setWorkspaceRetryCount((count) => count + 1);
    setError(undefined);
    void refreshData();
  }
  const investigations=useLoad(()=>workspaceReady&&user?.permissions.some(p=>['incident.view','incident.report','ot.clinical_statistics.view'].includes(p))?assignedIncidents({mine:true,status:'UnderReview',limit:500}).then(rows=>rows.filter(r=>r.investigator_user_id===user?.user_id)):Promise.resolve([]),[workspaceReady,user?.user_id,outline,revision]);
  const ownedActions=useLoad(()=>workspaceReady?ownedQualityActions({mine:true,status:'Open',limit:1000}).then(rows=>rows.filter(r=>r.owner_user_id===user?.user_id)):Promise.resolve([]),[workspaceReady,user?.user_id,revision]);
  const complaintInvestigations=useLoad(()=>workspaceReady&&user?assignedComplaints({mine:true,status:'Acknowledged',limit:1000}).then(rows=>rows.filter(r=>r.investigator_user_id===user.user_id)):Promise.resolve([]),[workspaceReady,user?.user_id,revision]);
  const legacyNav = (workspaceReady ? [
    "app_shell",
    "workspace_picker",
    "notifications",
    "approval_queue",
    ...(workspace === "zakat" ? ["charity_approvals"] : []),
    ...(user?.permissions.includes("finance.shift.operate")
      ? ["my_cash_shift"]
      : []),
    ...(user?.permissions.includes("patient.search") ||
    user?.permissions.includes("patient.view")
      ? ["patient_search"]
      : []),
    ...(user?.permissions.includes("patient.document.view") || user?.permissions.includes("patient.document.upload")
      ? ["patient_documents"]
      : []),
    ...(user?.permissions.includes("opd.queue.doctor") ? ["doctor_queue"] : []),
    ...(user?.permissions.some(p => ["pharmacy.queue.view", "prescription.view"].includes(p)) ? ["rx_queue"] : []),
    ...(user?.permissions.some(p => ["pharmacy.dispense", "prescription.view", "ipd.discharge.clear_pharmacy"].includes(p)) ? ["dispense"] : []),
    ...(user?.permissions.some(p=>["prescription.view","prescription.query.raise"].includes(p)) ? ["order_queries"] : []),
    ...(user?.permissions.some(p=>["pharmacy.otc.sell","pharmacy.formulary.view"].includes(p)) ? ["otc"] : []),
    "charity_override",
    'lab_only_walkin',
    'lab_bench',
    'lab_send_outs',
    'imaging_quality_setup',
    'roll_call',
  'cost_estimates_billing',
  'explain_estimate',
  'patient_education_ward',
  'mar',
  'verbal_orders_ward',
  'verbal_orders_er',
  'vitals_tracker',
  'nursing_assessment',
  'my_beds',
  'doctor_inpatients',
  'cost_estimates_admissions',
  'consents_admissions',
  'wristbands_admissions',
  'wristbands_ward',
  'own_medicines_ward',
  'own_medicines_pharmacy',
  'pharmacy_storage_log',
  'medication_safety_ward',
  'record_complaint_reception',
  'critical_results_ward',
  'critical_results_er',
  'consents_triage',
  'er_board_doctor',
  'er_visit_doctor',
  'mlc_cases',
  'mlc_cases_doctor',
  'death_record',
  'body_release_ward',
  'body_release_er',
  'patient_programmes_triage',
  'transfusion_bedside_er',
  'transfusion_bedside_ot',
  'clinical_privileges',
  'theatre_checklist_setup',
  'cssd_setup',
  'cssd_board',
  'cssd_stock',
  'ot_scheduling',
  'ot_board',
  'pre_anaesthesia_clinic',
  'consents_anaesthesia',
  'safety_checklist',
  'safety_checklist_admin',
  'safety_checklist_anaesthesia',
  'ot_consumables_nurse',
  'ot_intraop',
  'sterile_packs_ot',
  'sterile_packs_ot_admin',
  'sterile_packs_ward',
  'consents_ward',
  'consents_doctor',
  'blood_sources',
  'bed_matrix',
  'pending_admissions',
  'duty_roster',
    'imaging_repeats',
    'imaging_outsourced',
    'radiology_worklist',
    ...(user?.permissions.some(p => ['diagnostics.quality.view','lab.requisition.create','imaging.order.create','lab.requisition.view'].includes(p)) ? ['diagnostic_services_list'] : []),
    ...(user?.permissions.includes('diagnostics.critical.view') ? ['critical_results_bench','critical_results_verifier','critical_results_doctor','critical_results_radiology','critical_results_ward','critical_results_er'] : []),
    ...(user?.permissions.some(p => ['lab.result.verify', 'lab.result.view'].includes(p)) ? ['lab_verification'] : []),
    ...(user?.permissions.includes("clinical.encounter.view") || user?.permissions.includes("clinical.encounter.create") ? ["consultation"] : []),
    ...(user?.permissions.includes("prescription.view") || user?.permissions.includes("prescription.create") ? ["eprescription"] : []),
    ...(user?.permissions.some(p=>["lab.result.view","lab.requisition.view","lab.requisition.create","imaging.order.view","imaging.order.create"].includes(p)) ? ["lab_orders_results"] : []),
    ...(user?.permissions.includes("referral.create") ? ["external_referral"] : []),
    ...(user?.permissions.some(p=>["referral.view","referral.create"].includes(p)) ? ["referral_register"] : []),
    ...(user?.permissions.some(p=>["education.give","education.manage"].includes(p)) ? ["patient_education"] : []),
    ...(user?.permissions.some(p=>["homevisit.record","homevisit.view","msds.view"].includes(p)) ? ["home_visit_record"] : []),
    ...(user?.permissions.some(p=>["programme.view","programme.manage","programme.give"].includes(p)) ? ["patient_programmes"] : []),
    "icd_picker",
    "tariff_display",
    ...(user?.permissions.includes("finance.ar.view")
      ? ["receivables"]
      : []),
    ...(workspace === "reception" &&
    user?.permissions.includes("opd.ticket.create")
      ? ["registration"]
      : []),
    ...(user?.permissions.includes("opd.queue.view") ||
    user?.permissions.includes("opd.ticket.view")
      ? ["queue_management"]
      : []),
    ...(user?.permissions.includes("opd.ticket.view") ||
    user?.permissions.includes("opd.queue.doctor")
      ? ["refund_waiver_credit", "cash_back_prompts"]
      : []),
    ...(user?.permissions.includes("incident.report")
      ? ["report_incident"]
      : []),
    ...(user?.permissions.includes("establishment.manage")
      ? ["facility_profile"]
      : []),
    "settings",
    "my_personnel_record",
  ] : []).filter(
    (id) =>
      (!frontDeskScreens.has(id) || (!!workspace && (
        !!outline?.shared_screens.some(s => s.id === id) ||
        !!outline?.workspaces.some((w) =>
          w.screens.some((s) => s.id === id),
        )))) &&
      est?.views.screens.find((v) => v.screen_id === id)?.view !== "hidden" &&
      (id !== "imaging_quality_setup" || ["full","open_work","records"].includes(est?.views.screens.find(v=>v.screen_id===id)?.view || "")) &&
      (id !== "blood_sources" || ["full","open_work","records","setup"].includes(est?.views.screens.find(v=>v.screen_id===id)?.view || "")) &&
      (id !== "blood_request" || ["full","open_work","records","setup"].includes(est?.views.screens.find(v=>v.screen_id===id)?.view || "")) &&
      (id !== "blood_bank" || ["full","open_work","records","setup"].includes(est?.views.screens.find(v=>v.screen_id===id)?.view || "")) &&
      (id !== "blood_donors" || ["full","open_work","records","setup"].includes(est?.views.screens.find(v=>v.screen_id===id)?.view || "")) &&
      (id !== "donor_assessment" || ["full","open_work","records","setup"].includes(est?.views.screens.find(v=>v.screen_id===id)?.view || "")) &&
      (id !== "blood_collection" || ["full","open_work","records","setup"].includes(est?.views.screens.find(v=>v.screen_id===id)?.view || "")) &&
      (id !== "blood_center_lab" || ["full","open_work","records","setup"].includes(est?.views.screens.find(v=>v.screen_id===id)?.view || "")) &&
      (id !== "clinical_privileges" || ["full","open_work","records","setup"].includes(est?.views.screens.find(v=>v.screen_id===id)?.view || "")) &&
      (id !== "theatre_checklist_setup" || ["full","open_work","records","setup"].includes(est?.views.screens.find(v=>v.screen_id===id)?.view || "")) &&
      (id !== "cssd_setup" || ["full","open_work","records","setup"].includes(est?.views.screens.find(v=>v.screen_id===id)?.view || "")) &&
      (id !== "cssd_board" || ["full","open_work","records","setup"].includes(est?.views.screens.find(v=>v.screen_id===id)?.view || "")) &&
      (id !== "cssd_stock" || ["full","open_work","records","setup"].includes(est?.views.screens.find(v=>v.screen_id===id)?.view || "")) &&
      (id !== "ot_scheduling" || ["full","open_work","records","setup"].includes(est?.views.screens.find(v=>v.screen_id===id)?.view || "")) &&
      (id !== "ot_board" || ["full","open_work","records","setup"].includes(est?.views.screens.find(v=>v.screen_id===id)?.view || "")) &&
      (id !== "pre_anaesthesia_clinic" || ["full","open_work","records","setup"].includes(est?.views.screens.find(v=>v.screen_id===id)?.view || "")) &&
      (id !== "consents_anaesthesia" || ["full","open_work","records","setup"].includes(est?.views.screens.find(v=>v.screen_id===id)?.view || "")) &&
      (id !== "safety_checklist" || ["full","open_work","records","setup"].includes(est?.views.screens.find(v=>v.screen_id===id)?.view || "")) &&
      (id !== "safety_checklist_admin" || ["full","open_work","records","setup"].includes(est?.views.screens.find(v=>v.screen_id===id)?.view || "")) &&
      (id !== "safety_checklist_anaesthesia" || ["full","open_work","records","setup"].includes(est?.views.screens.find(v=>v.screen_id===id)?.view || "")) &&
      (id !== "ot_consumables_nurse" || ["full","open_work","records","setup"].includes(est?.views.screens.find(v=>v.screen_id===id)?.view || "")) &&
      (id !== "ot_intraop" || ["full","open_work","records","setup"].includes(est?.views.screens.find(v=>v.screen_id===id)?.view || "")) &&
      (id !== "sterile_packs_ot" || ["full","open_work","records","setup"].includes(est?.views.screens.find(v=>v.screen_id===id)?.view || "")) &&
      (id !== "sterile_packs_ot_admin" || ["full","open_work","records","setup"].includes(est?.views.screens.find(v=>v.screen_id===id)?.view || "")) &&
      (id !== "sterile_packs_ward" || ["full","open_work","records","setup"].includes(est?.views.screens.find(v=>v.screen_id===id)?.view || "")) &&
      (id !== "anaesthesia_record" || ["full","open_work","records","setup"].includes(est?.views.screens.find(v=>v.screen_id===id)?.view || "")) &&
      (id !== "surgical_record_surgeon" || ["full","open_work","records","setup"].includes(est?.views.screens.find(v=>v.screen_id===id)?.view || "")) &&
      (id !== "recovery_board" || ["full","open_work","records","setup"].includes(est?.views.screens.find(v=>v.screen_id===id)?.view || "")) &&
      (id !== "recovery_board_admin" || ["full","open_work","records","setup"].includes(est?.views.screens.find(v=>v.screen_id===id)?.view || "")) &&
      (id !== "recovery_board_anaesthesia" || ["full","open_work","records","setup"].includes(est?.views.screens.find(v=>v.screen_id===id)?.view || "")) &&
      (id !== "transfusion_bedside_ot" || ["full","open_work","records","setup"].includes(est?.views.screens.find(v=>v.screen_id===id)?.view || "")) &&
      (id !== "drug_recalls" || ["full","open_work","records","setup"].includes(est?.views.screens.find(v=>v.screen_id===id)?.view || "")) &&
      (id !== "diagnostic_partners" || ["full","open_work","records","setup"].includes(est?.views.screens.find(v=>v.screen_id===id)?.view || "")) &&
      (id !== "lab_admin" || ["full","open_work","records","setup"].includes(est?.views.screens.find(v=>v.screen_id===id)?.view || "")) &&
      (id !== "pharmacy_storage_log" || ["full","open_work","records","setup"].includes(est?.views.screens.find(v=>v.screen_id===id)?.view ?? "full")) &&
      (id !== "medication_safety_setup" || ["full","open_work","records","setup"].includes(est?.views.screens.find(v=>v.screen_id===id)?.view || "")) &&
      (id !== "pharmacy_admin" || ["full","open_work","records","setup"].includes(est?.views.screens.find(v=>v.screen_id===id)?.view || "")) &&
      (id !== "billing_admin" || ["full","open_work","records","setup"].includes(est?.views.screens.find(v=>v.screen_id===id)?.view || "")) &&
      (id !== "accountant_cockpit" || ["full","open_work","records","setup"].includes(est?.views.screens.find(v=>v.screen_id===id)?.view || "")) &&
      (id !== "ot_settlement" || ["full","open_work","records","setup"].includes(est?.views.screens.find(v=>v.screen_id===id)?.view || "")) &&
      (!["mar","verbal_orders_ward","verbal_orders_er","vitals_tracker","patient_education_ward","nursing_assessment","my_beds","doctor_inpatients","cost_estimates_admissions","consents_admissions","wristbands_admissions","wristbands_ward","own_medicines_ward","own_medicines_pharmacy","bed_matrix","pending_admissions","imaging_repeats","imaging_outsourced","critical_results_radiology","radiology_worklist","rx_queue","dispense","order_queries","otc","charity_override","lab_only_walkin","lab_bench","lab_send_outs","lab_verification","critical_results_bench","critical_results_verifier","critical_results_doctor","critical_results_ward","critical_results_er","consents_ward","consents_triage","er_board_doctor","er_visit_doctor","mlc_cases","mlc_cases_doctor","death_record","body_release_ward","body_release_er","patient_programmes_triage","transfusion_bedside_er"].includes(id) || ["full", "open_work", "records"].includes(est?.views.screens.find(v => v.screen_id === id)?.view || "")),
  );
  const [meetingActions, setMeetingActions] = useState<{actor:number;workspace:typeof workspace}>();
  const [outbreakReport, setOutbreakReport] = useState<{actor:number;workspace:typeof workspace}>();
  const readCommittees = !!user && workspaceReady && handbookPermits(outline,"my_committees");
  const myCommittees = useLoad(async () => ({
    actor:user?.user_id, workspace, rows:readCommittees?await listCommittees():[],
  }), [readCommittees,user?.user_id,workspace,revision]);
  const hasCommittees = !myCommittees.loading && !myCommittees.error && myCommittees.data?.actor===user?.user_id && myCommittees.data?.workspace===workspace && !!myCommittees.data?.rows.length;
  const nav = screenNavigation(legacyNav, outline, est, deliveredHelpScreens, workspaceReady).filter(id=>(id!=="report_incident" || user?.permissions.includes("incident.report"))&&(!['record_complaint_admissions','record_complaint_er','record_complaint_ward'].includes(id)||['full','open_work','records'].includes(est?.views.screens.find(s=>s.screen_id===id)?.view??'hidden'))&&(id!=='my_investigations'||!!investigations.data?.length||screen==='my_investigations')&&(id!=='my_complaint_investigations'||!!complaintInvestigations.data?.length||screen==='my_complaint_investigations')&&(id!=='my_actions'||!!ownedActions.data?.length||screen==='my_actions')&&(id!=='my_committees'||hasCommittees||screen==='my_committees'));
  const readDeficiencyCount = !!user && nav.some(isDeficiencyScreen) && canReadDeficiencies(user.permissions);
  const deficiencyOpen = useLoad(async () => ({
    actor: user?.user_id,
    workspace,
    rows: readDeficiencyCount ? await readDeficiencies({ status: "Open", mine: true, limit: deficiencyLimit }) : [],
  }), [readDeficiencyCount, user?.user_id, workspace, deficiencyRevision]);
  const deficiencyRows = deficiencyOpen.data?.actor === user?.user_id && deficiencyOpen.data?.workspace === workspace
    ? deficiencyOpen.data?.rows : undefined;
  const deficiencyCount = readDeficiencyCount && !deficiencyOpen.loading && !deficiencyOpen.error
    ? deficiencyRows?.length : undefined;
  const navigationLabel = (id: string, index: 0 | 1) => labels[id]?.[index] ?? (index === 1 ? handbookHelp[id]?.titleUr ?? id : handbookHelp[id]?.title ?? id);

  const view = est?.views.workspaces.find(
    (v) => v.workspace === workspace,
  )?.view;
  const date = meta?.hospital_timezone
    ? new Intl.DateTimeFormat("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        timeZone: meta.hospital_timezone,
      }).format(clock)
    : "";
  return (
    <div className="app">
      <a data-help="shell.navigation" href="#content" className="skip" onClick={(event) => {
        event.preventDefault();
        focusTask();
      }}>
        {t("Skip to content", "براہ راست مواد پر جائیں")}
      </a>
      <header className="topbar">
        <div className="brand">
          <span className="brand-symbol">H</span>
          <div>
            <strong>
              haspataal<span className="brand-dot">.</span>
            </strong>
            <small>{server?.hospital || "HOSPITAL TERMINAL"}</small>
          </div>
        </div>
        <div className="header-context">
          <span>
            {workspaceName
              ? ur
                ? workspaceName.label_ur
                : workspaceName.label
              : t("Shared foundation", "بنیادی نظام")}
          </span>
          <small>{date}</small>
        </div>
        <div className="header-actions">
          <span className={"connection-state " + (!connected ? "offline" : "")}>
            {connected ? <UiIcon name="statusSuccess" /> : <UiIcon name="circle" />}{" "}
            {connected
              ? user
                ? stream
                : t("Connected", "رابطہ قائم")
              : t("Offline", "رابطہ منقطع")}
          </span>
          <button
            data-help="shell.terminal"
            title={t("Terminal information", "ٹرمینل کی معلومات")}
            aria-label={t("Terminal information", "ٹرمینل کی معلومات")}
            onClick={() => setInfoOpen(true)}
          >
            <UiIcon name="info" />
          </button>
          <button
            data-help="shell.help"
            onClick={() => {
              setHelpPage(undefined);
              setHelpOpen(true);
            }}
          >
            {t("Help · F1", "مدد · F1")}
          </button>
          {user?.permissions.includes("incident.report") && (
            <button
              data-help="shell.navigation"
              onClick={() => navigate("report_incident")}
            >
              {t("Report an incident", "واقعے کی رپورٹ")}
            </button>
          )}
          {!user && server && (
            <button ref={kioskEntryButton} data-help="shell.kiosk" onClick={() => navigate(screen === "badge_station_kiosk" ? "login" : "badge_station_kiosk")}>
              {screen === "badge_station_kiosk" ? t("Sign in", "لاگ ان") : t("Badge station", "بیج اسٹیشن")}
            </button>
          )}
          {!user && server && (
            <button
              data-help="shell.settings"
              onClick={() =>
                navigate(screen === "settings" ? "login" : "settings")
              }
            >
              {t("Settings", "ترتیبات")}
            </button>
          )}
          {user && (
            <button
              data-help="shell.logout"
              className="avatar"
              onClick={() => setLogoutOpen(true)}
              title={user.display_name}
              aria-label={t(
                `Account and sign out: ${user.display_name}`,
                `اکاؤنٹ اور سائن آؤٹ: ${user.display_name}`,
              )}
            >
              {user.display_name.slice(0, 1)}
            </button>
          )}
        </div>
      </header>
      {license && ["grace", "locked"].includes(license.state) && (
        <div className="licence-banner" role="alert">
          <strong>{license.message}</strong>
          {license.days_left !== null && (
            <span><bdi>{license.days_left}</bdi> {tr("days left")}</span>
          )}
          <span>
            {license.vendor.company} · {license.vendor.phone} ·{" "}
            {license.vendor.email}
          </span>
        </div>
      )}
      {!connected && server && (
        <div className="offline-banner" role="alert">
          {t(
            "Server unreachable — retrying. Keep this window open; your unsaved input is preserved.",
            "سرور سے رابطہ نہیں — دوبارہ کوشش جاری ہے۔ ونڈو کھلی رکھیں؛ غیر محفوظ اندراج برقرار ہے۔",
          )}
        </div>
      )}
      <div className="body-layout">
        {user && !user.must_change_password && (
          <aside className="sidebar">
            <div className="staff">
              <small>{t("SIGNED IN AS", "صارف")}</small>
              <strong>{user.display_name}</strong>
              <span>{user.designation}</span>
            </div>
            <nav aria-label="Main navigation">
              {nav.map((id, idx) => {
                const prev = idx > 0 ? nav[idx - 1] : undefined;
                const groupOf = (s: string) =>
                  shellInboxNavScreens.has(s) ? "inbox" : sharedPersonalNavScreens.has(s) ? "shared" : "work";
                const divider = prev !== undefined && groupOf(prev) !== groupOf(id);
                return (
                <button
                  data-help="shell.navigation"
                  data-screen-target={id}
                  data-nav-divider={divider ? "" : undefined}
                  className={screen === id ? "active" : ""}
                  aria-current={screen === id ? "page" : undefined}
                  key={id}
                  onClick={() => navigate(id)}
                >
                  <span aria-hidden="true">{<WorkspaceIcon screen={id} />}</span>
                  {navigationLabel(id, ur ? 1 : 0)}
                  {id === "my_actions" && ownedActions.data && <b>{ownedActions.data.length===1000?"1000+":ownedActions.data.length}</b>}
                  {isDeficiencyScreen(id) && deficiencyCount !== undefined && <b aria-label={t("Open deficiencies", "کھلی کمیاں")}>{deficiencyCount === deficiencyLimit ? `${deficiencyLimit}+` : deficiencyCount}</b>}
                  {id === "notifications" && unread !== undefined && (
                    <b>{unread}</b>
                  )}
                </button>
                );
              })}
            </nav>
            <div className="sidebar-bottom">
              <button
                data-help="shell.logout"
                onClick={() => setLogoutOpen(true)}
              >
                {t("Sign out", "سائن آؤٹ")}
              </button>
            </div>
          </aside>
        )}
        <DirectoryPermissions.Provider value={user?.permissions ?? []}><main id="content" ref={taskMain} tabIndex={-1}
          data-reception-layout={workspace === "reception" && receptionLayoutScreens.has(screen) ? "" : undefined}
          data-doctor-layout={workspace === "doctor" && doctorLayoutScreens.has(screen)
            ? doctorRegisterScreens.has(screen) ? "register" : "" : undefined}
          data-pharmacy-layout={workspace === "pharmacy" && pharmacyLayoutScreens.has(screen) ? "" : undefined}
          data-admissions-layout={workspace === "admissions" && admissionsLayoutScreens.has(screen) ? "" : undefined}
          data-finance-layout={
            (workspace === "finance_cashier" && cashierLayoutScreens.has(screen)) ||
            (workspace === "finance_accountant" && screen === "accountant_cockpit") ? "" : undefined
          }
          data-ward-layout={((workspace === "ward_nurse" && wardLayoutScreens.has(screen))
            || (workspace === "head_nurse" && headNurseLayoutScreens.has(screen))
            || (workspace === "triage" && triageLayoutScreens.has(screen))
            || (workspace === "ot_nurse" && theatreNurseLayoutScreens.has(screen))
            || (workspace === "cssd" && sterileSupplyLayoutScreens.has(screen))
            || (workspace === "anaesthesia" && anaesthesiaLayoutScreens.has(screen))
            || (workspace === "ot_admin" && theatreAdminLayoutScreens.has(screen))) ? "" : undefined}
          data-emergency-register={emergencyRegisterScreens.has(screen) ? "" : undefined}
          data-laboratory-layout={((workspace === "lab_tech" && laboratoryLayoutScreens.has(screen))
            || (workspace === "lab_verifier" && verifierLayoutScreens.has(screen))
            || (workspace === "radiology" && radiologyLayoutScreens.has(screen))) ? "" : undefined}>
          <ErrorBox error={error} />
          {user && !!(ownedActions.error || investigations.error || complaintInvestigations.error) && <section className="notice" role="alert">
            <p>{t('Assigned work could not be refreshed. Counts and menu entries may be stale.','مقرر کام تازہ نہیں ہو سکا۔ تعداد یا مینو پرانا ہو سکتا ہے۔')}</p>
            <ErrorBox error={ownedActions.error || investigations.error || complaintInvestigations.error}/>
            <button data-help="shell.navigation" onClick={()=>void Promise.all([ownedActions.reload(),investigations.reload(),complaintInvestigations.reload()])}>{t('Retry assigned work','مقرر کام دوبارہ پڑھیں')}</button>
          </section>}
          {!!referenceError && user && <section className="notice" data-help="shell.navigation">
            <p>{t("Some reference lists could not be loaded. Retry to refresh them.", "بعض حوالہ جاتی فہرستیں حاصل نہیں ہو سکیں۔ تازہ کرنے کے لیے دوبارہ کوشش کریں۔")}</p>
            <ErrorBox error={referenceError} />
            <button data-help="shell.navigation" onClick={() => void refreshReferences(user.user_id, metadataEpoch.current)}>{t("Retry loading reference lists", "حوالہ جاتی فہرستیں دوبارہ حاصل کریں")}</button>
          </section>}
          {notice && (
            <p className="notice" role="status">
              {notice === "Finish or retry the pending action before leaving this screen." ? t(notice, "اس اسکرین سے جانے سے پہلے زیر التوا عمل مکمل یا اصل دوبارہ کوشش کریں۔") : notice === "Finish or retry the pending action before changing workspace." ? t(notice, "ورک اسپیس بدلنے سے پہلے زیر التوا عمل مکمل یا اصل دوبارہ کوشش کریں۔") : notice}
            </p>
          )}
          {ur && (
            <p className="translation-note">
              اردو ترجمہ مسودہ ہے؛ مقامی ماہر کا جائزہ باقی ہے۔
            </p>
          )}
          {booting ? (
            <p role="status">Opening terminal…</p>
          ) : !server ? (
            <Connection
              onConnected={async () => {
                await refreshState();
                setScreen("login");
              }}
            />
          ) : user?.must_change_password ? (
            <ChangePassword onDone={refreshState} />
          ) : !user ? (
            screen === "badge_station_kiosk" ? (
              <BadgeStationKiosk connected={connected} entryButton={kioskEntryButton} onOpenHelp={() => { setHelpPage("badge_station_kiosk"); setHelpOpen(true); }} />
            ) : screen === "settings" ? (
              <Settings
                user={null}
                prefs={prefs}
                onPrefs={refreshState}
                onFacility={() => {}}
                connected={connected}
                revision={revision}
              />
            ) : (
              <Login
                connected={connected}
                health={loginHealth}
                healthError={healthError}
                hospital={server.hospital}
                onLogin={refreshState}
              />
            )
          ) : !workspaceReady && screen !== "settings" ? (
            <section className="card" data-help="shell.navigation" aria-busy={!error}>
              <h1>{t("Preparing your workspace…", "آپ کی کام کی جگہ تیار ہو رہی ہے…")}</h1>
              <p role="status">{t("Loading your permitted tasks and hospital settings together.", "آپ کے مجاز کام اور ہسپتال کی ترتیبات ایک ساتھ حاصل کی جا رہی ہیں۔")}</p>
              {workspaceLoadingSlow && !error && <p role="status">{t("Workspace loading is taking longer than expected.", "کام کی جگہ کھلنے میں معمول سے زیادہ وقت لگ رہا ہے۔")}</p>}
              {(!!error || workspaceLoadingSlow) && <button data-help="shell.navigation" onClick={retryWorkspaceLoading}>{t("Retry loading workspace", "کام کی جگہ دوبارہ حاصل کریں")}</button>}
            </section>
          ) : (
            <>
              {view && view !== "full" && (
                <p className="notice">
                  {view === "records"
                    ? "Records only"
                    : view === "open_work"
                      ? "This service is retiring. Continue open work; no new work may start."
                      : "Service setup"}
                </p>
              )}
              {screen === "workspace_picker" && (
                <>
                  <div className="section-heading">
                    <div>
                      <span className="eyebrow">YOUR WORKSPACES</span>
                      <h1>
                        {t(
                          "Where are you working today?",
                          "آج آپ کہاں کام کر رہے ہیں؟",
                        )}
                      </h1>
                      <p className="muted">
                        {t(
                          "Choose a workspace for your next task.",
                          "اگلے کام کے لیے جگہ منتخب کریں۔",
                        )}
                      </p>
                    </div>
                  </div>
                  <div className="workspace-grid">
                    {visible.map((w, i) => (
                      <article className="workspace-card" key={w.code}>
                        <span className="workspace-number">0{i + 1}</span>
                        <h2>{ur ? w.label_ur : w.label}</h2>
                        <p>{w.description}</p>
                        <span className="badge">
                          {est?.views.workspaces.find(
                            (v) => v.workspace === w.code,
                          )?.view || "full"}
                        </span>
                        <div className="actions">
                          <button
                            data-help="workspace.open"
                            className="primary"
                            onClick={() => selectWorkspace(w.code, w.every_employee)}
                          >
                            {t("Open workspace →", "کام کی جگہ کھولیں")}
                          </button>
                          <button
                            data-help="workspace.open"
                            onClick={() => selectWorkspace(w.code, true)}
                          >
                            {t("Open in new window", "نئی ونڈو میں کھولیں")}
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                </>
              )}
              {est && nav.includes('critical_results_doctor') && <DoctorCriticalAlert key={user.user_id+':'+workspace} user={user} establishment={est} onOpen={()=>navigate('critical_results_doctor')}/>}
              {screen === 'critical_results_doctor' && est && <CriticalResultsDoctor key={user.user_id} user={user} connected={connected} stream={stream} establishment={est} timeZone={meta?.hospital_timezone}/>}
              {screen === "app_shell" && (
                <>
                  <span className="eyebrow">
                    {t("READY FOR YOUR NEXT TASK", "اگلے کام کے لیے تیار")}
                  </span>
                  <h1>
                    {workspaceName
                      ? ur
                        ? workspaceName.label_ur
                        : workspaceName.label
                      : t("Your shared workspace", "آپ کی مشترکہ کام کی جگہ")}
                  </h1>
                  <p className="lead">
                    {t(
                      "The essentials for a connected hospital team.",
                      "مربوط ہسپتال ٹیم کے لیے بنیادی سہولیات۔",
                    )}
                  </p>
                  <div className="home-grid">
                    {(() => {
                      const homeIds = nav.filter(
                        (x) => !["app_shell", "workspace_picker", "settings"].includes(x),
                      );
                      const workIds = homeIds.filter((x) => !sharedPersonalNavScreens.has(x));
                      const sharedIds = homeIds.filter((x) => sharedPersonalNavScreens.has(x));
                      const renderCard = (id: string) => (
                        <button
                          data-help="shell.navigation"
                          className="home-card"
                          onClick={() => navigate(id)}
                          key={id}
                        >
                          <span className="home-icon" aria-hidden="true">{<WorkspaceIcon screen={id} />}</span>
                          <h2>{navigationLabel(id, ur ? 1 : 0)}</h2>
                          <span>
                            {id === "notifications" && unread !== undefined
                              ? `${unread} unread`
                              : t("Open →", "کھولیں ←")}
                          </span>
                        </button>
                      );
                      return (
                        <>
                          {workIds.length > 0 && sharedIds.length > 0 && (
                            <p className="eyebrow home-section-label">
                              {t("WORKSPACE TASKS & INBOX", "کام کی جگہ کے امور اور اطلاعات")}
                            </p>
                          )}
                          {workIds.map(renderCard)}
                          {sharedIds.length > 0 && workIds.length > 0 && (
                            <p className="eyebrow home-section-label">
                              {t("SHARED HOSPITAL & STAFF TOOLS", "مشترکہ ہسپتال اور عملے کے آلات")}
                            </p>
                          )}
                          {sharedIds.map(renderCard)}
                        </>
                      );
                    })()}
                  </div>
                </>
              )}
              {screen === "settings" && (
                <Settings
                  user={user}
                  prefs={prefs}
                  onPrefs={refreshState}
                  onFacility={() => navigate("facility_profile")}
                  connected={connected}
                  revision={revision}
                />
              )}
              {screen === "notifications" && (
                <Notifications
                  timeZone={meta?.hospital_timezone}
                  revision={revision}
                  onRefresh={refreshData}
                  onRoute={route}
                />
              )}
              {screen === "approval_queue" && (
                <Approvals user={user} revision={revision} />
              )}
              {screen === "charity_approvals" && (
                <Approvals user={user} revision={revision} charity />
              )}
              {screen === "my_cash_shift" && (
                <CashShift
                  workspace={workspace || undefined}
                  user={user}
                  revision={revision}
                  timeZone={meta?.hospital_timezone}
                  currency={meta?.currency_code}
                />
              )}
              {screen === "patient_search" && (
                <PatientSearch user={user} revision={revision} timeZone={meta?.hospital_timezone} currency={meta?.currency_code} />
              )}
              {screen === "registration" && (
                <Registration user={user} revision={revision} />
              )}
              {screen === 'lab_only_walkin' && est && <LabOnlyWalkIn key={user.user_id} user={user} connected={connected} stream={stream} establishment={est} timeZone={meta?.hospital_timezone} currency={meta?.currency_code} onCashShift={nav.includes('my_cash_shift')?()=>{navigate('my_cash_shift')}:undefined}/>}
              {screen === 'imaging_quality_setup' && est && <ImagingQualitySetup key={user.user_id} user={user} establishment={est} connected={connected} stream={stream} fromFacility={imagingSetupEntry}/>}
              {screen === 'diagnostic_services_list' && <DiagnosticServicesList key={user.user_id} user={user} connected={connected} stream={stream}/>}
              {screen === 'lab_send_outs' && est && <LabSendOuts key={user.user_id} user={user} connected={connected} stream={stream} establishment={est} timeZone={meta?.hospital_timezone}/>}
              {screen === 'my_beds' && est && <MyBeds key={user.user_id} user={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone} initialAdmissionId={wardAdmissionEntry?.userId===user.user_id?wardAdmissionEntry.admissionId:undefined} availableScreens={nav} onRoute={(next,id)=>{if(nav.includes(next)&&navigate(next))setWardAdmissionEntry({userId:user.user_id,admissionId:id});}}/>}
              {screen === 'patient_education_ward' && est && <WardEducation key={user.user_id} user={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone} initialAdmissionId={wardAdmissionEntry?.userId===user.user_id?wardAdmissionEntry.admissionId:undefined} onBack={id=>{if(navigate('my_beds'))setWardAdmissionEntry({userId:user.user_id,admissionId:id});}}/>}
              {screen === 'mar' && est && <MedicationAdministration key={user.user_id} user={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone} initialAdmissionId={wardAdmissionEntry?.userId===user.user_id?wardAdmissionEntry.admissionId:undefined} onBack={id=>{if(navigate('my_beds'))setWardAdmissionEntry({userId:user.user_id,admissionId:id});}}/>}
              {screen === 'verbal_orders_ward' && est && <VerbalOrders key={user.user_id} user={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone} initialAdmissionId={wardAdmissionEntry?.userId===user.user_id?wardAdmissionEntry.admissionId:undefined} onBack={id=>{if(navigate('my_beds'))setWardAdmissionEntry({userId:user.user_id,admissionId:id});}}/>}
              {screen === 'vitals_tracker' && est && <VitalsFlowsheet key={user.user_id} user={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone} initialAdmissionId={wardAdmissionEntry?.userId===user.user_id?wardAdmissionEntry.admissionId:undefined} onBack={id=>{if(navigate('my_beds'))setWardAdmissionEntry({userId:user.user_id,admissionId:id});}}/>}
              {screen === 'nursing_assessment' && est && <NursingAssessment key={user.user_id} user={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone} initialAdmissionId={wardAdmissionEntry?.userId===user.user_id?wardAdmissionEntry.admissionId:undefined} onBack={id=>{if(navigate('my_beds'))setWardAdmissionEntry({userId:user.user_id,admissionId:id});}}/>}
              {screen === 'doctor_inpatients' && est && <DoctorInpatients key={user.user_id} user={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone} availableScreens={nav} initialAdmissionId={doctorAdmissionEntry?.userId===user.user_id?doctorAdmissionEntry.admissionId:undefined} onRoute={(next,id)=>{if(nav.includes(next)&&navigate(next)){setDoctorAdmissionEntry({userId:user.user_id,admissionId:id});if(next==='discharge_summary')setClinicalChartEntry({screen:next,id});if(next==='explain_estimate')setEstimateAdmissionEntry({userId:user.user_id,admissionId:id});}}}/>}
              {screen === 'medication_orders_doctor' && <MedicationOrdersDoctor key={user.user_id} user={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone} availableScreens={nav} onRoute={(next,id)=>{if(nav.includes(next))navigate(next);}}/>}
              {screen === 'explain_estimate' && est && <CostEstimates key={user.user_id+'explain'} screenId="explain_estimate" initialAdmissionId={estimateAdmissionEntry?.userId===user.user_id?estimateAdmissionEntry.admissionId:undefined} onAdmission={nav.includes("doctor_inpatients")?id=>{if(navigate("doctor_inpatients"))setDoctorAdmissionEntry({userId:user.user_id,admissionId:id})}:undefined} user={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone}/>}
              {screen === 'cost_estimates_billing' && est && <CostEstimates key={user.user_id+'billing'} screenId="cost_estimates_billing" user={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone}/>}
              {screen === 'cost_estimates_admissions' && est && <CostEstimates key={user.user_id} user={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone}/>}
              {screen === 'consents_admissions' && est && <ConsentsAdmissions key={user.user_id} user={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone}/>}
              {screen === 'consents_ward' && est && <ConsentsAdmissions key={user.user_id+'ward'} screenId="consents_ward" user={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone}/>}
              {screen === 'consents_doctor' && est && <ConsentsAdmissions key={user.user_id+'doctor'} screenId="consents_doctor" user={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone}/>}
              {screen === 'consents_triage' && est && <ConsentsAdmissions key={user.user_id+'triage'} screenId="consents_triage" user={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone}/>}
              {screen === 'blood_sources' && est && <BloodSources key={user.user_id} user={user} establishment={est} connected={connected} stream={stream} />}
              {screen === 'blood_request' && est && <BloodRequest key={user.user_id} user={user} establishment={est} connected={connected} stream={stream} onNavigateToConsent={() => navigate('consents_doctor')} />}
              {screen === 'blood_bank' && est && <BloodBank key={user.user_id} user={user} establishment={est} connected={connected} stream={stream} />}
              {screen === 'blood_donors' && est && <BloodDonors key={user.user_id} user={user} establishment={est} connected={connected} stream={stream} />}
              {screen === 'donor_assessment' && est && <DonorAssessment key={user.user_id} user={user} establishment={est} connected={connected} stream={stream} />}
              {screen === 'blood_collection' && est && <BloodCollection key={user.user_id} user={user} establishment={est} connected={connected} stream={stream} />}
              {screen === 'blood_center_lab' && est && <BloodCenterLab key={user.user_id} user={user} establishment={est} connected={connected} stream={stream} />}
              {screen === 'blood_center_release' && est && <BloodCenterRelease key={user.user_id} user={user} establishment={est} connected={connected} stream={stream} />}
              {screen === 'transfusion_bedside' && est && <TransfusionBedside key={user.user_id} user={user} establishment={est} connected={connected} stream={stream} />}
              {screen === 'transfusion_bedside_er' && est && <TransfusionBedsideER key={user.user_id} user={user} establishment={est} connected={connected} stream={stream} />}
              {screen === 'transfusion_bedside_ot' && est && <TransfusionBedsideOT key={user.user_id} user={user} establishment={est} connected={connected} stream={stream} />}
              {screen === 'drug_recalls' && <DrugRecalls key={user.user_id} user={user} establishment={est} connected={connected} timeZone={meta?.hospital_timezone} onNavigateScreen={(s) => navigate(s)} />}
              {screen === 'risk_dashboard' && <RiskDashboard key={user.user_id} user={user} establishment={est} connected={connected} timeZone={meta?.hospital_timezone} onNavigateScreen={(s) => navigate(s)} />}
              {screen === 'onboarding_wizard' && <OnboardingWizard key={user.user_id} initialEmployeeId={hrEmployeeEntry?.userId===user.user_id?hrEmployeeEntry.employeeId:undefined} onClearInitial={()=>setHrEmployeeEntry(undefined)} user={user} establishment={est} connected={connected} timeZone={meta?.hospital_timezone} onNavigateScreen={(s) => navigate(s)} />}
              {screen === 'it_console' && <ITConsole key={user.user_id} user={user} establishment={est} connected={connected} timeZone={meta?.hospital_timezone} onNavigateScreen={(s) => navigate(s)} />}
              {screen === 'staff_directory' && <StaffDirectory availableScreens={nav} key={user.user_id} user={user} establishment={est} connected={connected} timeZone={meta?.hospital_timezone} onNavigateScreen={(s,id)=>{if(nav.includes(s)&&navigate(s)&&id)setHrEmployeeEntry({userId:user.user_id,employeeId:id});}} />}
              {screen === 'badges' && <Badges key={user.user_id+":"+(hrEmployeeEntry?.employeeId??"")} initialEmployeeId={hrEmployeeEntry?.userId===user.user_id?hrEmployeeEntry.employeeId:undefined} user={user} establishment={est} connected={connected} timeZone={meta?.hospital_timezone} onNavigateScreen={(s) => navigate(s)} />}
              {screen === 'id_card' && <IdCard key={user.user_id+":"+(hrEmployeeEntry?.employeeId??"")} initialEmployeeId={hrEmployeeEntry?.userId===user.user_id?hrEmployeeEntry.employeeId:undefined} currentUser={user} establishment={est} permissions={user.permissions} onOpenHelp={()=>{setHelpPage("id_card");setHelpOpen(true);}} onNavigateToStaff={(id) => navigate('staff_directory')} />}
              {screen === 'duty_roster_hr' && <DutyRosterHr key={user.user_id} user={user} establishment={est} connected={connected} timeZone={meta?.hospital_timezone} onNavigateScreen={(s) => navigate(s)} />}
              {screen === 'support_roster' && <SupportRoster key={user.user_id} user={user} establishment={est} connected={connected} timeZone={meta?.hospital_timezone} onNavigateScreen={(s) => navigate(s)} />}
              {screen === 'attendance' && <Attendance lang={ur ? "ur" : "en"} key={user.user_id} user={user} establishment={est} connected={connected} userPermissions={user.permissions} />}
              {screen === 'holiday_calendar' && <HolidayCalendar lang={ur ? "ur" : "en"} key={user.user_id} user={user} establishment={est} connected={connected} userPermissions={user.permissions} />}
              {screen === 'holiday_calendar_admin' && <HolidayCalendarAdmin lang={ur ? "ur" : "en"} key={user.user_id} user={user} establishment={est} connected={connected} userPermissions={user.permissions} />}
              {screen === 'leave_approvals' && <LeaveApprovals lang={ur ? "ur" : "en"} key={user.user_id} user={user} establishment={est} connected={connected} userPermissions={user.permissions} />}
              {screen === 'self_service' && <SelfService key={user.user_id} lang={prefs.language} user={user} establishment={est} connected={connected} userPermissions={user.permissions} />}
              {screen === 'payroll' && <Payroll key={user.user_id} user={user} establishment={est} connected={connected} userPermissions={user.permissions} currentUserRole={user.roles?.[0]} />}
              {screen === 'ops_console' && <OpsConsole key={user.user_id} user={user} establishment={est} connected={connected} userPermissions={user.permissions} currentUserRole={user.roles?.[0]} />}
              {screen === "waste_log_ops" && <WasteLog key={user.user_id} user={user} establishment={est} connected={connected} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {screen==='complaints_register'&&<ComplaintRegister key={user.user_id} user={user} revision={revision} connected={connected} readOnly={['records','setup','hidden'].includes(est?.views.screens.find(s=>s.screen_id===screen)?.view??'full')} timeZone={meta?.hospital_timezone} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {screen==='complaint_appeals'&&<ComplaintAppeals key={user.user_id} user={user} revision={revision} connected={connected} readOnly={['records','setup','hidden'].includes(est?.views.screens.find(s=>s.screen_id===screen)?.view??'full')} timeZone={meta?.hospital_timezone} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {screen==='incident_register'&&<IncidentRegister onOpenAdr={handbookPermits(outline,"adr_report") && !est?.views.screens.some(v=>v.screen_id==="adr_report" && v.view==="hidden") ? incident=>{if(navigate("adr_report"))setAdrEntry({userId:user.user_id,incidentId:incident.incident_id,drugId:incident.drug_id});} : undefined} key={user.user_id} user={user} revision={revision} connected={connected} readOnly={['records','setup','hidden'].includes(est?.views.screens.find(s=>s.screen_id===screen)?.view??'full')} timeZone={meta?.hospital_timezone} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {screen==='incident_statistics'&&<IncidentStatistics key={user.user_id} user={user} revision={revision} connected={connected} readOnly={['records','setup','hidden'].includes(est?.views.screens.find(s=>s.screen_id===screen)?.view??'full')} timeZone={meta?.hospital_timezone} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {screen==='incident_statistics_owner'&&<IncidentStatistics screenId="incident_statistics_owner" key={user.user_id} user={user} revision={revision} connected={connected} readOnly={['records','setup','hidden'].includes(est?.views.screens.find(s=>s.screen_id===screen)?.view??'full')} timeZone={meta?.hospital_timezone} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {screen==='incident_screening'&&<IncidentScreening key={user.user_id} user={user} revision={revision} connected={connected} readOnly={['records','setup','hidden'].includes(est?.views.screens.find(s=>s.screen_id===screen)?.view??'full')} timeZone={meta?.hospital_timezone} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {screen==='action_register'&&<ActionRegister key={user.user_id} initialSource={meetingActions?.actor===user.user_id && meetingActions?.workspace===workspace?'Meeting':undefined} user={user} revision={revision} connected={connected} readOnly={['records','setup','hidden'].includes(est?.views.screens.find(s=>s.screen_id===screen)?.view??'full')} timeZone={meta?.hospital_timezone} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {screen==='qa_rounds'&&<QaRounds noNewWork={(est?.views.screens.find(s=>s.screen_id===screen)?.view??'full')!=='full'} key={user.user_id} user={user} revision={revision} connected={connected} readOnly={['records','setup','hidden'].includes(est?.views.screens.find(s=>s.screen_id===screen)?.view??'full')} timeZone={meta?.hospital_timezone} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {screen==='qa_rounds_owner'&&<QaRounds screenId="qa_rounds_owner" noNewWork={(est?.views.screens.find(s=>s.screen_id===screen)?.view??'full')!=='full'} key={user.user_id} user={user} revision={revision} connected={connected} readOnly={['records','setup','hidden'].includes(est?.views.screens.find(s=>s.screen_id===screen)?.view??'full')} timeZone={meta?.hospital_timezone} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {screen==='record_feedback_reception'&&<RecordFeedback noNewWork={(est?.views.screens.find(s=>s.screen_id===screen)?.view??'full')!=='full'} key={user.user_id} user={user} connected={connected} readOnly={['records','setup','hidden'].includes(est?.views.screens.find(s=>s.screen_id===screen)?.view??'full')} timeZone={meta?.hospital_timezone} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {screen==='patient_feedback'&&<PatientFeedback revision={revision} noNewWork={(est?.views.screens.find(s=>s.screen_id===screen)?.view??'full')!=='full'} key={user.user_id} user={user} connected={connected} readOnly={['records','setup','hidden'].includes(est?.views.screens.find(s=>s.screen_id===screen)?.view??'full')} timeZone={meta?.hospital_timezone} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {(screen === 'record_review_worklist_doctor' || screen === 'record_review_worklist_nursing') && <RecordReviewWorklist key={`${user.user_id}:${screen}`} screenId={screen} revision={revision} user={user} connected={connected} readOnly={['records','hidden'].includes(est?.views.screens.find(s=>s.screen_id===screen)?.view??'full')} timeZone={meta?.hospital_timezone} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {isDeficiencyScreen(screen) && nav.includes(screen) && <RecordDeficiencies key={`${user.user_id}:${screen}`} screenId={screen} user={user} connected={connected} stream={stream} revision={deficiencyRevision} openList={{...deficiencyOpen,data:deficiencyRows}} readOnly={['records','hidden','setup'].includes(est?.views.screens.find(s=>s.screen_id===screen)?.view??'full')} timeZone={meta?.hospital_timezone} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {screen === 'record_review_cycles' && <RecordReviewCycles key={user.user_id} user={user} connected={connected} revision={revision} readOnly={['records','hidden'].includes(est?.views.screens.find(s=>s.screen_id===screen)?.view??'full')} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {screen === 'record_review_report' && <RecordReviewReport key={user.user_id} screenId={screen} user={user} connected={connected} revision={revision} readOnly={['records','hidden','setup'].includes(est?.views.screens.find(s=>s.screen_id===screen)?.view??'full')} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {screen === 'record_review_overview' && <RecordReviewOverview key={user.user_id} user={user} connected={connected} revision={revision} readOnly={['records','hidden','setup'].includes(est?.views.screens.find(s=>s.screen_id===screen)?.view??'full')} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {(screen === 'mortality_review' || screen === 'death_register') && <MortalityRegister key={`${user.user_id}:${screen}`} screenId={screen} user={user} connected={connected} timeZone={meta?.hospital_timezone} readOnly={['records','hidden','setup'].includes(est?.views.screens.find(s=>s.screen_id===screen)?.view??'full')} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {(screen === 'mlc_register' || screen === 'mlc_register_quality') && <MedicoLegalRegister key={`${user.user_id}:${screen}`} screenId={screen} user={user} connected={connected} timeZone={meta?.hospital_timezone} revision={revision} readOnly={['records','hidden','setup'].includes(est?.views.screens.find(s=>s.screen_id===screen)?.view??'full')} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {screen === 'icd_code_lists' && <IcdCodeLists key={user.user_id} user={user} connected={connected} revision={revision} readOnly={['records','hidden'].includes(est?.views.screens.find(s=>s.screen_id===screen)?.view??'full')} openSettings={nav.includes('it_console') ? ()=>navigate('it_console') : undefined} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {(screen === 'disease_statistics' || screen === 'disease_statistics_owner') && <DiseaseStatistics key={`${user.user_id}:${screen}`} screenId={screen} timeZone={meta?.hospital_timezone} revision={revision} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {screen === 'er_register' && <EmergencyRegister key={user.user_id} user={user} view={est?.views.screens.find(s=>s.screen_id===screen)?.view} timeZone={meta?.hospital_timezone} revision={revision} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {(screen === 'er_statistics' || screen === 'er_statistics_owner') && <EmergencyStatistics key={`${user.user_id}:${screen}`} screenId={screen} user={user} view={est?.views.screens.find(s=>s.screen_id===screen)?.view} timeZone={meta?.hospital_timezone} revision={revision} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {(screen === 'lab_quality' || screen === 'radiology_quality' || screen === 'diagnostics_quality' || screen === 'owner_diagnostics') && <DiagnosticsQuality key={`${user.user_id}:${screen}`} screenId={screen} user={user} connected={connected} combined={prefs.pdf_download==="Combined"} view={est?.views.screens.find(s=>s.screen_id===screen)?.view} timeZone={meta?.hospital_timezone} revision={revision} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {screen === 'diagnostic_correlation' && <DiagnosticCorrelation key={user.user_id} user={user} connected={connected} view={est?.views.screens.find(s=>s.screen_id===screen)?.view} timeZone={meta?.hospital_timezone} revision={revision} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {(screen === "report_infection_doctor" || screen === "report_infection_ward" || screen === "infection_cases") && <InfectionCases key={user.user_id+":"+screen} screenId={screen} user={user} connected={connected} view={est?.views.screens.find(s=>s.screen_id===screen)?.view} timeZone={meta?.hospital_timezone} revision={revision} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}} onIncident={nav.includes("report_incident")?()=>{if(navigate("report_incident"))setOutbreakReport({actor:user.user_id,workspace});}:undefined}/>}
              {screen === "ssi_surveillance" && <SsiSurveillance key={user.user_id} user={user} connected={connected} view={est?.views.screens.find(s=>s.screen_id===screen)?.view} timeZone={meta?.hospital_timezone} revision={revision} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {screen === "ipc_audits" && <IpcAudits key={user.user_id} user={user} connected={connected} timeZone={meta?.hospital_timezone} revision={revision} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {screen === "waste_log" && <WasteLog key={user.user_id+":"+screen} screenId={screen} user={user} establishment={est} connected={connected} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {(screen === "infection_statistics_ipc" || screen === "infection_statistics" || screen === "infection_statistics_owner") && <InfectionStatistics key={user.user_id+":"+screen} screenId={screen} user={user} connected={connected} timeZone={meta?.hospital_timezone} revision={revision} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}} onFollowup={nav.includes("ssi_surveillance")?()=>{navigate("ssi_surveillance");}:undefined} onActions={nav.includes("action_register")?()=>{navigate("action_register");}:undefined}/>}
              {isPersonnelReviewScreen(screen) && nav.includes(screen) && <PersonnelReview
                key={user.user_id + ":" + screen} screenId={screen} revision={revision} user={user} connected={connected}
                onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {screen === "my_personnel_record" && <MyPersonnelRecord
                key={user.user_id + ":" + screen} revision={revision} user={user} connected={connected}
                onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {screen === "equipment_write_off" && <EquipmentWriteOff
                key={user.user_id + ":" + screen} revision={revision} user={user} connected={connected}
                onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {screen === "equipment_requisitions" && <EquipmentRequisitions
                key={user.user_id + ":" + screen} revision={revision} user={user} connected={connected}
                onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {screen === "msds_authorized_personnel" && <MsdsAuthorizedPersonnel
                key={user.user_id + ":" + screen} revision={revision} user={user} connected={connected}
                onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {(screen === "msds_readiness" || screen === "msds_readiness_owner") && <MsdsReadiness
                key={user.user_id + ":" + screen} screenId={screen} revision={revision} user={user} connected={connected}
                onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {(screen === "msds_inspection_pack" || screen === "msds_inspection_pack_owner" || screen === "msds_inspection_pack_inspector") && <MsdsInspectionPack
                key={user.user_id + ":" + screen} screenId={screen} revision={revision} user={user} connected={connected}
                combined={prefs.pdf_download === "Combined"}
                onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {(screen === "phc_cpsa_documents" || screen === "phc_cpsa_documents_owner" || screen === "phc_cpsa_documents_inspector") && <PhcCpsaDocuments
                key={user.user_id + ":" + screen} screenId={screen} revision={revision} user={user} connected={connected}
                combined={prefs.pdf_download === "Combined"}
                onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {screen === "phc_inspector_accounts" && <PhcInspectorAccounts
                key={user.user_id + ":" + screen} revision={revision} user={user} connected={connected}
                onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {screen === "inspection_home" && <InspectionHome
                key={user.user_id + ":" + screen} revision={revision} user={user} connected={connected}
                onNavigate={(target) => navigate(target)}
                onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {screen === "interview_practice" && <InterviewPractice
                key={user.user_id + ":" + screen} revision={revision} user={user} connected={connected}
                onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {screen === "mock_interviews" && <MockInterviews
                key={user.user_id + ":" + screen} revision={revision} user={user} connected={connected}
                onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {screen === "interview_bank" && <InterviewBank
                key={user.user_id + ":" + screen} revision={revision} user={user} connected={connected}
                onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {(screen === "interview_readiness" || screen === "interview_readiness_owner") && <InterviewReadiness
                key={user.user_id + ":" + screen} screenId={screen} revision={revision} user={user} connected={connected}
                onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {screen === "treating_doctors" && <TreatingDoctors
                key={user.user_id + ":" + screen} revision={revision} user={user} connected={connected}
                onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {(screen === "orientation_job_descriptions" || screen === "staff_training_hr") && <HrPersonnel
                key={user.user_id + ":" + screen} screenId={screen} revision={revision} connected={connected}
                canManage={user.permissions.includes("personnel.manage")}
                canRecordSession={user.permissions.includes("personnel.training.record")}
                onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {screen === "staff_training_ipc" && <IpcStaffTraining key={user.user_id} user={user} connected={connected} timeZone={meta?.hospital_timezone} revision={revision} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {screen === "quality_indicator_targets" && <IndicatorTargets key={user.user_id} user={user} connected={connected} timeZone={meta?.hospital_timezone} revision={revision} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {(screen === "quality_indicators" || screen === "quality_indicators_owner") && <QualityIndicators key={user.user_id+":"+screen} screenId={screen} user={user} connected={connected} timeZone={meta?.hospital_timezone} revision={revision} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {(screen === "my_committees" || screen === "committees_quality" || screen === "committees_ipc" || screen === "committees_owner") && <Committees key={user.user_id+":"+screen} screenId={screen} user={user} connected={connected} timeZone={meta?.hospital_timezone} revision={revision} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}} onActions={nav.includes("action_register")?()=>{if(navigate("action_register"))setMeetingActions({actor:user.user_id,workspace});}:undefined}/>}
              {screen === 'medication_statistics' && <MedicationStatistics key={user.user_id} user={user} connected={connected} timeZone={meta?.hospital_timezone} revision={revision} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {screen === 'estimate_statistics' && <EstimateStatistics key={user.user_id} user={user} connected={connected} combined={prefs.pdf_download==="Combined"} timeZone={meta?.hospital_timezone} revision={revision} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {(screen === 'surgical_statistics' || screen === 'surgical_statistics_owner') && <SurgicalStatistics key={`${user.user_id}:${screen}`} screenId={screen} user={user} connected={connected} view={est?.views.screens.find(s=>s.screen_id===screen)?.view} timeZone={meta?.hospital_timezone} revision={revision} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {(screen === 'consent_register' || screen === 'consent_register_owner') && <ConsentRegister key={`${user.user_id}:${screen}`} screenId={screen} revision={revision} user={user} connected={connected} timeZone={meta?.hospital_timezone} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {screen === 'consent_policy_setup' && <ConsentPolicySetup key={user.user_id} user={user} connected={connected} revision={revision} readOnly={['records','hidden'].includes(est?.views.screens.find(s=>s.screen_id===screen)?.view??'full')} openSettings={()=>navigate('settings')} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {screen==='labour_register_columns'&&<LabourRegisterColumns view={est?.views.screens.find(s=>s.screen_id===screen)?.view} fromSetup={facilitySetupEntry===screen} revision={revision} noNewWork={(est?.views.screens.find(s=>s.screen_id===screen)?.view??'full')!=='full'} key={user.user_id} user={user} connected={connected} readOnly={['records','setup','hidden'].includes(est?.views.screens.find(s=>s.screen_id===screen)?.view??'full')} timeZone={meta?.hospital_timezone} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {screen==='obstetric_register'&&<ObstetricRegister view={est?.views.screens.find(s=>s.screen_id===screen)?.view} revision={revision} noNewWork={(est?.views.screens.find(s=>s.screen_id===screen)?.view??'full')!=='full'} key={user.user_id} user={user} connected={connected} readOnly={['records','setup','hidden'].includes(est?.views.screens.find(s=>s.screen_id===screen)?.view??'full')} timeZone={meta?.hospital_timezone} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {screen==='blood_center_registers'&&<BloodCenterRegisters view={est?.views.screens.find(s=>s.screen_id===screen)?.view} revision={revision} noNewWork={(est?.views.screens.find(s=>s.screen_id===screen)?.view??'full')!=='full'} key={user.user_id} user={user} connected={connected} readOnly={['records','setup','hidden'].includes(est?.views.screens.find(s=>s.screen_id===screen)?.view??'full')} timeZone={meta?.hospital_timezone} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {screen==='blood_registers'&&<BloodRegisters view={est?.views.screens.find(s=>s.screen_id===screen)?.view} revision={revision} noNewWork={(est?.views.screens.find(s=>s.screen_id===screen)?.view??'full')!=='full'} key={user.user_id} user={user} connected={connected} readOnly={['records','setup','hidden'].includes(est?.views.screens.find(s=>s.screen_id===screen)?.view??'full')} timeZone={meta?.hospital_timezone} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {screen==='adr_report'&&<AdrReport entry={adrEntry?.userId===user.user_id ? adrEntry : undefined} revision={revision} noNewWork={(est?.views.screens.find(s=>s.screen_id===screen)?.view??'full')!=='full'} key={adrEntry?.userId===user.user_id ? adrEntry.incidentId : "adr-list"} user={user} connected={connected} readOnly={['records','setup','hidden'].includes(est?.views.screens.find(s=>s.screen_id===screen)?.view??'full')} timeZone={meta?.hospital_timezone} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {screen==='preventive_programmes_setup'&&<PreventiveProgrammes view={est?.views.screens.find(s=>s.screen_id===screen)?.view} fromSetup={facilitySetupEntry===screen} openFacility={()=>navigate('facility_profile')} revision={revision} noNewWork={(est?.views.screens.find(s=>s.screen_id===screen)?.view??'full')!=='full'} key={user.user_id} user={user} connected={connected} readOnly={['records','setup','hidden'].includes(est?.views.screens.find(s=>s.screen_id===screen)?.view??'full')} timeZone={meta?.hospital_timezone} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {screen==='home_visit_register'&&<HomeVisitRegister view={est?.views.screens.find(s=>s.screen_id===screen)?.view} revision={revision} noNewWork={(est?.views.screens.find(s=>s.screen_id===screen)?.view??'full')!=='full'} key={user.user_id} user={user} connected={connected} readOnly={['records','setup','hidden'].includes(est?.views.screens.find(s=>s.screen_id===screen)?.view??'full')} timeZone={meta?.hospital_timezone} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {screen==='home_visit_policy'&&<HomeVisitPolicy openFacility={()=>navigate('facility_profile')} revision={revision} noNewWork={(est?.views.screens.find(s=>s.screen_id===screen)?.view??'full')!=='full'} key={user.user_id} user={user} connected={connected} readOnly={['records','setup','hidden'].includes(est?.views.screens.find(s=>s.screen_id===screen)?.view??'full')} timeZone={meta?.hospital_timezone} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {screen==='education_materials'&&<EducationMaterials revision={revision} noNewWork={(est?.views.screens.find(s=>s.screen_id===screen)?.view??'full')!=='full'} key={user.user_id} user={user} connected={connected} readOnly={['records','setup','hidden'].includes(est?.views.screens.find(s=>s.screen_id===screen)?.view??'full')} timeZone={meta?.hospital_timezone} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {screen==='incident_register_owner'&&<IncidentRegister screenId="incident_register_owner" key={user.user_id} user={user} revision={revision} connected={connected} readOnly={['records','setup','hidden'].includes(est?.views.screens.find(s=>s.screen_id===screen)?.view??'full')} timeZone={meta?.hospital_timezone} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {screen==='incident_types'&&<IncidentTypes key={user.user_id} user={user} revision={revision} connected={connected} readOnly={['records','setup','hidden'].includes(est?.views.screens.find(s=>s.screen_id===screen)?.view??'full')} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {['complaint_statistics','complaint_statistics_owner'].includes(screen)&&<ComplaintStatistics screenId={screen as 'complaint_statistics'|'complaint_statistics_owner'} key={user.user_id} user={user} revision={revision} connected={connected} readOnly={['records','setup','hidden'].includes(est?.views.screens.find(s=>s.screen_id===screen)?.view??'full')} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {['record_complaint_reception','record_complaint_admissions','record_complaint_er','record_complaint_ward'].includes(screen)&&<ComplaintIntake key={user.user_id+screen} screenId={screen as ComplaintDesk} user={user} revision={revision} connected={connected} readOnly={['records','setup','hidden'].includes(est?.views.screens.find(s=>s.screen_id===screen)?.view??'full')} noNewWork={(est?.views.screens.find(s=>s.screen_id===screen)?.view??'full')!=='full'} timeZone={meta?.hospital_timezone} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {screen === 'my_actions'&&<MyActions key={user.user_id} initialAction={actionEntry} onChanged={()=>void ownedActions.reload()} user={user} revision={revision} connected={connected} readOnly={['records','setup','hidden'].includes(est?.views.screens.find(s=>s.screen_id==='my_actions')?.view??'full')} timeZone={meta?.hospital_timezone} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {screen === 'my_complaint_investigations'&&<MyComplaintInvestigations key={user.user_id} user={user} revision={revision} connected={connected} readOnly={['records','setup','hidden'].includes(est?.views.screens.find(s=>s.screen_id==='my_complaint_investigations')?.view??'full')} timeZone={meta?.hospital_timezone} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {screen === 'my_investigations'&&<MyInvestigations key={user.user_id} user={user} revision={revision} connected={connected} readOnly={['records','setup','hidden'].includes(est?.views.screens.find(s=>s.screen_id==='my_investigations')?.view??'full')} timeZone={meta?.hospital_timezone} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {(screen === "mock_drills_ops" || screen === "mock_drills_quality") && <MockDrills key={user.user_id + screen} screenId={screen} user={user} establishment={est} connected={connected} timeZone={meta?.hospital_timezone} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {(screen === "compliance_register_ops" || screen === "compliance_register_quality") && <ComplianceRegister key={user.user_id + screen} screenId={screen} user={user} establishment={est} connected={connected} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {(screen === "equipment_maintenance" || screen === "equipment_maintenance_ops") && <EquipmentMaintenance key={user.user_id + screen} screenId={screen} timeZone={meta?.hospital_timezone} user={user} establishment={est} connected={connected} lang={prefs.language === "ur" ? "ur" : "en"} onOpenHelp={()=>{setHelpPage(screen);setHelpOpen(true);}}/>}
              {screen === 'badge_station_kiosk' && <BadgeStationKiosk connected={connected} onOpenHelp={() => { setHelpPage('badge_station_kiosk'); setHelpOpen(true); }} />}
              {screen === 'owner_dashboard' && <OwnerDashboard key={user.user_id} user={user} establishment={est} connected={connected} timeZone={meta?.hospital_timezone} onNavigateScreen={(s) => navigate(s)} />}
              {screen === 'diagnostic_partners' && <DiagnosticPartners key={user.user_id} user={user} establishment={est} connected={connected} timeZone={meta?.hospital_timezone} onNavigateScreen={(s) => navigate(s)} />}
              {screen === 'lab_admin' && <LabAdmin key={user.user_id} user={user} establishment={est} connected={connected} timeZone={meta?.hospital_timezone} onNavigateScreen={(s) => navigate(s)} />}
              {screen === 'pharmacy_storage_log' && <PharmacyStorageLog key={user.user_id} user={user} establishment={est} connected={connected} timeZone={meta?.hospital_timezone} onNavigateScreen={(s) => navigate(s)} />}
              {screen === 'medication_safety_setup' && <MedicationSafetySetup key={user.user_id} user={user} establishment={est} connected={connected} timeZone={meta?.hospital_timezone} onNavigateScreen={(s) => navigate(s)} />}
              {screen === 'pharmacy_admin' && <PharmacyAdmin key={user.user_id} user={user} establishment={est} connected={connected} timeZone={meta?.hospital_timezone} onNavigateScreen={(s) => navigate(s)} />}
              {screen === 'billing_admin' && <BillingAdmin key={user.user_id} user={user} establishment={est} connected={connected} timeZone={meta?.hospital_timezone} onNavigateScreen={(s) => navigate(s)} />}
              {screen === 'accountant_cockpit' && <AccountantCockpit key={user.user_id} user={user} establishment={est} connected={connected} timeZone={meta?.hospital_timezone} onNavigateScreen={(s) => navigate(s)} />}
              {screen === 'ot_settlement' && <OtSettlement key={user.user_id} currentUser={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone} onNavigateScreen={(s) => navigate(s)} />}
              {screen === 'clinical_privileges' && <ClinicalPrivileges key={user.user_id} user={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone} onNavigateScreen={(s) => navigate(s)} />}
              {screen === 'theatre_checklist_setup' && <TheatreChecklistSetup key={user.user_id} user={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone} onNavigateScreen={(s) => navigate(s)} />}
              {screen === 'cssd_setup' && <CSSDSetup key={user.user_id} currentUser={user} establishment={est} onNavigate={(s) => navigate(s)} />}
              {screen === 'cssd_board' && <CSSDBoard key={user.user_id} currentUser={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone} onNavigate={(s) => navigate(s)} />}
              {screen === 'cssd_stock' && <CSSDStock key={user.user_id} currentUser={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone} onNavigate={(s) => navigate(s)} />}
              {screen === 'ot_scheduling' && <OTScheduling key={user.user_id} currentUser={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone} onNavigate={(s) => navigate(s)} />}
              {screen === 'ot_board' && <OTBoard key={user.user_id} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone} onNavigate={nav.includes('ot_scheduling') ? navigate : undefined} />}
              {screen === 'pre_anaesthesia_clinic' && <PreAnaesthesiaClinic key={user.user_id} currentUser={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone} onNavigate={(s) => navigate(s)} />}
              {screen === 'consents_anaesthesia' && <ConsentsAnaesthesia key={user.user_id} currentUser={user} establishment={est} connected={connected} timeZone={meta?.hospital_timezone} onNavigate={(s) => navigate(s)} />}
              {screen === 'safety_checklist' && <SafetyChecklist key={user.user_id} currentUser={user} establishment={est} connected={connected} timeZone={meta?.hospital_timezone} onNavigate={(s) => navigate(s)} />}
              {screen === 'safety_checklist_admin' && <SafetyChecklist screenId="safety_checklist_admin" key={user.user_id} currentUser={user} establishment={est} connected={connected} timeZone={meta?.hospital_timezone} onNavigate={(s) => navigate(s)} />}
              {screen === 'safety_checklist_anaesthesia' && <SafetyChecklist screenId="safety_checklist_anaesthesia" key={user.user_id} currentUser={user} establishment={est} connected={connected} timeZone={meta?.hospital_timezone} onNavigate={(s) => navigate(s)} />}
              {screen === 'ot_consumables_nurse' && <OTConsumablesNurse key={user.user_id} currentUser={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone} onNavigate={(s) => navigate(s)} />}
              {screen === 'ot_intraop' && <OTIntraop key={user.user_id} currentUser={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone} onNavigate={(s) => navigate(s)} />}
              {screen === 'sterile_packs_ot' && <SterilePacksOT key={user.user_id} currentUser={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone} onNavigate={(s) => navigate(s)} />}
              {screen === 'sterile_packs_ot_admin' && <SterilePacksOT screenId="sterile_packs_ot_admin" key={user.user_id} currentUser={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone} onNavigate={(s) => navigate(s)} />}
              {screen === 'sterile_packs_ward' && <SterilePacksWard key={user.user_id} currentUser={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone} onNavigate={(s) => navigate(s)} />}
              {screen === 'anaesthesia_record' && <AnaesthesiaRecord key={user.user_id} currentUser={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone} onNavigate={(s) => navigate(s)} />}
              {screen === 'surgical_record_surgeon' && <SurgicalRecordSurgeon key={user.user_id} currentUser={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone} onNavigate={(s) => navigate(s)} />}
              {screen === 'recovery_board' && <RecoveryBoard key={user.user_id} currentUser={user} establishment={est} connected={connected} timeZone={meta?.hospital_timezone} onNavigate={(s) => navigate(s)} />}
              {screen === 'recovery_board_admin' && <RecoveryBoard screenId="recovery_board_admin" key={user.user_id} currentUser={user} establishment={est} connected={connected} timeZone={meta?.hospital_timezone} onNavigate={(s) => navigate(s)} />}
              {screen === 'recovery_board_anaesthesia' && <RecoveryBoard screenId="recovery_board_anaesthesia" key={user.user_id} currentUser={user} establishment={est} connected={connected} timeZone={meta?.hospital_timezone} onNavigate={(s) => navigate(s)} />}
              {screen === 'maternity_policy' && est && <MaternityPolicy key={user.user_id} user={user} establishment={est} connected={connected} stream={stream} />}
              {screen === 'obstetric_assessment' && est && <ObstetricAssessment key={user.user_id} user={user} establishment={est} connected={connected} stream={stream} />}
              {screen === 'newborn_registration' && est && <NewbornRegistration key={user.user_id} user={user} establishment={est} connected={connected} stream={stream} onNavigateScreen={navigate} />}
              {screen === 'labour_register' && est && <LabourRegister key={user.user_id} user={user} establishment={est} connected={connected} stream={stream} onNavigateScreen={navigate} />}
              {screen === 'medication_safety_ward' && est && <MedicationSafetyWard key={user.user_id} user={user} establishment={est} connected={connected} stream={stream} onNavigateScreen={navigate} />}
              {screen === 'ward_transfer' && est && <WardTransfer key={user.user_id} user={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone} onNavigateScreen={(s) => navigate(s)} />}
              {screen === 'ward_transfer_head_nurse' && est && <WardTransferHeadNurse key={user.user_id} user={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone} onNavigateScreen={(s) => navigate(s)} />}
              {screen === 'ward_indent' && est && <WardIndent key={user.user_id} user={user} establishment={est} connected={connected} timeZone={meta?.hospital_timezone} onNavigateScreen={(s) => navigate(s)} />}
              {screen === 'discharge_summary' && est && <DischargeSummary key={clinicalChartEntry?.id ?? user.user_id} initialAdmissionId={clinicalChartEntry?.screen===screen?clinicalChartEntry.id:undefined} onBack={()=>navigate("doctor_inpatients")} user={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone} onNavigateScreen={(s) => navigate(s)} />}
              {screen === 'triage_scale' && est && <TriageScale key={user.user_id} user={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone} onNavigateScreen={(s) => navigate(s)} />}
              {screen === 'er_board' && est && <ERBoard key={user.user_id} user={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone} onNavigateScreen={(s,id)=>{if(nav.includes(s)&&navigate(s)&&id)setClinicalChartEntry({screen:s,id});}} />}
              {screen === 'er_board_doctor' && est && <ERBoardDoctor key={user.user_id} user={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone} onNavigateScreen={(s,id)=>{if(nav.includes(s)&&navigate(s)&&id)setClinicalChartEntry({screen:s,id});}} />}
              {screen === 'er_visit' && est && <ERVisit key={clinicalChartEntry?.id ?? user.user_id} initialVisitId={clinicalChartEntry?.screen===screen?clinicalChartEntry.id:undefined} user={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone} onNavigateScreen={(s) => navigate(s)} onBack={() => navigate('er_board')} />}
              {screen === 'er_visit_doctor' && est && <ERVisitDoctor key={clinicalChartEntry?.id ?? user.user_id} initialVisitId={clinicalChartEntry?.screen===screen?clinicalChartEntry.id:undefined} user={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone} onNavigateScreen={(s) => navigate(s)} onBack={() => navigate('er_board_doctor')} />}
              {screen === 'mlc_cases' && est && <MLCCases key={user.user_id} user={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone} onNavigateScreen={(s) => navigate(s)} onBack={() => navigate('er_board')} />}
              {screen === 'mlc_cases_doctor' && est && <MLCCasesDoctor key={user.user_id} user={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone} onNavigateScreen={(s) => navigate(s)} onBack={() => navigate('er_board_doctor')} />}
              {screen === 'death_record' && est && <DeathRecord key={user.user_id} user={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone} onNavigateScreen={(s) => navigate(s)} onBack={() => navigate('er_board_doctor')} />}
              {screen === 'body_release_ward' && est && <BodyReleaseWard key={user.user_id} user={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone} onNavigateScreen={(s) => navigate(s)} onBack={() => navigate('my_beds')} />}
              {screen === 'body_release_er' && est && <BodyReleaseER key={user.user_id} user={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone} onNavigateScreen={(s) => navigate(s)} onBack={() => navigate('er_board')} />}
              {screen === 'code_red' && est && <CodeRed key={user.user_id} user={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone} onNavigateScreen={(s) => navigate(s)} onBack={() => navigate('er_board')} />}
              {screen === 'trauma_merge' && est && <TraumaMerge key={user.user_id} user={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone} onNavigateScreen={(s) => navigate(s)} onBack={() => navigate('er_board')} />}
              {screen === 'wristbands_admissions' && est && <Wristbands key={user.user_id} user={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone}/>}
              {screen === 'wristbands_ward' && est && <Wristbands screenId="wristbands_ward" key={user.user_id} user={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone}/>}
              {screen === 'wristbands_er' && est && <Wristbands screenId="wristbands_er" key={user.user_id} user={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone}/>}
              {screen === 'verbal_orders_er' && est && <VerbalOrders screenId="verbal_orders_er" key={user.user_id} user={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone} onNavigateScreen={(s) => navigate(s)}/>}
              {screen === 'own_medicines_ward' && est && <OwnMedicinesWard key={user.user_id} user={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone} initialAdmissionId={wardAdmissionEntry?.userId===user.user_id?wardAdmissionEntry.admissionId:undefined} onBack={id=>{if(navigate('my_beds'))setWardAdmissionEntry({userId:user.user_id,admissionId:id});}}/>}
              {screen === 'own_medicines_pharmacy' && est && <OwnMedicinesPharmacy key={user.user_id} user={user} connected={connected} stream={stream} establishment={est} timeZone={meta?.hospital_timezone}/>}
              {screen === 'bed_matrix' && est && <BedMatrix key={user.user_id} user={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone} onAdmission={nav.includes("pending_admissions")?id=>{if(navigate("pending_admissions"))setBedAdmissionEntry({userId:user.user_id,admissionId:id})}:undefined}/>}
              {screen === 'pending_admissions' && est && <PendingAdmissions key={user.user_id} user={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone} currency={meta?.currency_code} initialAdmissionId={bedAdmissionEntry?.userId===user.user_id?bedAdmissionEntry.admissionId:undefined}/>}
              {screen === 'roll_call' && <RollCall key={user.user_id} user={user} connected={connected} stream={stream} timeZone={meta?.hospital_timezone}/>}
              {screen === 'duty_roster' && <DutyRoster key={user.user_id} user={user} connected={connected} stream={stream} timeZone={meta?.hospital_timezone}/>}
              {screen === 'imaging_repeats' && est && <ImagingRepeats key={user.user_id} user={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone}/>}
              {screen === 'imaging_outsourced' && est && <ImagingOutsourced key={user.user_id} user={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone}/>}
              {screen === 'radiology_worklist' && est && <RadiologyWorklist key={user.user_id} user={user} establishment={est} connected={connected} stream={stream} timeZone={meta?.hospital_timezone}/>}
              {screen === 'lab_bench' && est && <LabBench key={user.user_id} user={user} connected={connected} stream={stream} establishment={est} timeZone={meta?.hospital_timezone}/>}
              {screen === 'lab_verification' && est && <LabVerification key={user.user_id} user={user} connected={connected} stream={stream} establishment={est} timeZone={meta?.hospital_timezone}/>}
              {screen === 'critical_results_radiology' && est && <CriticalResultsBench screenId="critical_results_radiology" key={user.user_id} user={user} connected={connected} stream={stream} establishment={est} timeZone={meta?.hospital_timezone}/>}
              {screen === 'critical_results_verifier' && est && <CriticalResultsBench screenId="critical_results_verifier" key={user.user_id} user={user} connected={connected} stream={stream} establishment={est} timeZone={meta?.hospital_timezone}/>}
              {screen === 'critical_results_bench' && est && <CriticalResultsBench key={user.user_id} user={user} connected={connected} stream={stream} establishment={est} timeZone={meta?.hospital_timezone}/>}
              {screen === 'critical_results_ward' && est && <CriticalResultsWard key={user.user_id} user={user} connected={connected} stream={stream} establishment={est} timeZone={meta?.hospital_timezone}/>}
              {screen === 'critical_results_er' && est && <CriticalResultsWard screenId="critical_results_er" key={user.user_id} user={user} connected={connected} stream={stream} establishment={est} timeZone={meta?.hospital_timezone}/>}
              {screen === "patient_documents" && <PatientDocuments user={user} revision={revision} />}
              {screen === "rx_queue" && <PrescriptionQueue key={user.user_id} permissions={user.permissions} connected={connected} stream={stream} timeZone={meta?.hospital_timezone} view={est?.views.screens.find(v => v.screen_id === "rx_queue")?.view || "hidden"} onDispense={nav.includes("dispense")?id=>{if(navigate("dispense"))setPharmacySelection({userId:user.user_id,prescriptionId:id})}:undefined} />}
              {screen === "dispense" && est && <Dispense onCashShift={nav.includes("my_cash_shift")?()=>{navigate("my_cash_shift")}:undefined} initialAssistance={pharmacySelection?.userId===user.user_id?pharmacySelection.assistance:undefined} onCharity={nav.includes("charity_override")?id=>{if(navigate("charity_override"))setCharitySelection({userId:user.user_id,prescriptionId:id})}:undefined} key={user.user_id} user={user} connected={connected} stream={stream} establishment={est} initialId={pharmacySelection?.userId===user.user_id?pharmacySelection.prescriptionId:undefined} onQueue={nav.includes("rx_queue")?()=>{navigate("rx_queue")}:undefined} onQuery={nav.includes("order_queries")?(id,itemId)=>{if(navigate("order_queries"))setQuerySelection({userId:user.user_id,prescriptionId:id,itemId})}:undefined} />}
              {screen === "order_queries" && est && <OrderQueries key={user.user_id} user={user} connected={connected} stream={stream} establishment={est} timeZone={meta?.hospital_timezone} initial={querySelection?.userId===user.user_id?querySelection:undefined} onDispense={nav.includes("dispense")?id=>{if(navigate("dispense"))setPharmacySelection({userId:user.user_id,prescriptionId:id})}:undefined} />}
              {screen === "charity_override" && est && <CharityOverride key={user.user_id} user={user} connected={connected} stream={stream} establishment={est} timeZone={meta?.hospital_timezone} currency={meta?.currency_code} initialId={charitySelection?.userId===user.user_id?charitySelection.prescriptionId:undefined} onDispense={nav.includes("dispense")?h=>{if(navigate("dispense"))setPharmacySelection({userId:user.user_id,prescriptionId:h.prescriptionId,assistance:h})}:undefined} onApprovals={nav.includes("approval_queue")?()=>{navigate("approval_queue")}:undefined} />}
              {screen === "otc" && est && <OTCMode key={user.user_id} user={user} connected={connected} stream={stream} establishment={est} currency={meta?.currency_code} onCashShift={nav.includes("my_cash_shift")?()=>{navigate("my_cash_shift")}:undefined} />}
              {screen === "tariff_display" && <Tariff revision={revision} />}
              {screen === "icd_picker" && <ICDPicker />}
              {screen === "doctor_queue" && <DoctorQueue key={user.user_id} permissions={user.permissions} connected={connected} stream={stream} timeZone={meta?.hospital_timezone} onConsultation={nav.includes("consultation") ? id=>{if(navigate("consultation"))setClinicalSelection({userId:user.user_id,ticketId:id})}:undefined} readOnly={view === "records" || est?.views.screens.find(s => s.screen_id === "doctor_queue")?.view === "records"} />}
              {screen === "home_visit_record" && <HomeVisitRecord key={user.user_id} user={user} revision={revision} initialTicket={clinicalSelection?.userId===user.user_id?clinicalSelection.ticketId:undefined} readOnly={view==="records"||est?.views.screens.find(s=>s.screen_id==="home_visit_record")?.view==="records"} connected={connected} timeZone={meta?.hospital_timezone} establishment={est}/>}
              {screen === "patient_programmes" && <PatientProgrammes key={user.user_id} user={user} revision={revision} initialTicket={clinicalSelection?.userId===user.user_id?clinicalSelection.ticketId:undefined} readOnly={view==="records"||est?.views.screens.find(s=>s.screen_id==="patient_programmes")?.view==="records"} connected={connected} timeZone={meta?.hospital_timezone} establishment={est}/>}
              {screen === "patient_programmes_triage" && <PatientProgrammesTriage key={user.user_id} user={user} revision={revision} initialTicket={clinicalSelection?.userId===user.user_id?clinicalSelection.ticketId:undefined} readOnly={view==="records"||est?.views.screens.find(s=>s.screen_id==="patient_programmes_triage")?.view==="records"} connected={connected} timeZone={meta?.hospital_timezone} establishment={est}/>}
              {screen === "patient_education" && <PatientEducation key={user.user_id} user={user} revision={revision} initialTicket={clinicalSelection?.userId===user.user_id?clinicalSelection.ticketId:undefined} readOnly={view==="records"||est?.views.screens.find(s=>s.screen_id==="patient_education")?.view==="records"} connected={connected} timeZone={meta?.hospital_timezone}/>}
              {screen === "referral_register" && <ReferralRegister key={user.user_id} user={user} revision={revision} connected={connected} timeZone={meta?.hospital_timezone}/>}
              {screen === "external_referral" && <ExternalReferral key={user.user_id} user={user} revision={revision} initialTicket={clinicalSelection?.userId===user.user_id?clinicalSelection.ticketId:undefined} readOnly={view==="records"||est?.views.screens.find(s=>s.screen_id==="external_referral")?.view==="records"} connected={connected} timeZone={meta?.hospital_timezone} availableScreens={nav} onRoute={(next,id)=>{if(navigate(next)&&id)setClinicalSelection({userId:user.user_id,ticketId:id})}}/>}
              {screen === "lab_orders_results" && <LabOrdersResults key={user.user_id} user={user} revision={revision} initialTicket={clinicalSelection?.userId===user.user_id?clinicalSelection.ticketId:undefined} readOnly={view==="records"||est?.views.screens.find(s=>s.screen_id==="lab_orders_results")?.view==="records"} connected={connected} active={est?.active||[]} timeZone={meta?.hospital_timezone} availableScreens={nav} onRoute={(next,id)=>{if(navigate(next))setClinicalSelection({userId:user.user_id,ticketId:id})}}/>}
              {screen === "eprescription" && <EPrescription key={user.user_id} user={user} revision={revision} initialTicket={clinicalSelection?.userId===user.user_id?clinicalSelection.ticketId:undefined} readOnly={view==="records"||est?.views.screens.find(s=>s.screen_id==="eprescription")?.view==="records"} connected={connected} active={est?.active||[]} timeZone={meta?.hospital_timezone}/>}
              {screen === "consultation" && <Consultation key={user.user_id} user={user} revision={revision} initialTicket={clinicalSelection?.userId===user.user_id?clinicalSelection.ticketId:undefined} readOnly={view==="records"||est?.views.screens.find(s=>s.screen_id==="consultation")?.view==="records"} connected={connected} active={est?.active||[]} rulesInForce={est?.rules_in_force||[]} timeZone={meta?.hospital_timezone} availableScreens={nav} onRoute={(next,id)=>{if(navigate(next))setClinicalSelection({userId:user.user_id,ticketId:id})}}/>}
              {screen === "receivables" && (
                <Receivables
                  user={user}
                  revision={revision}
                  currency={meta?.currency_code}
                  readOnly={view === "records" || est?.views.screens.find(s => s.screen_id === "receivables")?.view === "records"}
                />
              )}
              {screen === "queue_management" && (
                <QueueManagement
                  currency={meta?.currency_code}
                  permissions={user.permissions}
                  revision={revision}
                  timeZone={meta?.hospital_timezone}
                  readOnly={
                    view === "records" ||
                    est?.views.screens.find((s) => s.screen_id === screen)
                      ?.view === "records"
                  }
                  onShift={() =>
                    void selectWorkspace(workspace || "reception", true)
                  }
                />
              )}
              {screen === "refund_waiver_credit" && (
                <RefundRequests
                  currency={meta?.currency_code}
                  permissions={user.permissions}
                  revision={revision}
                  timeZone={meta?.hospital_timezone}
                  readOnly={
                    view === "records" ||
                    est?.views.screens.find((s) => s.screen_id === screen)
                      ?.view === "records"
                  }
                  onShift={() =>
                    void selectWorkspace(workspace || "reception", true)
                  }
                />
              )}
              {screen === "cash_back_prompts" && (
                <CashBack
                  currency={meta?.currency_code}
                  permissions={user.permissions}
                  revision={revision}
                  timeZone={meta?.hospital_timezone}
                  readOnly={
                    view === "records" ||
                    est?.views.screens.find((s) => s.screen_id === screen)
                      ?.view === "records"
                  }
                  onShift={() =>
                    void selectWorkspace(workspace || "reception", true)
                  }
                />
              )}
              {screen === "report_incident" && (
                <Incidents
                  initialType={outbreakReport?.actor===user.user_id && outbreakReport?.workspace===workspace?"OUTBREAK":undefined}
                  user={user}
                  revision={revision}
                  timeZone={meta?.hospital_timezone}
                />
              )}
              {screen === "facility_profile" && facilitySetupScope && facilitySetupHandbook.loading && <p role="status">{t('Checking permitted service setup pages…','مجاز خدمت ترتیب صفحات چیک ہو رہے ہیں…')}</p>}
              {screen === "facility_profile" && facilitySetupScope && facilitySetupHandbook.error && <><ErrorBox error={facilitySetupHandbook.error}/><button data-help="facility.imaging-access" onClick={facilitySetupHandbook.reload}>{t('Retry setup access','ترتیب رسائی پھر چیک')}</button></>}
              {screen === "facility_profile" && (
                <Facility
                  revision={revision}
                  setupOutline={facilitySetupOutline}
                  workspace={workspace}
                  onOpenDestination={openFacilityDestination}
                  onChanged={refreshData}
                  storageScope={`${server.fingerprint}:${user.user_id}`}
                />
              )}
            </>
          )}
        </main></DirectoryPermissions.Provider>
      </div>
      <footer className="statusbar">
        <span>{server?.current || "No server selected"}</span>
        <span>
          {user ? user.username : "Not signed in"} · {prefs.ui_scale_pct}% ·
          v0.1.0
        </span>
      </footer>
      {helpOpen && (
        <Help
          screen={screen}
          initialPage={helpPage}
          outline={outline}
          language={prefs.language}
          onClose={() => {
            setHelpOpen(false);
            setHelpPage(undefined);
            if (window.location.hash.startsWith("#help/"))
              history.replaceState(
                null,
                "",
                window.location.pathname + window.location.search,
              );
          }}
        />
      )}{" "}
      {infoOpen && (
        <Modal
          title={t("Terminal information", "ٹرمینل کی معلومات")}
          onClose={() => setInfoOpen(false)}
        >
          {server ? (
            <TerminalIdentity />
          ) : (
            <p>Connect to a server to identify this terminal.</p>
          )}
        </Modal>
      )}
      {logoutOpen && (
        <Modal
          title={t("Your account", "آپ کا اکاؤنٹ")}
          onClose={() => !logoutBusy && setLogoutOpen(false)}
        >
          <p>
            {t(
              "Finish pending actions before signing out. Resolve uncertain cash-shift requests while this window is open. Unsaved input needs your confirmation before it is discarded. Retained Facility requests stay with this account and hospital.",
              "سائن آؤٹ سے پہلے جاری عمل مکمل کریں۔ غیر یقینی کیش شفٹ کا نتیجہ اسی کھلی ونڈو میں واضح کریں۔ غیر محفوظ اندراج ختم کرنے سے پہلے تصدیق ہوگی۔ ہسپتال کی محفوظ درخواستیں اسی اکاؤنٹ اور ہسپتال کے ساتھ رہتی ہیں۔",
            )}
          </p>
          <div className="actions" data-write-pending={logoutBusy}>
            {logoutBusy && (
              <p role="status">{t("Signing out…", "سائن آؤٹ جاری ہے…")}</p>
            )}
            {visible.filter(w => w.every_employee).map(w => (
              <button key={w.code} data-help="workspace.open" disabled={logoutBusy} title={t('Open in new window','نئی ونڈو میں کھولیں')}
                onClick={async () => { if (await selectWorkspace(w.code, true)) setLogoutOpen(false); }}>
                {t(w.label, w.label_ur)}
              </button>
            ))}
            <button
              data-help="shell.help"
              disabled={logoutBusy}
              onClick={() => {
                setLogoutOpen(false);
                setHelpPage("home");
                setHelpOpen(true);
              }}
            >
              {t("Help & handbook", "مدد اور رہنما")}
            </button>
            <button
              data-help="shell.settings"
              disabled={logoutBusy}
              onClick={() => {
                if (navigate("settings")) setLogoutOpen(false);
              }}
            >
              {t("Settings", "ترتیبات")}
            </button>
            <button
              data-help="shell.logout"
              disabled={logoutBusy}
              onClick={() => setLogoutOpen(false)}
            >
              {t("Keep working", "کام جاری رکھیں")}
            </button>
            <button
              data-help="shell.logout"
              disabled={logoutBusy}
              onClick={() => void signOut(true)}
            >
              {t("Sign out everywhere", "ہر جگہ سائن آؤٹ کریں")}
            </button>
            <button
              data-help="shell.logout"
              className="primary"
              disabled={logoutBusy}
              onClick={() => void signOut(false)}
            >
              {t("Sign out", "سائن آؤٹ کریں")}
            </button>
          </div>
        </Modal>
      )}
      {maintenance && (
        <DialogFrame
          closable={false}
          label={t("Hospital maintenance", "ہسپتال کی دیکھ بھال")}
          className="blocking-banner"
          onClose={() => {}}
        >
          <h1>{t("Hospital maintenance", "ہسپتال کی دیکھ بھال")}</h1>
          <p style={{ whiteSpace: "pre-wrap" }}>{maintenance.message}</p>
          <div className="actions">
            <button
              data-help="shell.maintenance"
              onClick={() =>
                api<HealthOut>("GET", "/health")
                  .then((s) =>
                    setMaintenance(s.maintenance_mode ? { message: s.maintenance_message } : undefined),
                  )
                  .catch(setError)
              }
            >
              {t("Check again", "دوبارہ چیک کریں")}
            </button>
            <button data-help="shell.logout" onClick={() => setLogoutOpen(true)}>
              {t("Sign out", "سائن آؤٹ")}
            </button>
          </div>
        </DialogFrame>
      )}
      {criticalNotices.length > 0 && (
        <CriticalNotificationToast
          key={criticalNotices[0].notification_id}
          notice={criticalNotices[0]}
          onDismiss={() => setCriticalNotices((current) => current.slice(1))}
          onOpen={() => navigate("notifications")}
        />
      )}
      {critical?.kind === "code_red" && (
        <Modal
          title={
            critical.kind === "code_red" ? "Code Red" : "Critical notification"
          }
          onClose={() => setCritical(undefined)}
        >
          <Details value={critical} />
          <button
            data-help="shell.critical"
            className="primary"
            onClick={() => setCritical(undefined)}
          >
            Acknowledge on this terminal
          </button>
        </Modal>
      )}
      {sessionRecovery && user && (
        <Modal
          title={t("Confirm your session", "اپنے سیشن کی تصدیق کریں")}
          closable={false}
          onClose={() => {}}
        >
          <p>{tr(sessionRecovery)}</p>
          <p>{user.username}</p>
          <ErrorBox error={sessionError} />
          <form
            onSubmit={async (event) => {
              event.preventDefault();
              if (reauthFlight.current) return;
              reauthFlight.current = true;
              setSessionBusy(true);
              setSessionError(undefined);
              try {
                await call("reauthenticate", { password: sessionPassword });
              } catch (cause) {
                setSessionError(cause);
              } finally {
                setSessionPassword("");
                setSessionBusy(false);
                reauthFlight.current = false;
              }
            }}
          >
            <Field label={t("Password", "پاس ورڈ")}>
              <input
                data-help="shell.session"
                type="password"
                autoComplete="current-password"
                required
                maxLength={256}
                disabled={sessionBusy}
                value={sessionPassword}
                onChange={(e) => setSessionPassword(e.target.value)}
              />
            </Field>
            <div className="actions">
              <button
                type="button"
                data-help="shell.logout"
                disabled={sessionBusy || logoutBusy}
                onClick={() => void signOut(false)}
              >
                {t("Sign out", "سائن آؤٹ")}
              </button>
              <button
                data-help="shell.session"
                className="primary"
                disabled={sessionBusy || !connected}
              >
                {t("Confirm your session", "اپنے سیشن کی تصدیق کریں")}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
