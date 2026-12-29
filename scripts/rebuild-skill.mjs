#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const argv = process.argv.slice(2);
if (argv.includes("--help") || argv.includes("-h")) {
  console.log("rebuild-skill.mjs [--check] [--skip-preview]");
  process.exit(0);
}
const checkOnly = argv.includes("--check");
const skipPreview = argv.includes("--skip-preview");

function run(script, args = []) {
  const cp = spawnSync(process.execPath, [path.join(root, "scripts", script), ...args], {
    cwd: root,
    stdio: "inherit"
  });
  if (cp.status !== 0) {
    console.error(`FAILED: ${script} ${args.join(" ")} (exit ${cp.status ?? 1})`);
    process.exit(cp.status ?? 1);
  }
}

function syncTokens() {
  const source = path.join(root, "packages/tokens/src");
  const mirror = path.join(root, "assets/design-system");
  const stale = [];
  for (const name of fs.readdirSync(source).sort()) {
    if (!/\.(css|json)$/.test(name)) continue;
    const bytes = fs.readFileSync(path.join(source, name));
    const target = path.join(mirror, name);
    if (fs.existsSync(target) && bytes.equals(fs.readFileSync(target))) continue;
    if (checkOnly) stale.push(name);
    else fs.writeFileSync(target, bytes);
  }
  if (stale.length) throw new Error("Stale Token mirrors in assets/design-system: " + stale.join(", "));
}

syncTokens();
const mode = checkOnly ? ["--check"] : [];
run("build-color-reference-tokens.mjs", mode);
run("build-component-contract-registry.mjs", mode);
run("build-consumer.mjs", mode);

if (checkOnly) {
  run("build-resource-index.mjs", ["--repo", ".", "--check"]);
  run("build-skill-catalog-index.mjs", ["--check"]);
  run("build-navigation-index.mjs", ["--repo", ".", "--skill-root", ".", "--check"]);
  run("build-component-route-index.mjs", ["--check"]);
  run("skill-distribution.mjs", ["check"]);
  console.log("RESULT: OK (all skill integrity checks passed)");
  process.exit(0);
}

run("build-resource-index.mjs", ["--repo", "."]);
run("build-navigation-index.mjs", ["--repo", ".", "--skill-root", "."]);
run("build-component-route-index.mjs");
if (!skipPreview) run("preview-components.mjs", ["--out", "preview"]);
run("build-skill-catalog-index.mjs");
run("skill-distribution.mjs", ["manifest"]);
run("skill-distribution.mjs", ["check"]);
console.log("RESULT: OK (rebuilt indexes, consumer catalog, offline gallery, and delivery manifest)");
