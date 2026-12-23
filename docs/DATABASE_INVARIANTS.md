# Post-test database invariant audit

Run the audit against the same synthetic DEV database as the E2E or monkey suite. It opens a read-only PostgreSQL transaction and reads all audit records at one consistent point in time after the suite exits, including when the suite fails.

```powershell
npm.cmd run test:invariants -- --database --after test:ui
npm.cmd run test:invariants -- --database --after test:monkey -- --seed 20261206
npm.cmd run test:invariants -- --database
```

The wrapper also supports `test:electron`, `test:foundation`, `test:registration`, and `test:soak`. The registration suite creates synthetic records and records a payment in DEV. Keep the usual suite provisioning and credentials, and set `PGSERVICE` or `PGDATABASE` for the authorized read-only PostgreSQL connection. Use libpq configuration for authentication. The runner uses `psql` from `PATH` and writes the report under `artifacts/database-invariants/run-*/report.json`. Exit code `0` means the suite and available checks passed, `1` means a suite failed or violations were found, and `2` means the audit was incomplete. The report includes the suite exit status. An empty collection is reported as `no_records`, and a wholly empty audit is incomplete.

## Rules

| Invariant | What the checker compares |
| --- | --- |
| Itemized bill total | The stored gross total equals the exact decimal sum of its terms on the same gross basis. Every exported bill line links to a bill. Include all billed gross components in the line projection. Payable and paid totals follow separate discount, waiver, tax and payment rules. |
| Nonnegative stock | Each stored on-hand balance is a finite decimal at or above zero. Export at batch/location level before aggregating, so positive balances cannot conceal a negative one. To check historical balances, the provider can also project the authoritative balances after each posting. A point-in-time read only verifies the balances visible at capture. |
| Prescription links | Each stored prescription points to an existing patient and to an existing doctor in the same ID namespace as the prescription's `prescriber_id`. Include archived/inactive doctors and merged patients so valid historical references resolve. |
| Unique patient identity | Every patient primary ID and assigned MRN is present and unique across the applicable DEV scope. Existing merged rows retain their own IDs and MRNs. |

## Backend data sources

The desktop checkout contains API contracts. Patient search returns master profiles, and queue endpoints return permission- and state-filtered subsets. Database-wide checks need an authorized connection that can read the complete data. Ask the backend owner to expose these read-only views over the physical test schema. [Snapshot query](../scripts/database-invariants.sql)

| `qa_invariants` view | Required columns |
| --- | --- |
| `bills` | `bill_id`, `gross_total` |
| `bill_lines` | `bill_id`, `line_total` |
| `stock` | `stock_id`, `quantity` |
| `patients` | `patient_id`, `mrn` |
| `doctors` | `doctor_id` |
| `prescriptions` | `prescription_id`, `patient_id`, `prescriber_id` |

Project each stored row before any joins that could discard missing references. Keep duplicates visible. For independent bill tables, namespace the bill key consistently on both sides, such as `ipd:42`. If identifiers are facility-scoped, scope the export to the tested facility or namespace the identifiers consistently at the source. A report describes every row in the snapshot scope, including rows that predate the test. The audit writes only its report.

For CI that exports the database on the backend, run the following after the suites using a fresh JSON snapshot. Use the six view names as array keys, `version: 1`, and `captured_at` as an ISO-8601 timestamp. Represent field values as strings or explicit `null`, including exact decimal quantities and amounts. Export only the listed columns. The raw snapshot stays outside version control. Reports contain internal IDs and omit MRNs.

```powershell
npm.cmd run test:invariants -- --snapshot artifacts/dev-db-snapshot.json
```
