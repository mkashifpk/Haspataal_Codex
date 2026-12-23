// Compile the Electron DEV branch out and stage only distributable inputs.
// npm run build:release builds the renderer in release mode first.
import fs from "node:fs";
import path from "node:path";
import { build } from "rolldown";

const destination = path.resolve("artifacts/release-terminal");
// Only this fixed, generated directory under artifacts may be replaced.
const project = fs.realpathSync(process.cwd());
fs.mkdirSync(path.dirname(destination), { recursive: true });
if (
  fs.realpathSync(path.dirname(destination)) !== path.join(project, "artifacts") ||
  (fs.existsSync(destination) &&
    fs.realpathSync(destination) !== path.join(project, "artifacts", "release-terminal"))
)
  throw new Error("Unexpected release staging path");
fs.rmSync(destination, { recursive: true, force: true });
fs.mkdirSync(path.join(destination, "electron"), { recursive: true });
await build({
  input: "electron/main.cjs",
  platform: "node",
  external: (id) => id === "electron" || id === "ws" || id.startsWith("node:"),
  transform: { define: { __BUILD_IS_DEV__: "false" } },
  output: {
    file: path.join(destination, "electron/main.cjs"),
    format: "cjs",
    minify: true,
  },
});
fs.copyFileSync(
  "electron/preload.cjs",
  path.join(destination, "electron/preload.cjs"),
);
fs.cpSync("dist", path.join(destination, "dist"), { recursive: true });
const releaseContracts = path.join(destination, "contracts");
fs.mkdirSync(releaseContracts);
for (const file of fs.readdirSync("contracts", { withFileTypes: true })) {
  if (!file.isFile() || !file.name.endsWith(".json") ||
      file.name.startsWith("meta-") || file.name.startsWith("handbook-")) continue;
  const { endpoints, schemas } = JSON.parse(fs.readFileSync(path.join("contracts", file.name), "utf8"));
  if (endpoints || schemas)
    fs.writeFileSync(path.join(releaseContracts, file.name), JSON.stringify({ endpoints, schemas }));
}
const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));
const lock = JSON.parse(fs.readFileSync("package-lock.json", "utf8"));
const wsSource = path.resolve("node_modules/ws");
const wsPackage = JSON.parse(fs.readFileSync(path.join(wsSource, "package.json"), "utf8"));
if (wsPackage.version !== lock.packages["node_modules/ws"].version)
  throw new Error("Installed ws version does not match package-lock.json");
fs.cpSync(wsSource, path.join(destination, "node_modules/ws"), { recursive: true });
fs.writeFileSync(
  path.join(destination, "package.json"),
  JSON.stringify(
    {
      name: pkg.name,
      version: pkg.version,
      private: true,
      main: "electron/main.cjs",
      dependencies: { ws: wsPackage.version },
    },
    null,
    2,
  ),
);

// Fail closed if a future bundler/configuration change retains DEV material.
const forbidden = [
  /X-Haspataal-(?:Developer|Implementation|Screen|Review)/i,
  /dev-review|Review code|HASPATAAL_(?:TEST|DEV_CONFIG)/,
];
function verify(folder) {
  for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
    const file = path.join(folder, entry.name);
    if (entry.isDirectory()) verify(file);
    else if (/\.(?:c?js|html)$/.test(file)) {
      const contents = fs.readFileSync(file, "utf8");
      if (forbidden.some(pattern => pattern.test(contents)))
        throw new Error(`DEV review or test material in release output: ${file}`);
    }
  }
}
verify(path.join(destination, "electron"));
verify(path.join(destination, "dist"));
console.log(
  "Release terminal staged and DEV review exclusion verified: " + destination,
);
