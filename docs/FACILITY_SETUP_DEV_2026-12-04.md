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

## Read-only follow-up

On DEV build `2026-12-03T19:15:18.636188+00:00`, all reachable cashier
read-denial cases from the two screen test plans returned `403 FORBIDDEN`.
The establishment detail ID came from the earlier Owner history read.

| Cashier read | Request ID |
| --- | --- |
| `GET /establishment/changes` | `69b86443f7fa40a595fd3bc735642683` |
| `GET /establishment/changes/1` | `817b0ff0b4a44e3f96fc33398e11a082` |
| `GET /establishment/staffing` | `131ac5b729d14920a00c73f43b5901bb` |
| `GET /msds/profile` | `9eb5bd49e9924bc7b1d0a9dcda5d74b0` |
| `GET /msds/category-confirmations` | `4517527f71f94c1b959a5012d0fa402a` |
| `GET /facility/compliance-documents?kind=Law` | `9156fb814700480d870d9027e35c9c8a` |
| `GET /preventive-programmes` | `c62aac2838b34b1c9d3503dfb2e03e0b` |
| `GET /preventive-programmes/list/pdf` | `e86b71f447494d90b83d9fe86b98587a` |

An isolated native Electron run verified all four service-gated routes are
absent from their daily menus while their server view is `hidden`.

| Workspace or check | Outcome | Native request ID |
| --- | --- | --- |
| Quality | `home_visit_register` hidden and absent | `36f33989148a4d048f7b09d06f48949d` |
| Doctor | `home_visit_record` and `patient_programmes` hidden and absent | `9aceb4b476e04dfeb064909c8d15680e` |
| Triage | `patient_programmes_triage` hidden and absent | `3a09c1ef85154c0f9d9b8cbc16da78b8` |
| Quality open actions | Zero in the permitted register | `f50bd77dd81e454aa2935765f52e7ae5` |
| Quality incidents under review | Zero in the permitted register | `621b3a6ec7d54e3ca34def6a03c8092d` |
| Quality acknowledged complaints | Zero in the permitted register | `d0523b5573254d72988d5def9c76ec78` |
| Owner programme catalogue including inactive | Zero; no register ID available | `8eae1fc8e5224e02bf7b829a39dff6bb` |

All four native demo sessions signed out. Layout coverage remains 262/269.
The four service routes require enabled DEV services for positive layouts, and
the three assignment routes require existing assigned records. Both programme
register cases need a real catalogue ID. No fixture or service change was
submitted. Proposal #713 was confirmed accepted for the Facility setup-links
rule. Backend issue #95 remains New.
