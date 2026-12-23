import fs from "node:fs";
import path from "node:path";

if (process.platform !== "win32" || process.arch !== "x64")
  throw new Error("Build the Windows x64 manual-test package on Windows x64");

const lock = JSON.parse(fs.readFileSync("package-lock.json", "utf8"));
const runtime = path.resolve("node_modules/electron/dist");
const electronVersion = fs.readFileSync(path.join(runtime, "version"), "utf8").trim();
if (electronVersion.replace(/^v/, "") !== lock.packages["node_modules/electron"].version)
  throw new Error("Installed Electron runtime does not match package-lock.json");

const artifacts = fs.realpathSync("artifacts");
const release = path.join(artifacts, "release-terminal");
const pkg = JSON.parse(fs.readFileSync(path.join(release, "package.json"), "utf8"));
const destination = fs.mkdtempSync(path.join(artifacts, `Haspataal-Terminal-${pkg.version}-Windows-x64-Manual-Test-`));
const executable = path.join(destination, "Haspataal.exe");

// Include Chromium, Node, locales and licenses. Use the staged app in place of
// Electron's default example app. The portable build downloads no dependencies.
fs.cpSync(runtime, destination, {
  recursive: true,
  filter: source => path.basename(source) !== "default_app.asar",
});
fs.renameSync(path.join(destination, "electron.exe"), executable);
fs.cpSync(release, path.join(destination, "resources/app"), { recursive: true });

console.log("Windows x64 manual-test executable: " + executable);
