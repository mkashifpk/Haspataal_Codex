# Haspataal terminal test report

**6 December 2026 · Windows Electron · DEV implementation 1**

**Release disposition: hold.** Fault injection reproduced loss of saved terminal preferences and a failed restart. Same-account reauthentication also cleared an unsaved Registration draft. A clean 5,000-action run on the final code, a 125-minute soak, and a database-wide audit of the tested DEV dataset remain pending. This report covers the desktop E2E, monkey, soak, invariant, and failure-testing work. Evidence was collected on the DEV working tree based on `33fae0d`, with renderer `index-CZugWy_z.js`. A signed hospital installer was outside this run.

## Findings by severity

Severity reflects the demonstrated impact. Critical covers committed clinical or financial loss, duplication, or a confidentiality breach. High covers a broken primary workflow, a blocked restart, or loss of persisted data. Medium covers recoverable workflow defects and gaps in automated verification. No critical issue was confirmed. Committed clinical recovery is still unverified.

| Severity | Finding and status | Reproduction and evidence |
| --- | --- | --- |
| High | **Open · interrupted preference save blocks restart.** A partial write damaged `login-display.json`. On restart the terminal hit a JSON parse error before opening a window. It came back after the fixture restored the last good file. | Run `npm.cmd run test:failures -- --local`. The test stops Electron after it begins a local preference write, then relaunches the same isolated profile. [Fault results](artifacts/failure-qa/run-8CvL68/report.json) |
| High | **Open · disk full damages the last saved preferences.** The write returned `ENOSPC` and an explicit retry succeeded. The previous file was already corrupted by the partial write. | Run the same local failure suite. The `disk-full-during-local-save` case injects `ENOSPC` after writing the first part of a real preference update. [Fault results](artifacts/failure-qa/run-8CvL68/report.json) |
| High | **Open · two instances can overwrite saved preferences.** Both processes opened the same profile. After the first saved zoom at 130%, the second saved a new theme and reset the persisted zoom to 100%. Restart confirmed the lost update. | Run the `two-instances-one-profile` case via the local failure suite. Its isolated profile is shared only by the two test processes. [Fault results](artifacts/failure-qa/run-8CvL68/report.json) |
| High | **Open · same-account reauthentication failed to restore the Registration draft.** The draft was still present in the recovery prompt. After confirmation the Registration screen reloaded with the input cleared. | Run `npm.cmd run test:failures -- --case expired-session-renewal-interrupted` with `demo.reception`. The probe advances the terminal clock for renewal, interrupts that renewal request, and signs back in as the same user. [DEV fault evidence](artifacts/failure-qa/run-gaN7hG/report.json) |
| High | **Fixed · repeated workspace opens could spawn several loading windows and expose a blank screen.** Identical overlapping opens now share one native operation. The shell shows a bilingual startup status. | Replay `artifacts/monkey/seed-20261206-6DmRuy/actions.jsonl` as `demo.reception`. The original stopped around actions 50–54. The fixed replay passed. Five concurrent native requests produced one window, and a later deliberate open produced another. [Native regression](artifacts/monkey/workspace-open-0Opurg/result.json) · [Fixed replay](artifacts/monkey/seed-20261206-YIGUaU/actions.jsonl) |
| High | **Fixed · native PDF preview threw a renderer exception.** Chromium's PDF viewer attempted storage access in an opaque `data:` document. The preview now uses an isolated in-memory session, and close or sign-out revokes the document URL. | In DEV Reception open **Diagnostic services list → Preview official PDF**. The original stress trace raised the error in `PdfViewerElement`. The fixed viewer rendered the PDF, the terminal session received 404 for the preview URL, and the exact 1,272-action trace passed. [Preview evidence](artifacts/monkey/pdf-preview-IkHiDJ/result.json) · [Fixed replay](artifacts/monkey/seed-20261206-1sSNR8/actions.jsonl) |
| Medium | **Fixed · launcher geometry reset on restart at 150% Windows display scale.** Normal and maximized geometry now persist to the terminal profile. | Resize and move the launcher, close it, and start with the same profile at 150% scaling. Historical native QA passed the normal and maximized restart checks. [Window evidence](artifacts/electron-qa/2026-12-03T13-51-06-752Z/report.json) |
| Medium | **Fixed · monkey runner could mistake throttling or a native dropdown for an app hang.** The two-second limit remains. Probes now use renderer-thread round trips and Node-side timing. Dropdown choices and draft-discard decisions are recorded for replay. | The earlier runs failed after Escape near Lab walk-in and on the native Priority dropdown. Replays of 55 and 61 actions passed, as did the two-option Priority replay. [Throttling replay](artifacts/monkey/seed-20261206-1rq1gg/actions.jsonl) · [Dropdown regression](artifacts/monkey/seed-20261206-xgWQ3F/actions.jsonl) |
| Medium | **Intermittent · one Settings sidebar double-click timed out.** All 1,243 actions passed in exact replay. | Replay `artifacts/monkey/seed-20261206-4avXgL/actions.jsonl` as `demo.reception`. The prior run stopped at action 1,243 while Lab walk-in had a dirty draft. [Passing replay](artifacts/monkey/seed-20261206-KyrEZg/actions.jsonl) |
| Medium | **Intermittent · automated sign-in did not always reach Registration.** An early fault run timed out during workspace setup. The final runner handles the workspace picker and the app's load retry, and both DEV fault probes reached the form. | Compare the initial `network-interrupted-with-draft` attempt with the final targeted run. [Initial run](artifacts/failure-qa/run-8CvL68/report.json) · [Final run](artifacts/failure-qa/run-gaN7hG/report.json) |
| Medium | **Passed with a message-quality gap · exclusive Windows file lock.** The native save returned `EBUSY`, preserved the prior file, and saved successfully after unlocking. The error includes a raw OS message and path. | Run the local failure suite. It opens the fixture's preference file with Windows `FileShare.None`, attempts a save, releases the lock, and retries. [Fault results](artifacts/failure-qa/run-8CvL68/report.json) |
| Medium | **Passed · temporary DEV transport loss.** The offline message was shown, the Registration draft stayed in the form, and it was still present after the connection returned. The final retest signed the demo session out. | Run `npm.cmd run test:failures -- --case network-interrupted-with-draft` with `demo.reception`. The probe cuts only the fixture's native HTTPS requests. [DEV network evidence](artifacts/failure-qa/run-gaN7hG/report.json) |
| Medium | **Open backend issue #95 · Owner handbook omits Preventive Programmes setup.** The current issue registry still lists the report as New. | As `demo.owner`, compare the setup view in `GET /establishment` with `GET /meta/handbook` and `GET /meta/handbook?workspace=owner_dashboard`. Search the returned screen entries for `preventive_programmes_setup`. Backend issue #94 is Fixed and was verified separately. [DEV setup review](docs/FACILITY_SETUP_DEV_2026-12-04.md) |
| Low | **Short-run soak observation · no sustained leak confirmed.** Early paired data showed transient memory jumps and handle steps. Post-GC probes showed much smaller increments, and listener counts returned toward baseline. | Run `npm.cmd run test:soak -- --minutes 0.6 --sample-seconds 5 --routes registration,patient_search` for a smoke check. The last short run collected eight samples and 36 modal cycles. It falls below the trend observation minimum. [Soak report](artifacts/soak/run-NQMUxH/report.md) |

