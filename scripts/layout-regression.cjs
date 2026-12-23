// Exercise the shipped styles without connecting to a hospital or changing preferences.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

if (process.versions.electron) {
  const { app, BrowserWindow } = require("electron");
  app.setPath("userData", process.env.LAYOUT_PROFILE);
  app.whenReady().then(() => {
    const win = new BrowserWindow({ show: false, webPreferences: { backgroundThrottling: false } });
    win.loadFile(path.join(app.getPath("userData"), "layout.html"));
  });
} else {
  run().catch(error => { console.error(error); process.exitCode = 1; });
}

async function run() {
  const { _electron } = require("playwright");
  const dist = path.resolve(__dirname, "../dist");
  const html = fs.readFileSync(path.join(dist, "index.html"), "utf8");
  const css = html.match(/rel="stylesheet"[^>]*href="([^"]+)"/)?.[1];
  assert(css, "Build the renderer before running the layout checks");
  const profile = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "haspataal-layout-"));
  const env = { ...process.env, LAYOUT_PROFILE: profile };
  delete env.ELECTRON_RUN_AS_NODE;
  let app;
  try {
    fs.writeFileSync(path.join(profile, "layout.html"), `<!doctype html>
      <meta charset="utf-8">
      <link rel="stylesheet" href="${pathToFileURL(path.resolve(dist, css)).href}">
      <div class="body-layout"><aside class="sidebar"></aside><main id="content">
        <form class="card"><fieldset class="toolbar">
          <label class="field"><span></span><input type="date"></label>
          <label class="field"><span></span><select><option>—</option></select></label>
          <button type="button">OK</button>
        </fieldset></form>
        <div class="card"><div class="row staff-directory-filters align-items-end">
          <div><label class="form-label"></label><input class="form-control-sm"></div>
          <div><select class="form-select-sm"><option>—</option></select></div>
          <div><input class="form-control-sm" type="number"></div>
          <div><button class="btn-sm">OK</button></div>
        </div></div>
        <div class="grid grid-cols-3"><input><input><input></div>
        <div class="flex"><span>Status</span><select><option>—</option></select></div>
        <div class="flex flex-col"><input></div>
        <label class="check"><input type="radio">A</label>
        <label class="check"><input type="checkbox">B</label>
        <div class="table-responsive" tabindex="0">
          <table><thead><tr>${"<th>Column heading</th>".repeat(12)}</tr></thead>
          <tbody><tr><td colspan="12"><div class="btn-group"><button>A</button><button>B</button></div></td></tr></tbody></table>
        </div>
        <div class="fixed inset-0 flex"><div class="max-w-md p-4">
          <div style="height:120vh"></div><button>OK</button>
        </div></div>
      </main></div>`);
    app = await _electron.launch({ args: [__filename], env });
    const page = await app.firstWindow();
    await page.waitForLoadState("load");
    const win = await app.browserWindow(page);
    for (const [width, zoom] of [[1366, 1], [1024, 1.5], [1024, 2.5]]) {
      await win.evaluate((w, [width, zoom]) => {
        w.setContentSize(width, 768);
        w.webContents.setZoomFactor(zoom);
      }, [width, zoom]);
      await page.waitForFunction(expected => Math.abs(innerWidth - expected) <= 1, width / zoom);
      for (const lang of ["en", "ur"]) {
        const result = await page.evaluate(async lang => {
          const root = document.documentElement;
          root.dir = lang === "ur" ? "rtl" : "ltr";
          root.lang = lang;
          root.dataset.theme = lang === "ur" ? "DarkHighContrast" : "Light";
          document.querySelectorAll(".field span, .form-label").forEach(el => {
            el.textContent = lang === "ur" ? "تاریخ اور وقت" : "Date and time";
          });
          await document.fonts.ready;
          await new Promise(requestAnimationFrame);
          const box = el => el.getBoundingClientRect();
          const problems = [];
          for (const group of [".toolbar", ".row", ".grid"]) {
            const row = document.querySelector(group);
            const controls = [...row.querySelectorAll("input, select, button")].map(box);
            const heights = controls.map(b => b.height);
            if (Math.max(...heights) - Math.min(...heights) > 1 || Math.max(...heights) > 50)
              problems.push([group, "height", heights]);
            if (innerWidth >= 1200 && controls.some(b => Math.abs(b.bottom - controls[0].bottom) > 1))
              problems.push([group, "baseline"]);
            if (!(parseFloat(getComputedStyle(row).columnGap) >= 8) || row.scrollWidth > row.clientWidth + 1)
              problems.push([group, "spacing"]);
          }
          if ([...document.querySelectorAll(".check input")].some(el => box(el).width > 20))
            problems.push("stretched checkbox or radio");
          if ([...document.querySelectorAll(".flex input, .flex select")].some(el => box(el).height > 50))
            problems.push("stretched filter control");
          const table = document.querySelector(".table-responsive");
          if (innerWidth < 500 && table.scrollWidth <= table.clientWidth) problems.push("missing table scroll");
          if (!(parseFloat(getComputedStyle(document.querySelector(".btn-group")).gap) >= 4))
            problems.push("touching actions");
          const panel = document.querySelector(".fixed > div");
          panel.scrollTop = panel.scrollHeight;
          const action = box(panel.querySelector("button"));
          if (box(panel).top < 0 || action.bottom > innerHeight || action.top < 0)
            problems.push("dialog action outside viewport");
          if (root.scrollWidth > root.clientWidth + 1) problems.push("page overflow");
          return { viewport: innerWidth, problems };
        }, lang);
        assert.deepEqual(result.problems, [], JSON.stringify({ width, zoom, lang, ...result }));
        console.log("PASS", lang, width, zoom * 100 + "%");
      }
    }
  } finally {
    await app?.close();
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 3 });
  }
}
