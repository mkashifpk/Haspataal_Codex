# Facility setup DEV verification, 4 December 2026

DEV build `2026-12-03T19:15:18.636188+00:00` equals issue #94's `fixed_in`.
The contract moved from `79bd86462ab065c6045b` to `87f29d9a4c052cf77fd8`.
The rubric fingerprint is `5bde3a4c524b`.

## Contract comparison

Regenerated `facility_profile` and `help_center` and compared the output after
normalizing the generator's API import to the app's bridge. The only generated
shape changes are `PrerequisiteOut.operations`, `PrerequisiteOut.screens` and
the new `PrerequisiteScreenOut` with `screen_id` and `title`. The generator
documents both fields on the prerequisite and the screen ID on the new type.
The endpoint reference adds the setup workflow to the handbook and preview
descriptions. The generated handbook types document `view=setup`. The comparison
with the checked-in TypeScript also picked up decision 64 comments for
`HandbookWorkspaceOut.yours` and `HandbookScreenOut.workspace`.
`what_changed` reports zero new or removed endpoints, events, error codes, enums
or screens, and one new Facility settings rubric item, `rule:02055b20cb`.

## Demo Owner intents and outcomes

| Intent | Result | Request ID |
| --- | --- | --- |
| Read establishment service views in MCP | 200. The catalogue has `preventive_programmes_setup` with `workspace=quality`, `role=setup`, `view=setup`, service `preventive_programmes`. | `60b65a2d20704a52916b215ec6f40161` |
| Read the unscoped handbook through the native terminal | 200. The screen is listed by `id` inside `workspaces[code=owner_dashboard].screens` with `view=setup`. | `c49b645086064079ae8e51ec392774e7` |
| Read the Owner-scoped handbook through the native terminal | 200. The same window lists the screen with `workspace=quality` and `view=setup`. | `ab21fe789a6f4553a49709494ef249ce` |
| Preview activation in MCP | 200. `moves[0].prerequisites[check=programmes]` has `met=false` and names `preventive_programmes_setup` first. `programme_staff` names `it_console`, which the Owner handbook does not list. | `a7d3a079f5d3425eaa6bfe72b8e62858` |
| Read the unscoped handbook through MCP `sandbox_call` | 200, Owner window returns 21 screens and omits the setup ID. The repeat reproduced it. | `aec282c4d0d74a5a8890e2870c9f04b5`, `828226c22a4c47ca8630eba4e41b86fd` |
| Read the Owner-scoped handbook through MCP `sandbox_call` | 200, same omission when matching `workspaces[].screens[].id`. The repeat reproduced it. | `db276800a1fd45d78b19fa0390a2107d`, `096a1d13f6484ae890b6831028775d03` |

The only business endpoint POST used in this run was the preview:

```json
{"capabilities":[{"capability":"preventive_programmes","state":"Active"}],"reason":"check"}
```

The terminal verified issue #94's user-facing behavior. MCP issue #95 records
the conflicting sandbox results. Production app logic uses the real terminal
response and its permission boundaries.

## Desktop and screen test plans

`node scripts/facility-setup-check.mjs` passed against pinned DEV in an isolated
Electron profile. It checked the service-row button, the missing-prerequisite
button, the plain-text Super Admin screen name, both buttons opening in the
Owner window, native F1 on the setup screen, and setup's absence from the daily
menu. Sign-out was confirmed. Local artifacts and screenshots are under
`artifacts/facility-setup-QoQnIW/`. The script takes verified DEV provisioning
and the demo credential from the process environment.

Both MCP `screen_test_plan` documents were read. Their authorized demo.owner
happy-path reads were sampled below. The establishment and preview requests
are in the table above.

| Read | Result | Request ID |
| --- | --- | --- |
| `GET /establishment/profiles` | 200, five profiles | `f45d49bf529f469fa313d6d351d821eb` |
| `GET /establishment/changes` | 200, one result provided the ID for the detail check | `fe0565dd4cb842d3b94283187f2eb57d` |
| `GET /establishment/changes/1` | 200 | `1cc13c4e4307404ba829bb9873438ae1` |
| `GET /establishment/staffing` | 200 | `2e7ec5ffd9b84b94af455a327c211fc9` |
| `GET /msds/profile` | 200 | `0e601b5f77c84c4cb4f531f4f536b3a9` |
| `GET /msds/category-confirmations` | 200 | `9d09740b5d77478b81192bab2cc755d2` |
| `GET /facility/compliance-documents?kind=Law` | 200 | `39bc5d849dcb428bb45ec4ff8f04d4c3` |
| `GET /preventive-programmes` | 200, empty list | `c90577cd758949188d060806e0ae387a` |
| `GET /preventive-programmes/list/pdf` | 200 | `f8ccab9352564233a5ced15754dfc384` |

The programme register requires an existing programme ID, so its positive case
is pending. Apply, programme create/edit, idempotent replay, version conflict,
other-role denial and the Active-service case remain outside this demo.owner
read/preview run. No service change, enrolment, Review code or signed human
review was submitted.

The local navigation tests cover service filtering, Owner window membership
independent of catalogue workspace, first accessible prerequisite and missing
outline entries. `npm.cmd test` passed 888 tests in the active checkout.
