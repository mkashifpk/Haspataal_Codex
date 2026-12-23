const fs = require("node:fs");

const minimumWindowSize = { minWidth: 640, minHeight: 480 };
const boundsFields = ["x", "y", "width", "height"];

function validBounds(bounds) {
  return bounds && boundsFields.every((field) =>
    Number.isInteger(bounds[field]) && Math.abs(bounds[field]) <= 0x7fffffff
  ) && bounds.width > 0 && bounds.height > 0;
}

function readWindowState(file, screen) {
  let saved;
  try {
    saved = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    // Missing, corrupt or unreadable preferences must never prevent launch.
    return null;
  }
  if (!validBounds(saved?.bounds)) return null;

  const { x, y, width, height } = saved.bounds;
  const area = screen.getDisplayMatching({ x, y, width, height }).workArea;
  const fitWidth = Math.max(minimumWindowSize.minWidth, Math.min(width, area.width));
  const fitHeight = Math.max(minimumWindowSize.minHeight, Math.min(height, area.height));
  return {
    bounds: {
      x: Math.max(area.x, Math.min(x, area.x + area.width - fitWidth)),
      y: Math.max(area.y, Math.min(y, area.y + area.height - fitHeight)),
      width: fitWidth,
      height: fitHeight,
    },
    maximized: saved.maximized === true,
  };
}

function restoreWindowBounds(win, bounds) {
  const initial = win.getBounds();
  if (boundsFields.every((field) => initial[field] === bounds[field])) return;
  win.setBounds(bounds);
  const actual = win.getBounds();
  if (boundsFields.every((field) => actual[field] === bounds[field])) return;

  // At fractional DPI, Electron may round a set/get cycle outward.
  // Correct the observed error once so saved bounds do not grow every launch.
  win.setBounds(Object.fromEntries(boundsFields.map((field) =>
    [field, bounds[field] + (bounds[field] - actual[field])]
  )));
}

function trackWindowState(win, file) {
  let timer;
  let lastSaved;
  let maximized = win.isMaximized();
  const temporaryFile = file + "." + process.pid + ".tmp";

  function save() {
    clearTimeout(timer);
    if (!win.isMinimized()) maximized = win.isMaximized();
    const bounds = win.getNormalBounds();
    if (!validBounds(bounds)) return;
    const next = JSON.stringify({ bounds, maximized });
    if (next === lastSaved) return;

    try {
      fs.writeFileSync(temporaryFile, next);
      fs.renameSync(temporaryFile, file);
      lastSaved = next;
    } catch {
      // Window geometry is optional and must not block closing the terminal.
      try { fs.unlinkSync(temporaryFile); } catch {}
    }
  }

  function scheduleSave() {
    if (!win.isMinimized()) maximized = win.isMaximized();
    clearTimeout(timer);
    timer = setTimeout(save, 250);
  }

  for (const event of ["move", "resize", "maximize", "unmaximize"]) {
    win.on(event, scheduleSave);
  }
  win.on("close", save);
  win.once("closed", () => clearTimeout(timer));
}

module.exports = { minimumWindowSize, readWindowState, restoreWindowBounds, trackWindowState };
