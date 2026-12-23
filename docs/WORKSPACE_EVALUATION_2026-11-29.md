# Haspataal workspace evaluation — 29 November 2026

## Scope and results

DEV build `2026-11-29T03:12:28.082776+00:00`, contract `79bd86462ab065c6045b`, implementation 1, rubric `779804eac660`. The tested desktop build was `index-B7oCJsUn.js` from `63c7184` with the existing staged workspace icons.

- `npm.cmd test` passed 874 tests across 19 suites. `npm.cmd run build` passed the 269-screen handbook check, TypeScript and Vite.
- An isolated Electron first-run session opened the connection screen and contextual F1 help. Native zoom capped at 250% and reset to 100%. The checkout lacks `.dev-terminal.json`, which the authenticated Electron harnesses require.
- The representative read returned HTTP 200 in each of 30 staff and shared catalogue groups. Fifteen of these were empty lists. The kiosk probe reached request validation and requires station authentication to go further.
- This pass used demo accounts and made no business-record writes. Populated states, fresh writes, realtime events, cross-workspace write handoffs, hardware, other facility profiles and service transitions remain pending.
- The portal showed 0 of 31 workspace groups and 0 of 269 screens complete, with 894 of 916 endpoint credits. Proposals 486–490 are accepted. The signed Head Nurse review credits F1, FAQ and zoom on eight screens and records zero new records.

## Workspace checkpoints in dependency order

These checkpoints cover one representative read per catalogue group. The last column identifies the next acceptance test.

