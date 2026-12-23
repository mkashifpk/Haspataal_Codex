// One outline family across workspace navigation, independent of font glyphs.
const paths: Record<string, string> = {
  lab_only_walkin: 'M9 3h6M10 3v7L4 20h16l-6-10V3M8 15h8',
  diagnostic_services_list: 'M4 3h16v18H4zM8 7h8M8 12h8M8 17h8',
  trauma_merge: 'M4 3v4c0 5 8 3 8 8v6M20 3v4c0 5-8 3-8 8M8 17l4 4 4-4',
  record_feedback_reception: 'M3 3h18v14H9l-6 4zM8 8h.01M16 8h.01M8 11q4 5 8 0',
  app_shell: 'M3 10 12 3l9 7M5 9v12h5v-7h4v7h5V9',
  workspace_picker: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  settings: 'M12 3v3m0 12v3M3 12h3m12 0h3M6 6l2 2m8 8 2 2M6 18l2-2m8-8 2-2M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  notifications: 'M18 8a6 6 0 0 0-12 0v6l-2 3h16l-2-3zM10 21h4',
  patient_search: 'M10 17a7 7 0 1 1 0-14 7 7 0 0 1 0 14m5-2 6 6',
  registration: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M2 21v-2a7 7 0 0 1 12-5M18 13v8m-4-4h8',
  queue_management: 'M8 5h13M8 12h13M8 19h13M3 5h.01M3 12h.01M3 19h.01',
  approval_queue: 'M9 3H5v18h14V3h-4M9 2h6v4H9zM8 13l3 3 5-6',
  charity_approvals: 'M12 20 3 11a5 5 0 0 1 9-6 5 5 0 0 1 9 6z',
  refund_waiver_credit: 'M8 3 3 8l5 5M3 8h11a7 7 0 0 1 0 14',
  my_cash_shift: 'M3 6h18v14H3zM8 6V3h8v3M3 11h18M10 15h4',
  cash_back_prompts: 'M4 8h16v12H4zM8 8V4h8M9 14h6M12 11v6',
  receivables: 'M5 3h14v18l-3-2-4 2-4-2-3 2zM8 7h8M8 11h8M8 15h5',
  tariff_display: 'M4 3h16v18H4zM8 7h8M8 12h4M16 12h.01M8 17h4M16 17h.01',
  patient_documents: 'M3 6h7l2 3h9v12H3zM3 6V3h7l2 3h7v3',
  report_incident: 'M12 3 2 21h20zM12 9v5M12 18h.01',
  record_complaint_reception: 'M3 3h18v14H9l-6 4zM7 7h10M7 11h7',
  explain_estimate: 'M4 3h16v18H4zM8 7h8M8 11h8M8 15h3M15 15v3m-2-1h4',
  facility_profile: 'M4 21V6h16v15M2 21h20M10 21v-5h4v5M9 10h6M12 7v6',
  appointments: 'M3 5h18v16H3zM7 3v4M17 3v4M3 10h18M7 14h3M14 14h3M7 18h3',
  help_center: 'M9 8a3 3 0 1 1 5 2c-2 1-2 2-2 3M12 17h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',
};