Use the same synthetic account, app build, display scale, and work area when replaying coordinate journals. For example:

```powershell
npm.cmd run test:monkey -- --replay artifacts/monkey/seed-20261206-ctv0TM/actions.jsonl
```

## Tests now available

| Suite | Coverage and latest evidence |
| --- | --- |
| `npm.cmd run build` and `npm.cmd test` | TypeScript, DEV build, handbook coverage and unit/contract checks. The aggregate local run built successfully and passed 891 tests. Eighteen focused native, print and compliance checks also passed after the PDF fix. [Local aggregate run](artifacts/release-check/local-L9QjYk/report.json) |
| `npm.cmd run test:electron -- --synthetic-dev --once-per-route` | Electron startup, signed-in routes, window behavior, layout and screenshot comparisons on authorized demo accounts. The earlier QA run reached 261 of 269 catalogue routes. Refresh coverage on the release candidate and review the missing routes. [Electron QA](docs/ELECTRON_QA.md) |
| `npm.cmd run test:monkey` | 5,000 seeded actions, per-action liveness/crash/blank checks, and exact journal replay. Targeted replays passed, including the 1,272-action PDF failure trace. A clean final 5,000-action run remains pending. |
| `npm.cmd run test:soak` | 125 minutes by default, with minute samples for memory, handles, DOM nodes and listeners, plus paired screen measurements. Short DEV runs verified sampling, modal cycles and a 14-item service list. Full-duration trend and larger-list coverage remain pending. |
| `npm.cmd run test:invariants -- --database` | Exact bill totals, nonnegative captured balances, prescription links and unique patient IDs/MRNs. SQL and CLI were verified on synthetic PostgreSQL data. An authorized connection and six `qa_invariants` views are needed for the DEV audit. [Database audit](docs/DATABASE_INVARIANTS.md) |
| `npm.cmd run test:failures` | Real native local save interruption, partial-write `ENOSPC`, Windows file locking, and two processes sharing one disposable profile. Includes guarded DEV draft tests for transport loss and interrupted session renewal. Add `--local` for the offline cases. |