| Workspace | Demo role | DEV request | Observed | Request ID | Next acceptance test |
| --- | --- | --- | --- | --- | --- |
| Shared by every workspace | `demo.owner` | `GET /establishment` | 200, object | `8df5ea25e2be44ea9f16106a0e866f27` | Verify F1 from locked and signed-in screens and Urdu layout at 250%. |
| Owner / Hospital Admin | `demo.owner` | `GET /ipd/treating-doctors` | 200, 0 rows | `e914867f346643b594b62e1190f8ea8f` | Verify treating-doctor assignment and service retirement. |
| Reception & Front Desk | `demo.reception` | `GET /patients/search?q=SCN&limit=5` | 200, 0 rows | `f34ea838ddeb4cdd8fc44fa3c8e0df9c` | Recover a lost registration reply and reconcile the original payment and ticket. |
| Clinical OPD / IPD | `demo.doctor` | `GET /opd-queues/me` | 200, 0 rows | `72460146c68c4b61be922ee6a3e22be5` | Reopen a pending escorted referral and record the acknowledgement. |
| Pharmacy Counter | `demo.pharmacist` | `GET /prescriptions/pending` | 200, 0 rows | `f47460b6859c43b190c39b5f2e1558bc` | Verify partial dispensing and reconcile stock after retry. |
| Pharmacy Admin | `demo.pharmadmin` | `GET /pharmacy-admin/low-stock` | 200, 0 rows | `c604fb9b99514c79aade8f29c8eeed54` | Verify expiry and recall worklists with fresh stock. |
| Lab Technician | `demo.labtech` | `GET /lab/worklist` | 200, 0 rows | `24a4b1cb2acd47ef84c39c438f27d13e` | Follow rejected specimen → recollection on the same order. |
| Lab Verifier | `demo.labverifier` | `GET /lab/verification-queue` | 200, 0 rows | `b51add16ebf645bf81b27030280eddf3` | Verify, publish and acknowledge a critical result across roles. |
| Lab Admin | `demo.labadmin` | `GET /lab/tests` | 200, 5 rows | `345ecdccf23645b0b8d6451bf52e9b37` | Reconcile reagent BOM consumption and turnaround metrics. |
| Radiology | `demo.radiographer` | `GET /imaging/worklist` | 200, 0 rows | `e5c9af9bf788472b8c16acb5154d1567` | Record a first repeat on a local exam and verify outsourced refusal. |
| Admissions Desk | `demo.admissions` | `GET /beds/matrix` | 200, object | `140f2ec2cd5a4acba4351dfcb1c19595` | Test competing bed allocations, waitlist, wristband and consent. |
| Ward Nursing | `demo.nurse` | `GET /ipd/my-beds` | 200, 4 rows | `6b57be25e1e44df7848b1313899bd496` | Check medication due, vitals and sequential discharge clearances. |
| Head Nurse | `demo.headnurse` | `GET /rosters/staff` | 200, object | `76c13f7a29734cacb42e153776096ac3` | Reopen an earlier ward indent and track partial approval. |
| ER / Triage | `demo.triage` | `GET /er/board` | 200, object | `e381a61c65f741c09eb7291f4e8e7f32` | Check Code Red and overdue-vitals events in a seeded urgent case. |
| OT Admin | `demo.otadmin` | `GET /ot/queue` | 200, 0 rows | `9e0b34cdeeb04881ae6a15fc7e214789` | Verify concurrent theatre-booking conflicts. |
| Anaesthesia | `demo.anaesthetist` | `GET /ot/recovery-board` | 200, object | `8be99a94b25c41dab03ea61e7e2ccb1b` | Verify recovery after local anaesthesia and receiving handover. |
| OT Nursing | `demo.otnurse` | `GET /ot/clinical-worklist` | 200, 0 rows | `9488b5dfb8d842a79b3bfa5940bce6e9` | Verify checklist sign-off, pack use and recovery handoff. |
| Sterile Supply (CSSD) | `demo.cssd` | `GET /cssd/cycles` | 200, 0 rows | `6494abf76d5b442d9ef647eac40a63a9` | Trace a released sterile pack through use and return. |
| Accountant | `demo.accountant` | `GET /finance/gl/accounts` | 200, 42 rows | `1c64c901f91f4e759d4e06df26846153` | Reconcile a synthetic payment and reversal against the ledger. |
| Cashier | `demo.cashier` | `GET /finance/ar/outstanding` | 200, 0 rows | `8972870dcb95452b9a41b9506091385b` | Reconcile partial collection, cash shift and receivable balance. |
| Billing Admin | `demo.billing` | `GET /finance/service-catalog` | 200, 12 rows | `f8a45bdb73a04e53a4148ca7cc4034a4` | Check tariff and panel prices against the invoice and estimate. |
| Zakat Officer | `demo.zakat` | `GET /approvals?type=Charity` | 200, 0 rows | `140ac5eb7bea4a7b857d3eb4b2f38fdc` | Exercise eligible and ineligible charity decisions. |
| HR Admin | `demo.hr` | `GET /personnel/employee-job-descriptions` | 200, 1 rows | `4853f3f70302482fbe0ffcd95eb2683d` | Reopen an issued job description after restart and test signing and reprint. |
| Facility Operations | `demo.ops` | `GET /facility/compliance-documents` | 200, 17 rows | `690a2499a0d74a11bdd94ff98cfc6767` | Follow waste collection through handover and compliance renewal. |
| Maintenance | `demo.maintenance` | `GET /facility/maintenance/schedule` | 200, 0 rows | `0122ccc263c140b5aef90c094fb62789` | Close a synthetic work order and re-read equipment history. |
| Super Admin (IT) | `demo.it` | `GET /admin/departments` | 200, 7 rows | `c93d3d9932034c25a21292236f553ae1` | Verify role changes propagate to open terminals. |
| My Workspace | `demo.reception` | `GET /self/profile` | 200, object | `015779d7dff14da3a4336c51012fd071` | Check employee scope, leave handoff and payslip access. |
| Quality & Medical Records | `demo.quality` | `GET /referrals?acknowledgement_pending=true` | 200, 0 rows | `c2f27f7ccb9c42e49a4d7584c64ac9a3` | Follow a new incident or deficiency to closure. |
| Infection Control | `demo.ipc` | `GET /cssd/set-types` | 200, 8 rows | `730b4e468dac4400a9652b9e7a7c6eaf` | Trace a new suspected infection into surveillance. |
| PHC Inspector (read-only) | `demo.inspector` | `GET /msds/profile` | 200, object | `37f07040a03f40d5a11356f917096934` | Verify read-only access and separate and combined PDF delivery. |
| Badge station kiosk | `demo.it` | `GET /badge-stations/me` | 422, missing station ID | `d971f748c1cf4b3a8e8a1f02260fe2e9` | Use a provisioned DEV station and synthetic badge. |

## Anomalies and recommendations