const families = {
  document: 'M5 3h14v18H5zM8 7h8M8 12h8M8 17h5',
  medicine: 'M7 3h10v4H7zM6 7h12v14H6zM9 14h6M12 11v6',
  lab: paths.lab_only_walkin,
  imaging: 'M3 4h18v16H3zM7 8h.01M3 17l6-6 4 4 3-3 5 5',
  blood: 'M12 2S4 11 4 15a8 8 0 0 0 16 0c0-4-8-13-8-13zM8 15a4 4 0 0 0 4 4',
  bed: 'M3 21V7m0 10h18v4M3 11h18v6M6 11V7h5v4M11 11V7h7a3 3 0 0 1 3 3v1',
  people: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M2 21v-2a7 7 0 0 1 14 0v2M17 4a4 4 0 0 1 0 7M19 14a6 6 0 0 1 3 5v2',
  clinical: 'M5 3v5a5 5 0 0 0 10 0V3M3 3h4M13 3h4M10 13v3a5 5 0 0 0 10 0v-3M22 11a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  chart: 'M3 3v18h18M7 17v-5M12 17V8M17 17V4',
  calendar: paths.appointments,
  checklist: paths.approval_queue,
  money: paths.my_cash_shift,
  message: paths.record_complaint_reception,
  feedback: paths.record_feedback_reception,
  shield: 'M12 2 3 6v6c0 5 9 10 9 10s9-5 9-10V6zM8 12l3 3 5-6',
  stock: 'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10M7 4l10 6',
  tools: 'M14 7a5 5 0 0 0-6-5l3 3-3 3-3-3a5 5 0 0 0 6 6l8 9a2 2 0 0 0 3-3z',
  computer: 'M2 3h20v14H2zM8 21h8M12 17v4',
  book: 'M12 5C8 2 5 2 2 3v16c3-1 6-1 10 2 4-3 7-3 10-2V3c-3-1-6-1-10 2zM12 5v16',
  identity: 'M3 5h18v14H3zM10 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0M5 16a3 3 0 0 1 6 0M14 10h4M14 14h4',
  transfer: 'M3 7h18l-4-4M21 17H3l4 4',
  scan: 'M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5M7 7v10M11 7v10M14 7v10M17 7v10',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 6v6l4 2',
  alert: paths.report_incident,
  building: paths.facility_profile,
  heart: 'M3 12h4l3-7 4 14 3-7h4',
};

// Role suffixes share the same task icon; new catalogue entries always have a
// visible fallback. These rules affect appearance only, never access or routing.
const familyRules: [RegExp, keyof typeof families][] = [
  [/critical|code_red|emergency|er_triage/, 'alert'],
  [/blood|donor|transfusion/, 'blood'],
  [/wristband|badge|id_card/, 'identity'],
  [/scan|sterile_pack/, 'scan'],
  [/feedback/, 'feedback'],
  [/complaint|quer|communication|handover/, 'message'],
  [/statistic|dashboard|indicator|correlation|cockpit/, 'chart'],
  [/roster|calendar|appointment|holiday|schedule/, 'calendar'],
  [/attendance|roll_call|shift/, 'clock'],
  [/payroll|billing|cash|financ|receivable|estimate|tariff|charity|zakat|settlement|invoice|refund/, 'money'],
  [/audit|safety|checklist|review|approval|appraisal|inspection|compliance|consent|credential/, 'checklist'],
  [/infection|ipc|risk|licen|privacy/, 'shield'],
  [/medicine|medication|prescri|pharma|dispense|^otc$|^mar$|drug/, 'medicine'],
  [/lab|specimen|sample|bench/, 'lab'],
  [/imag|radiology/, 'imaging'],
  [/bed|admission|ward|recovery|inpatient/, 'bed'],
  [/transfer|referral|send_out|outsourced|release|discharge/, 'transfer'],
  [/stock|invent|consumable|supply|cssd|waste/, 'stock'],
  [/equipment|maintenance/, 'tools'],
  [/training|education|orientation|interview|programme/, 'book'],
  [/staff|personnel|employee|onboarding|director|committee|support|self_service/, 'people'],
  [/vital|resuscitation/, 'heart'],
  [/consult|clinical|triage|nursing|assessment|surg|anaesthe|obstetric|labour|^ot_/, 'clinical'],
  [/console|terminal|connect|^it_/, 'computer'],
  [/facility|ops_|home_visit/, 'building'],
  [/queue|worklist/, 'checklist'],
];

export function WorkspaceIcon({ screen }: { screen: string }) {
  const family = familyRules.find(([pattern]) => pattern.test(screen))?.[1] ?? 'document';
  return <svg width="24" height="24" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"
    strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d={paths[screen] ?? families[family]} />
  </svg>;
}
