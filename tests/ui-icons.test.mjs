import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

test("authored terminal UI uses SVG icons without emoji glyphs", () => {
  const emoji = /[\p{Extended_Pictographic}\p{Regional_Indicator}\p{Emoji_Modifier}\uFE0F\u20E3]/u;
  const iconGlyph = /[✓✕✗✘▼▲►●○]/u;
  const findings = [];
  for (const root of ["src", "electron", "public"]) {
    for (const entry of fs.readdirSync(root, { recursive: true, withFileTypes: true })) {
      if (!entry.isFile() || !/\.(?:tsx?|[cm]?js|html|css|svg)$/.test(entry.name)) continue;
      const file = path.join(entry.parentPath, entry.name);
      // Generated contract comments can quote the server's documentation.
      if (file.startsWith(path.join("src", "generated") + path.sep)) continue;
      const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
      for (const [index, line] of lines.entries()) {
        if (emoji.test(line) || (file.endsWith(".tsx") && iconGlyph.test(line)))
          findings.push(`${file}:${index + 1}`);
      }
    }
  }
  assert.deepEqual(findings, []);
});
