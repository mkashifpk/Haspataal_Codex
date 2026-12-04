import test from "node:test";
import assert from "node:assert/strict";
import { screenNavigation, handbookPermits, handbookWindow, directWorkspace, serviceSetupDestinations, prerequisiteDestinations } from "../src/screen-navigation.ts";
test("employee workspace does not turn a single duty into a launcher; guest and multiple-duty boundaries remain server-owned", () => {
  const reception={code:"reception",every_employee:false},self={code:"self_service",every_employee:true},lab={code:"lab",every_employee:false};
  assert.equal(directWorkspace([reception,self]),reception);
  assert.equal(directWorkspace([reception,lab,self]),undefined);
  assert.equal(directWorkspace([reception]),reception);
  assert.equal(directWorkspace([self]),self);
  assert.equal(directWorkspace([]),undefined);
});
test("navigation restores delivered routes omitted from a legacy list, only within the server permission/view boundary", () => {
  const outline = {
    shared_screens: [{ id: "settings" }],
    workspaces: [
      {
        screens: [
          { id: "payroll" },
          { id: "staff_directory" },
          { id: "not_built" },
          { id: "private_page" },
        ],
      },
    ],
  };
  const est = {
    views: {
      screens: [
        { screen_id: "payroll", view: "records" },
        { screen_id: "private_page", view: "hidden" },
      ],
    },
  };
  assert.deepEqual(
    screenNavigation(
      ["settings", "settings", "foreign_role"],
      outline,
      est,
      [
        "settings",
        "payroll",
        "staff_directory",
        "private_page",
        "foreign_role",
      ],
      true,
    ),
    ["settings", "payroll", "staff_directory"],
  );
  assert.equal(handbookPermits(outline, "foreign_role"), false);
  assert.deepEqual(
    screenNavigation(["settings"], outline, est, ["settings"], false),
    [],
  );
});
test("public pages and facility-owned setup do not become staff navigation entries", () => {
  const ids = [
    "login",
    "badge_station_kiosk",
    "help_center",
    "imaging_quality_setup",
  ];
  const outline = { shared_screens: ids.map((id) => ({ id })), workspaces: [] };
  assert.deepEqual(
    screenNavigation(
      ids,
      outline,
      {
        views: {
          screens: [{ screen_id: "imaging_quality_setup", view: "setup" }],
        },
      },
      ids,
      true,
    ),
    [],
  );
});

const programmeId = "preventive_programmes_setup";
const programmeTitle = "Preventive programmes offered";
const programme = { id: programmeId, workspace: "quality", view: "setup", title: programmeTitle };
const owner = { code: "owner_dashboard", screens: [programme] };
const ownerOutline = { shared_screens: [], workspaces: [{ code: "doctor", screens: [] }, owner] };
const setupView = { screen_id: programmeId, workspace: "quality", view: "setup", role: "setup", services: ["preventive_programmes"] };

test("Facility service row uses the setup role and service, and opens the window listing the screen ID", () => {
  const views = [setupView, { ...setupView, screen_id: "patient_programmes", role: "work" }];
  const expected = { id: programmeId, title: programmeTitle, window: "owner_dashboard" };
  assert.deepEqual(serviceSetupDestinations(views, "preventive_programmes", ownerOutline, "doctor", () => programmeTitle), [expected]);
  assert.deepEqual(serviceSetupDestinations(views, "imaging", ownerOutline, "doctor", () => programmeTitle), []);
  assert.equal(handbookWindow({ ...ownerOutline, workspaces: [owner] }, programmeId, "owner_dashboard"), "owner_dashboard");
  assert.deepEqual(screenNavigation([programmeId], ownerOutline, { views: { screens: views } }, [programmeId], true), []);
});

test("Facility preview links the first permitted prerequisite screen and names inaccessible screens", () => {
  const staff = { screen_id: "it_console", title: "Super Admin (IT) Console" };
  const programmeScreen = { screen_id: programmeId, title: programmeTitle };
  const plainStaff = { id: staff.screen_id, title: staff.title, window: undefined };
  const linkedProgramme = { id: programmeId, title: programmeTitle, window: "owner_dashboard" };
  assert.deepEqual(prerequisiteDestinations([programmeScreen], ownerOutline, "owner_dashboard"), [linkedProgramme]);
  assert.deepEqual(prerequisiteDestinations([staff], ownerOutline, "owner_dashboard"), [plainStaff]);
  assert.deepEqual(prerequisiteDestinations([staff, programmeScreen], ownerOutline, "doctor"), [plainStaff, linkedProgramme]);
  const missing = { ...ownerOutline, workspaces: [{ ...owner, screens: [] }] };
  assert.deepEqual(prerequisiteDestinations([programmeScreen], missing, "owner_dashboard"), [{ ...linkedProgramme, window: undefined }]);
  assert.deepEqual(serviceSetupDestinations([setupView], "preventive_programmes", missing, "owner_dashboard", () => programmeTitle), [{ ...linkedProgramme, window: undefined }]);
});
