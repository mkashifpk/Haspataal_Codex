# Haspataal Electron QA

Run from the project root with the application's existing Playwright and Electron dependencies. The runner opens the current compiled dist bundle; use npm.cmd run build first to test the latest renderer changes.

    npm.cmd run test:electron -- --update-baselines
    npm.cmd run test:electron

The first command saves only passing baselines. Layout failures still produce review screenshots. The second compares decoded screenshots. Dimensions must match. It ignores one RGB level of rounding per channel and allows up to 100 pixels with a difference of two to six levels and up to eight pixels with larger or alpha-channel differences. It excludes the live unread Notifications badge from the pixel comparison. The runner waits for visible loading indicators to clear before capture. Use the same Windows display scale, display/work area, theme, language and synthetic data across runs. Baselines, per-run screenshots, isolated profiles and JSON reports are under artifacts/electron-qa, which is ignored by Git. Keep artifacts local and do not share profile folders. Never run authenticated capture against operational data.

The offline suite uses an isolated profile with no machine provisioning. It tests connection setup, real BrowserWindow sizes, minimum bounds, and restart with the **same isolated profile**. It verifies both normal bounds and maximized startup, then unmaximizes to verify that the previous normal bounds are still available. Maximize uses the monitor's native work area. JSON distinguishes window bounds, client area and layout viewport.

For authorized synthetic DEV navigation only, set HASPATAAL_QA_DEV_CONFIG to a verified synthetic DEV provisioning JSON file and HASPATAAL_QA_ACCOUNTS to a JSON array of demo username/password objects, then add --synthetic-dev to both commands. Supply credentials via the current process environment, not a repo file. The suite signs in, visits each workspace and its visible sidebar routes, and submits no business records. Supply demo users covering the needed permissions. Record-specific, service-gated, modal-only and hidden routes need separate scenarios; this is not acceptance evidence for the whole catalogue. The default output records authenticated coverage as blocked, not passed.

## Seeded monkey test

With the same DEV environment variables, run the following against the current DEV build. The first demo account in `HASPATAAL_QA_ACCOUNTS` signs in through the app. The runner uses a fresh Electron profile and the account's default or first available workspace.

```powershell
npm.cmd run test:monkey -- --seed 20261206
npm.cmd run test:monkey -- --seed 20261206 --actions 50
npm.cmd run test:monkey -- --replay "artifacts/monkey/<run>/actions.jsonl"
```

The default run attempts 5,000 actions and stops at the first failure. Every action shares a two-second deadline with its health checks. The checks include main- and renderer-thread round trips, Electron hang events, renderer errors and crashes, and visible app content in terminal windows. Brief content transitions are retried within that deadline. The run uses real DEV reads and session authentication. It blocks shared data mutations at the native transport and cancels native file and print operations. A randomized attempt to save can therefore show an app error.

The runner flushes each action to the ignored JSON Lines journal before dispatch. The journal contains the seed, account name, initial workspace and window size, exact action arguments and failure. Replay uses that recorded sequence, including the failed action, with the same demo account supplied through the environment. For coordinate actions, use the same app build, display scale, work area, demo preferences and comparable DEV data. Realtime changes and response timing can affect the outcome.

When a random pointer or Enter action lands on a native dropdown, the runner records a seeded option choice and uses Playwright's `selectOption`. Chromium's native dropdown can block CDP mouse dispatch on Windows while the app is still interactive.

Generated module changes can accept the shell's discard-draft confirmation so test input does not trap the run on one screen. The journal records the dialog decision. The runner dismisses other dialogs.

## Long-running soak test

Use the same synthetic DEV provisioning and supply enough demo accounts to open the desired workspaces. Use a demo dataset with populated queues and registers to exercise large lists. A regular run keeps each account's Electron app and workspace windows alive for 125 minutes of repeated visits, with one sample per minute.

```powershell
npm.cmd run test:soak
npm.cmd run test:soak -- --minutes 0.6 --sample-seconds 5 --routes registration,patient_search
```

Each pass visits every visible sidebar route in the open workspaces. It scrolls rendered lists and reopens contextual Help and available screen dialogs. It uses the account dialog when a screen has no accessible dialog or details button. It captures before and after probes from the same baseline screen, including renderer garbage collection for the paired probes. Hidden, permission-gated and record-specific routes that the runner cannot open appear in the coverage gap. The report records the largest actual list and how many Help, account and screen dialogs completed.

Minute samples record working set, available private memory, JS heap, Windows OS handles (Linux file descriptors), main-process active resources and listeners, and Chromium DOM nodes, documents and JS event listeners. Per-process comparisons use PID and process creation time. The report flags sustained growth and ranks screen-level retention from repeated return-to-baseline measurements. Trend detection requires a minimum 15-minute post-warm-up span. Reported screens are candidates for targeted reproduction because background events, different live data and caching can affect the results. Thresholds are in `scripts/soak-trends.mjs`.

Find the results in `artifacts/soak/<run>/report.md`, `report.json`, and `samples.jsonl`. The JSON Lines file is appended during the run so an interruption preserves completed samples and visits. Use the shortened command to check setup and sampling. Leak analysis needs repeated observations of the same process and screen.

Use the post-test database audit wrapper to check billing, stock, prescription links and patient IDs after the E2E or monkey suite. [Database audit setup and commands](DATABASE_INVARIANTS.md)

Run the combined suite with `npm.cmd run test:release`. The release report lists the tested fault scenarios, required DEV setup, and pending manual checks. [Test report and pre-release checklist](../TEST_REPORT.md)

Layout checks flag horizontal document overflow, horizontally out-of-viewport controls, clipping on common text and control elements and their clipping ancestors, overlapping controls in the same UI layer, and unexpected horizontal or forced empty vertical scrollbars. Deliberately scrollable tables and vertical content are allowed. Geometry checks are heuristics. Review screenshots for overlays, custom controls and intentional truncation. Renderer warnings, errors and uncaught exceptions fail the run. Keep screenshots on synthetic data and use stable fixtures to avoid pixel changes from dynamic content.

The report lists visited and unvisited IDs from the project catalogue. Authenticated runs fail the full-coverage check if any catalogue screens remain unvisited. Managed Windows terminal policy causes the runner to stop before launch.
For follow-up batches, `--signed-in-only` skips public and window retesting. `--once-per-route` avoids repeated captures, and `HASPATAAL_QA_COVERED_ROUTES` accepts a JSON array of IDs already exercised on this build. The runner also follows available employee workspaces in the account dialog and the permitted Preventive Programmes link in Facility settings. Set `HASPATAAL_QA_ONLY_ROUTES` to a JSON array of screen IDs to run a targeted check. The check fails if a requested ID is missing. The run directory also has `progress.json` for partial results.
