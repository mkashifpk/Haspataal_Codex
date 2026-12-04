import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { _electron as electron } from "playwright";
import { expect } from "playwright/test";
import { terminalPage } from "./terminal-page.mjs";

const config = process.env.HASPATAAL_QA_DEV_CONFIG;
const password = process.env.HASPATAAL_QA_OWNER_PASSWORD;
assert(config && password, "Supply verified synthetic DEV provisioning and the demo.owner password via environment.");
const run = await fs.mkdtemp(path.resolve("artifacts/facility-setup-"));
const report = { account: "demo.owner", setup: {}, checks: {} };
const target = "preventive_programmes_setup";
const title = "Preventive programmes offered";
const windowCode = "owner_dashboard";
const detail = { path: "/meta/handbook", method: "GET" };
const env = { ...process.env, HASPATAAL_TEST: "1", HASPATAAL_DEV_CONFIG: path.resolve(config) };
env.HASPATAAL_TEST_DATA = path.join(run, "profile");
delete env.ELECTRON_RUN_AS_NODE;
delete env.HASPATAAL_QA_OWNER_PASSWORD;
const app = await electron.launch({ args: ["."], env });
let page;
try {
  page = await terminalPage(app);
  const call = (action, args) => page.evaluate(({ action, args }) => window.terminal.call(action, args), { action, args });
  await expect(page.getByRole("button", { name: /Sign in/ })).toBeEnabled({ timeout: 45000 });
  await page.getByLabel("Username", { exact: true }).fill(report.account);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: /Sign in/ }).click();
  const owner = page.locator(".workspace-card").filter({ hasText: "Owner / Hospital Admin" });
  await owner.getByRole("button", { name: /^Open workspace/ }).click({ timeout: 60000 });
  const menu = page.locator('nav[aria-label="Main navigation"]');
  await menu.locator('[data-screen-target="facility_profile"]').click({ timeout: 90000 });
  await expect(menu.locator(`[data-screen-target="${target}"]`)).toHaveCount(0);
  report.checks.dailyMenuOmission = true;
  const [unscoped, scoped] = await Promise.all([
    call("service-setup-handbook"),
    call("api", { ...detail, path: detail.path + "?workspace=" + windowCode }),
  ]);
  assert(unscoped.ok && scoped.ok, "Both handbook reads must succeed before checking link permissions");
  const inOwner = outline => outline.workspaces.find(window => window.code === windowCode)?.screens.find(screen => screen.id === target);
  report.setup.unscoped = inOwner(unscoped.data)?.view ?? null;
  report.setup.scoped = inOwner(scoped.data)?.view ?? null;
  report.setup.unscopedRequest = unscoped.request_id;
  report.setup.scopedRequest = scoped.request_id;
  report.setup.catalogueWorkspace = inOwner(scoped.data)?.workspace;

  const row = page.locator('[data-facility-service="preventive_programmes"]');
  const selector = `button[data-facility-target="${target}"]`;
  await expect(row.getByText(title, { exact: true })).toBeVisible({ timeout: 60000 });
  await expect(row.locator(selector)).toHaveCount(report.setup.unscoped ? 1 : 0);
  report.checks.serviceRowLink = !!report.setup.unscoped;
  await row.getByRole("combobox").selectOption("Active");
  await page.locator('textarea[data-field="reason"]').fill("check");
  await page.getByRole("button", { name: "Preview change", exact: true }).click();
  const programme = page.locator('[data-facility-prerequisite="programmes"]');
  const staff = page.locator('[data-facility-prerequisite="programme_staff"]');
  await expect(programme.getByText(title, { exact: true })).toBeVisible({ timeout: 60000 });
  await expect(programme).toContainText("Missing");
  await expect(programme.locator(selector)).toHaveCount(report.setup.unscoped ? 1 : 0);
  await expect(staff).toContainText(/Super Admin/i);
  await expect(staff.locator("button")).toHaveCount(0);
  report.checks.prerequisiteLink = !!report.setup.unscoped;
  report.checks.staffNameWithoutLink = true;
  await page.screenshot({ path: path.join(run, "facility-preview.png") });

  if (report.setup.unscoped && report.setup.scoped) {
    page.once("dialog", dialog => dialog.accept());
    await programme.locator(selector).click();
    await expect(page.locator(`[data-screen="${target}"]`)).toBeVisible();
    assert.equal((await call("state")).data.workspace, windowCode);
    await app.evaluate(({ BrowserWindow }) => {
      const terminal = BrowserWindow.getAllWindows()[0];
      terminal.webContents.sendInputEvent({ type: "keyDown", keyCode: "F1" });
      terminal.webContents.sendInputEvent({ type: "keyUp", keyCode: "F1" });
    });
    await expect(page.getByRole("dialog").getByRole("heading", { name: title, exact: true })).toBeVisible();
    report.checks.ownerWindowAndF1 = true;
    await page.screenshot({ path: path.join(run, "setup-f1.png") });
    await page.keyboard.press("Escape");
    await menu.locator('[data-screen-target="facility_profile"]').click();
    await row.locator(selector).click();
    await expect(page.locator(`[data-screen="${target}"]`)).toBeVisible();
    report.checks.serviceRowOpensSetup = true;
  } else {
    report.blocked = "The DEV handbook did not supply the setup entry in both Owner outlines.";
    process.exitCode = 2;
  }
} finally {
  if (page) {
    const result = await page.evaluate(() => window.terminal.call("logout")).catch(() => undefined);
    report.signedOut = !!result?.ok;
  }
  await app.close();
  await fs.writeFile(path.join(run, "report.json"), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
}
