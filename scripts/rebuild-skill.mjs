#!/usr/bin/env node
import { spawnSync } from "node:child_process";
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

if (checkOnly) {
  run("build-resource-index.mjs", ["--repo", ".", "--check"]);
  run("build-skill-catalog-index.mjs", ["--check"]);
  run("build-navigation-index.mjs", ["--repo", ".", "--skill-root", ".", "--check"]);
  run("build-component-route-index.mjs", ["--check"]);
  run("build-color-reference-tokens.mjs", ["--check"]);
  run("skill-distribution.mjs", ["check"]);
  console.log("RESULT: OK (all skill integrity checks passed)");
  process.exit(0);
}

run("build-resource-index.mjs", ["--repo", "."]);
run("build-navigation-index.mjs", ["--repo", ".", "--skill-root", "."]);
run("build-component-route-index.mjs");
run("build-consumer.mjs");
if (!skipPreview) run("preview-components.mjs", ["--out", "preview"]);
run("build-skill-catalog-index.mjs");
run("skill-distribution.mjs", ["manifest"]);
run("skill-distribution.mjs", ["check"]);
console.log("RESULT: OK (rebuilt indexes, consumer catalog, offline gallery, and delivery manifest)");