| Priority | Workspace | Observed behavior | Recommended change |
| --- | --- | --- | --- |
| High | Radiology | The desktop still offers a manual order ID for a reported exam. The updated first-repeat contract supplies a performed-examination list. All live date ranges sampled were empty. | Bind the picker to `GET /imaging/examinations`. Verify a first repeat for a fresh local exam and refusal of an outsourced exam. See `src/screens/ImagingRepeats.tsx`. |
| High | Head Nurse / Pharmacy Admin | Ward Indent tracking keeps the ID returned when an indent is submitted. It has no register to reopen older indents. The server list returned 200 for three documented ward IDs and each list was empty. | Bind tracking to `GET /ward-indents?ward_id=`. Verify reopening and partial approval. See `src/screens/WardIndent.tsx`. |
| Medium | HR Admin | Signing and printing from the HR panel depend on the in-session issue response. The current server register returned a saved assignment with its identifier and signature fields. | Bind the panel to `GET /personnel/employee-job-descriptions`. Test reopening after restart, authorized PDF access and signing only an eligible assignment. See `src/screens/HrPersonnel.tsx`. |
| Medium | Clinical OPD / IPD | The external referral form fetches broad, paginated referral history and filters to the patient in the renderer. It omits the documented pending-acknowledgement filter already used by the Quality register. The API records patient-access audit entries for the read. | Add the clinician pending-acknowledgement view. Evaluate a server-side patient filter for patient-specific history to reduce unrelated record reads. See `src/screens/ExternalReferral.tsx`. |
| Medium | Ward Nursing / approvals | Contract changes include `DUE_DOSES_UNCHARTED` and updated approval decision shapes. The audit did not exercise those writes. | Refresh the affected bindings and check nursing clearance with uncharted doses and partial ward stock approvals using controlled DEV fixtures. |
| Medium | Shared foundation | Vite flags an 11,028 kB renderer chunk (2,483 kB gzip). | Measure fresh launch on deployed Windows hardware. Use measured startup time to prioritize splitting workspace and handbook code. |
| Medium | Shared foundation | Local tests and the build passed while the three new read operations were absent from runtime source. | Add a current-versus-pinned contract check in CI and track each changed operation, screen and handbook page through verification. |

## Backend retests and reporting

- **#73, Radiology first-repeat source — Fixed in the registry.** The live endpoint returned 200 for valid dates (`c3401638b65a4d1fbdc399e99101cb8d`, `82d463dc63fe49a38435cdc79cf8da79`) and 422 `VALIDATION_ERROR` for reversed dates (`366ad8ee1b63454bbec52c0d729f62bb`). Populated exams and the repeat write remain pending.
- **#74, HR job-description assignment source — Fixed in the registry.** The list returned one assignment with the documented fields and its recorded assignment ID opened a PDF with HTTP 200 (`3665e5189b5d4f1eb7d7d37ad5fb7c39`). The Issued filter returned an empty list (`7e72423160484cff80e6e6bac47a3d92`). The signature write remains pending.
- **#55, employee workspace scope — Fixed in the registry.** Reception returned `reception` and `self_service` (`602bf8e684104afa8705b2aae3290411`). The inspector returned `inspection` only (`290bc10d13a04de58b86e8a7d4279bb1`).
- **Shared handbook.** The shared-only response included 19 screens and only shared FAQ seeds. Foreign workspace was refused with 403, an unknown workspace with field-specific 422 and shared-only printing with 422. Head Nurse print metadata supplied both cover and chapters. Head Nurse and Anaesthesia scoped outlines included the documented MAR and consultation pages.
- **Referrals.** The reversed-date read returned the documented 422 `VALIDATION_ERROR` (`de87556c47a54651af0aa215ca782622`). Doctor and Quality pending-acknowledgement reads returned empty lists.
- **Ward Nursing.** All four bed assignments returned for the demo nurse were unoccupied. Due-vitals timing and active admission data remain to be exercised (`473eae9c7cd746a882ff9e7093ff157d`).
- **Selected response checks.** Required fields and top-level value types matched the tested inline schemas for performed examinations, issued descriptions, ward indents, referrals, rostering, handbook and receivables. Nested referenced schemas and populated list items require more evidence.

The issue registry showed zero open reports. The confirmed anomalies concern desktop use of current server operations. No new backend defect was reproduced in the exercised paths, so no new backend report was submitted. No progress proposal was created for this evaluation-only pass.


Additional controls passed. Head Nurse and CSSD each read five wards with `include_beds=false` and no bed list (requests `e5be131b27be4e67b26650c733ac04f0` and `ef93efbe00e24917baf2ef8dab927abe`). Pharmacy Admin read the same ward's indent list with HTTP 200 and no rows (`a1eb623db14548e996b0031cb6da329c`). Radiology without its required date fields returned 422 (`eff8c88ec484494fa4d0a9d15eaca75c`). The current nursing clearance contract identifies `DUE_DOSES_UNCHARTED` as the backend correction for #92. Its runtime refusal and eventual clearance remain pending a fresh inpatient fixture.
