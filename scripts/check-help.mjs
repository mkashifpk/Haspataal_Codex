import fs from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { parse } from "@babel/parser";
import {
  controlGuides,
  foundationJourney,
  deliveredHelpScreens,
  workspaceFocus,
} from "../src/foundation-help.ts";
import { foundationErrors } from "../src/foundation-errors.ts";

export function checkHelp({
  media = true,
  requireCompleteMedia = false,
  read = (file) => fs.readFileSync(file, "utf8"),
} = {}) {
  const catalogue = JSON.parse(read("src/foundation-catalogue.json"));
  const { pending, sharedExamples } = JSON.parse(fs.readFileSync("src/handbook-media.json", "utf8"));
  const pendingScreens = Object.keys(pending);
  const observedExamples = new Map();
  for (const id of pendingScreens) {
    assert(deliveredHelpScreens.includes(id) && pending[id].trim(), `Invalid pending screenshot entry ${id}`);
  }
  if (requireCompleteMedia) assert.equal(pendingScreens.length, 0,
    `Verified handbook captures still pending for ${pendingScreens.join(", ")}`);
  const taskMap = JSON.parse(read("src/foundation-task-map.json"));
  const pages = parse(read("src/help.ts"), {
    sourceType: "module",
    plugins: ["typescript"],
  })
    .program.body.find(
      (n) =>
        n.type === "ExportNamedDeclaration" &&
        n.declaration?.declarations?.some((d) => d.id.name === "help"),
    )
    .declaration.declarations.find((d) => d.id.name === "help").init.properties;
  for (const id of deliveredHelpScreens) {
    const page = pages.find((p) => p.key.name === id);
    assert(page, `Missing page ${id}`);
    if (id === "registration" && page.value.type === "Identifier" && page.value.name === "registrationHelp") {
      page.value = parse(read("src/registration-help.ts"), {sourceType:"module",plugins:["typescript"]})
        .program.body.find(n=>n.type === "ExportNamedDeclaration" && n.declaration?.declarations?.some(d=>d.id.name === "registrationHelp"))
        ?.declaration.declarations.find(d=>d.id.name === "registrationHelp")?.init;
      assert(page.value?.type === "ObjectExpression", "Missing authored registration help");
    }
    for (const key of [
      "title",
      "titleUr",
      "purpose",
      "purposeUr",
      "steps",
      "stepsUr",
      "faq",
      "faqUr",
    ]) {
      const value = page.value.properties.find(
        (p) => p.key.name === key,
      )?.value;
      assert(value, `${id}: missing ${key}`);
      assert(
        value.type === "StringLiteral"
          ? value.value.trim().length > 0
          : value.type === "ArrayExpression" && value.elements.length > 0,
        `${id}: empty ${key}`,
      );
      function nonempty(node) {
        if (node.type === "StringLiteral")
          assert(node.value.trim(), `${id}.${key} empty text`);
        else if (node.type === "ArrayExpression")
          node.elements.forEach(nonempty);
        else assert.fail(`${id}.${key} unsupported content`);
      }
      nonempty(value);
    }
    for (const [a, b] of [
      ["steps", "stepsUr"],
      ["faq", "faqUr"],
    ])
      assert.equal(
        page.value.properties.find((p) => p.key.name === a).value.elements
          .length,
        page.value.properties.find((p) => p.key.name === b).value.elements
          .length,
        `${id}: translation count ${a}`,
      );
    assert(
      catalogue.screens[id]?.taskCalls.length,
      `${id}: missing backend task inventory`,
    );
    for (const call of catalogue.screens[id].taskCalls) {
      const guide = controlGuides[taskMap[id]?.[call]];
      assert(
        guide?.screens.includes(id),
        `${id}: uncovered backend task ${call}`,
      );
    }
    const bundle = JSON.parse(read(`contracts/${id}.json`));
    for (const endpoint of bundle.endpoints)
      assert(
        taskMap[id]?.[endpoint.endpoint],
        `${id}: saved contract task missing from coverage ${endpoint.endpoint}`,
      );
    if (media)
      for (const lang of ["en", "ur"]) {
        const filename = `public/handbook/${id}-${lang}.png`;
        if (Object.hasOwn(pending, id)) {
          assert(!fs.existsSync(filename), `${id}: replace both screenshots and clear the pending entry together`);
          continue;
        }
        assert(fs.existsSync(filename), `${id}: missing ${lang} screenshot`);
        const png = fs.readFileSync(filename);
        const hash = `${lang}:${createHash("sha256").update(png).digest("hex")}`;
        const previous = observedExamples.get(hash);
        if (previous) {
          assert(sharedExamples.some((group) => group.includes(previous) && group.includes(id)),
            `${id}: ${lang} screenshot duplicates ${previous} outside a shared workflow`);
        } else {
          observedExamples.set(hash, id);
        }
        assert.equal(
          png.subarray(0, 8).toString("hex"),
          "89504e470d0a1a0a",
          `Invalid image ${filename}`,
        );
        assert(
          png.readUInt32BE(16) >= 1000 && png.readUInt32BE(20) >= 650,
          `Unreadable example ${filename}`,
        );
      }
  }
  if (media)
    for (const lang of ["en", "ur"]) {
      const filename = `public/handbook/settings-it-${lang}.png`;
      const png = fs.readFileSync(filename);
      assert.equal(
        png.subarray(0, 8).toString("hex"),
        "89504e470d0a1a0a",
        `Invalid image ${filename}`,
      );
      assert(
        png.readUInt32BE(16) >= 1000 && png.readUInt32BE(20) >= 650,
        `Unreadable example ${filename}`,
      );
    }
  const bilingual = (pair, label) => {
    assert.equal(pair.length, 2, label);
    assert(
      pair.every((x) => typeof x === "string" && x.trim().length > 0),
      `${label}: missing bilingual content`,
    );
    assert(/[\u0600-\u06ff]/.test(pair[1]), `${label}: no Urdu text`);
  };
  for (const [id, guide] of Object.entries(controlGuides)) {
    bilingual(guide.title, id);
    bilingual(guide.body, id);
    assert(
      guide.screens.every((s) => deliveredHelpScreens.includes(s)),
      `${id}: broken screen link`,
    );
  }
  for (const seed of catalogue.faq)
    bilingual(
      foundationErrors[seed.code || seed.entity] || [],
      `Unanswered FAQ ${seed.id}`,
    );
  for (const role of catalogue.roles)
    bilingual(
      workspaceFocus[role.workspace] || [],
      `Missing role journey ${role.workspace}`,
    );
  foundationJourney.steps.forEach((p, i) => bilingual(p, `journey step ${i}`));
  bilingual(foundationJourney.recovery, "journey recovery");
  foundationJourney.glossary.forEach((p, i) => bilingual(p, `glossary ${i}`));
  const files = [
    "src/App.tsx",
    "src/screens/HrPersonnel.tsx",
    "src/screens/PersonnelReview.tsx",
    "src/components.tsx",
    "src/StaffPicker.tsx",
    "src/PMDCStaffPicker.tsx",
    "src/clinical-context.tsx",
    "src/clinical-write.tsx",
    "src/WasteHandover.tsx",
    "src/clinical-patient.tsx",
    "src/referral-record.tsx",
    "src/ward-admission.tsx",
    ...[
      "Connection",
      "Login",
      "Settings",
      "ITConsole",
      "ITWards",
      "Notifications",
      "Approvals",
      "Incidents",
      "Facility",
      "Help",
      "CashShift",
      "QueueManagement",
      "RefundRequests",
      "CashBack",
      "TicketDesk",
      "PatientSearch",
      "Registration",
      "RegistrationActions",
      "RegistrationDocuments",
      "PatientDocuments",
      "Tariff",
      "Receivables",
      "DoctorQueue",
      "ICDPicker",
      "Consultation",
      "EPrescription",
      "LabOrdersResults",
      "ExternalReferral",
      "ReferralRegister",
      "PatientEducation",
      "PatientProgrammes",
      "PatientProgrammesTriage",
      "HomeVisitRecord",
      "PrescriptionQueue",
      "Dispense",
      "OrderQueries",
      "OTCMode",
      "CharityOverride",
      "LabOnlyWalkIn",
      "LabBench",
      "LabSendOuts",
      "DiagnosticServicesList",
      "ImagingQualitySetup",
      "RadiologyWorklist",
      "ImagingOutsourced",
      "ImagingRepeats",
      "DutyRoster",
      "RollCall",
      "PendingAdmissions",
      "BedMatrix",
      "Wristbands",
      "ConsentsAdmissions",
      "CostEstimates",
      "DoctorInpatients",
      "TreatingDoctor",
      "ConsultationReroute",
      "MyBeds",
      "WardEducation",
      "NursingAssessment",
      "VitalsFlowsheet",
      "MedicationAdministration",
      "VerbalOrders",
      "ConsentScanUpload",
      "LabVerification",
      "CriticalResultsBench",
      "CriticalResultsDoctor",
      "CriticalResultsWard",
      "MedicationOrdersDoctor",
      "OwnMedicinesWard",
      "OwnMedicinesPharmacy",
      "BloodSources",
      "BloodRequest",
      "BloodBank",
      "BloodDonors",
      "DonorAssessment",
      "BloodCollection",
      "BloodCenterLab",
      "BloodCenterRelease",
      "TransfusionBedside",
      "TransfusionBedsideER",
      "TransfusionBedsideOT",
      "MaternityPolicy",
      "ObstetricAssessment",
      "NewbornRegistration",
      "LabourRegister",
      "MedicationSafetyWard",
      "WardTransfer",
      "WardTransferHeadNurse",
      "WardIndent",
      "DischargeSummary",
      "TriageScale",
      "ERBoard",
      "ERVisit",
      "CodeRed",
      "TraumaMerge",
      "MLCCases",
      "DeathRecord",
      "BodyRelease",
      "ClinicalPrivileges",
      "TheatreChecklistSetup",
      "CSSDSetup",
      "CSSDBoard",
      "CSSDStock",
      "OTScheduling",
      "OTBoard",
      "PreAnaesthesiaClinic",
      "ConsentsAnaesthesia",
      "SafetyChecklist",
      "OTConsumablesNurse",
      "OTIntraop",
      "SterilePacksOT",
      "SterilePacksWard",
      "AnaesthesiaRecord",
      "SurgicalRecordSurgeon",
      "RecoveryBoard",
      "OtSettlement",
      "AccountantCockpit",
      "BillingAdmin",
      "PharmacyAdmin",
      "MedicationSafetySetup",
      "DrugRecalls",
      "PharmacyStorageLog",
      "LabAdmin",
      "DiagnosticPartners",
      "OwnerDashboard",
      "RiskDashboard",
      "OnboardingWizard",
      "StaffDirectory",
      "Badges",
      "IdCard",
      "DutyRosterHr",
      "SupportRoster",
      "Attendance",
      "HolidayCalendar",
      "HolidayCalendarAdmin",
      "LeaveApprovals",
      "SelfService",
      "Payroll",
      "OpsConsole",
      "BadgeStationKiosk",
      "EquipmentMaintenance",
      "ComplianceRegister",
      "MockDrills",
      "WasteLog",
      "MyInvestigations",
      "MyComplaintInvestigations",
      "MyActions",
      "ComplaintIntake",
      "ComplaintTracking",
      "ComplaintRegister",
      "ComplaintAppeals",
      "ComplaintStatistics",
      "IncidentTypes",
      "IncidentRegister",
      "IncidentScreening",
      "IncidentStatistics",
      "ActionRegister",
      "ActionSourcePreview",
      "QaRounds",
      "RecordFeedback",
      "PatientFeedback",

      "RecordReviewWorklist",
      "RecordDeficiencies",
      "RecordReviewCycles",
      "RecordReviewReport",
      "MortalityRegister",
      "MedicoLegalRegister",
      "IcdReports",
      "EmergencyReports",
      "DiagnosticsQuality",
      "FinalClinicalReports",
      "InfectionStatistics",
      "IpcStaffTraining",
      "QualityIndicators",
      "Committees",
      "InfectionCases",
      "SsiSurveillance",
      "IpcAudits",

      "ConsentRegister",
      "ConsentPolicySetup",
      "LabourRegisterColumns",
      "ObstetricRegister",
      "BloodCenterRegisters",
      "BloodRegisters",
      "AdrReport",
      "PreventiveProgrammes",
      "HomeVisitRegister",
      "HomeVisitPolicy",
      "EducationMaterials",
      "QualityRegister",
      "QualityPaper",
      "MyPersonnelRecord",
      "EquipmentWriteOff",
      "EquipmentRequisitions",
      "MsdsAuthorizedPersonnel",
      "MsdsReadiness",
      "MsdsInspectionPack",
      "PhcCpsaDocuments",
      "PhcInspectorAccounts",
      "InspectionHome",
      "InterviewPractice",
      "MockInterviews",
      "InterviewBank",
      "InterviewReadiness",
      "TreatingDoctors",
    ].map((n) => `src/screens/${n}.tsx`),
  ];
  const used = new Set(),
    inventory = [];
  for (const file of files) {
    const ast = parse(read(file), {
      sourceType: "module",
      plugins: ["typescript", "jsx"],
    });
    function walk(n) {
      if (!n || typeof n !== "object") return;
      if (
        n.type === "JSXOpeningElement" &&
        ["button", "input", "select", "textarea", "a", "summary", "DirectoryPicker"].includes(
          n.name.name,
        )
      ) {
        const value = n.attributes.find(
          (a) => a.type === "JSXAttribute" && a.name.name === "data-help",
        )?.value;
        // A shared component may select between finite, authored screen guides.
        // Validate every possible branch; arbitrary runtime mappings still fail.
        const keysOf = (v) => v?.type === 'StringLiteral' ? [v.value]
          : v?.type === 'JSXExpressionContainer' ? keysOf(v.expression)
          : v?.type === 'ConditionalExpression' ? [...keysOf(v.consequent), ...keysOf(v.alternate)]
          : [undefined];
        const keys = keysOf(value);
        assert(
          keys.length && keys.every(key => key && controlGuides[key]),
          `${file}:${n.loc.start.line} ${n.name.name}: missing/broken control help mapping`,
        );
        keys.forEach(key => used.add(key));
        inventory.push({
          file,
          line: n.loc.start.line,
          control: n.name.name,
          help: keys.length === 1 ? keys[0] : keys,
        });
      }
      for (const [k, v] of Object.entries(n))
        if (!["loc", "comments"].includes(k))
          Array.isArray(v) ? v.forEach(walk) : walk(v);
    }
    walk(ast);
  }
  for (const id of Object.keys(controlGuides))
    assert(used.has(id), `Orphaned control guide ${id}`);
  // Screenshots and sections are referenceable by screen ID, never unrestricted
  // server page titles. Check the runtime permission boundary remains explicit.
  return {
    screens: deliveredHelpScreens.length,
    controls: inventory.length,
    controlGroups: used.size,
    faqSeeds: catalogue.faq.length,
    workspaceGuides: catalogue.roles.length,
    pendingScreens,
    inventory,
  };
}
if (process.argv[1]?.replaceAll("\\", "/").endsWith("scripts/check-help.mjs")) {
  const r = checkHelp({ requireCompleteMedia: process.argv.includes("--require-complete-media") });
  console.log(
    `Handbook coverage passed: ${r.screens} screens, ${r.controls} controls, ${r.controlGroups} groups, ${r.faqSeeds} FAQ seeds, ${r.workspaceGuides} workspace guides.`,
  );
  if (r.pendingScreens.length) console.log(`Verified handbook captures pending: ${r.pendingScreens.join(", ")}.`);
}

