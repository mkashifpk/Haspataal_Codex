import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { readWindowState, restoreWindowBounds } from "../electron/window-state.cjs";

const primary = { x: 0, y: 0, width: 1280, height: 752 };
const secondary = { x: -1920, y: -100, width: 1920, height: 1080 };

function setup(t, workArea = primary) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "haspataal-window-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, "launcher-window.json");
  const screen = { getDisplayMatching: () => ({ workArea }) };
  return {
    read: () => readWindowState(file, screen),
    write: (state) => fs.writeFileSync(file, JSON.stringify(state)),
    corrupt: () => fs.writeFileSync(file, "{"),
  };
}

test("missing, corrupt or invalid window state uses the launch defaults", (t) => {
  const { read, write, corrupt } = setup(t);
  assert.equal(read(), null);
  corrupt();
  assert.equal(read(), null);
  write({ bounds: { x: 10, y: 10, width: 0, height: 480 } });
  assert.equal(read(), null);
});

test("valid normal bounds and maximized state survive on a secondary display", (t) => {
  const { read, write } = setup(t, secondary);
  const state = { bounds: { x: -1100, y: -80, width: 1024, height: 700 }, maximized: true };
  write(state);
  assert.deepEqual(read(), state);
});

test("repositions and shrinks an oversized window from a disconnected display", (t) => {
  const { read, write } = setup(t);
  write({ bounds: { x: -1800, y: 2000, width: 1600, height: 850 } });
  assert.deepEqual(read(), { bounds: primary, maximized: false });
});

test("restored bounds honor the minimum and keep the title bar in the work area", (t) => {
  const { read, write } = setup(t);
  write({ bounds: { x: 1000, y: -15, width: 320, height: 250 }, maximized: "false" });
  assert.deepEqual(read(), {
    bounds: { x: 640, y: 0, width: 640, height: 480 },
    maximized: false,
  });
});

test("corrects fractional DPI rounding before the window is shown", () => {
  const bounds = { x: 37, y: 29, width: 1026, height: 702 };
  let nativeBounds = { x: 37, y: 29, width: 1030, height: 706 };
  const win = {
    getBounds: () => nativeBounds,
    setBounds: (requested) => {
      nativeBounds = { ...requested, width: requested.width + 1, height: requested.height + 1 };
    },
  };
  restoreWindowBounds(win, bounds);
  assert.deepEqual(nativeBounds, bounds);
  restoreWindowBounds(win, bounds);
  assert.deepEqual(nativeBounds, bounds);
});