## Run the suite

```powershell
npm.cmd run test:release
```

The command builds DEV, runs unit and handbook checks, runs fault probes and authenticated Electron E2E, audits the database after E2E and again after monkey testing, and runs the 125-minute soak. It continues independent stages after a failure. It writes stage statuses to `artifacts/release-check/<run>/report.json`. A failed stage yields exit `1`. A blocked stage with no failures yields exit `2`.

- `npm.cmd run test:release -- --plan` prints the commands and configuration gaps without running the suites.
- `npm.cmd run test:release -- --smoke` uses 50 monkey actions and a short soak. It retains the same report and audit stages.
- `npm.cmd run test:release -- --local` runs the DEV build, unit checks, and isolated local fault cases without signing in to DEV.

The local aggregate run exited `1` because the three local storage failures reproduced. It completed the build, all unit tests, and the exclusive file-lock case. [Run summary](artifacts/release-check/local-L9QjYk/report.json) · [Local fault results](artifacts/failure-qa/run-UD4UQW/report.json)

For the full run, supply `HASPATAAL_QA_DEV_CONFIG`, `HASPATAAL_QA_ACCOUNTS` including `demo.reception` for the draft probes, approved screenshot baselines, and the read-only PostgreSQL setup in the linked audit guide. Configure the desktop and database audit for the same synthetic DEV dataset. The suite uses isolated terminal profiles and blocks shared business mutations during stress probes. The underlying PostgreSQL files, abrupt exit during an actual clinical save, and definitive server-side session revocation require separate controlled backend verification. The local preference-file tests exercise Electron's storage and startup path.

## Proposed pre-release checklist

- [ ] Fix the interrupted-write and restart failures, make preference saves atomic, and prevent lost updates from two processes sharing one profile. Re-run all four local fault cases against a clean profile and after restart.
- [ ] Verify a real synthetic clinical save with the terminal killed after the server commits and before acknowledgement. Reconcile by the original idempotency key or authoritative reads. Verify that only one logical record exists and that the operator can recover it after restart.
- [ ] Preserve the draft through same-account reauthentication and rerun the renewal case. Exercise definitive server expiry or revocation separately and verify the intended draft and privacy behavior.
- [ ] On a disposable backend environment, test database unavailability, restart, and backup/restore with the backend team. Run the invariant audit after recovery.
- [ ] Run `npm.cmd run test:release` against the release candidate. Review both post-suite database reports, a complete 5,000-action run, the 125-minute soak, a populated large-list fixture, and all reached and unreached screens.
- [ ] Recheck #95 against the deployed backend build and review its disposition before release. Review app-shell proposal #721 and Diagnostic Services proposal #722 in **Docs → My progress**.
- [ ] Complete named human fresh-record and Urdu journey reviews for the applicable roles. Verify F1, keyboard focus, 100–250% zoom, role and service gates, and real printer/scanner workflows.
- [ ] Verify the signed, self-contained Windows installer on a clean machine, offline install and restart, upgrade recovery, and the absence of DEV attribution/review headers from the hospital build. Attach the build identifiers, reports and human sign-offs to the release record.
