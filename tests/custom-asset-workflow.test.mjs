import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { ROOT } from "../scripts/consumer-lib.mjs";
import { checkPageProject } from "../scripts/check-project.mjs";
import { auditCustomAssets, formatCustomAssetMarkdown } from "../scripts/audit-custom-assets.mjs";

const settingsInput = path.join(ROOT, "examples/settings/page-input.json");
const runScript = (script, args) => spawnSync(process.execPath, [path.join(ROOT, "scripts", script), ...args], {
  cwd: ROOT,
  encoding: "utf8",
  maxBuffer: 20 * 1024 * 1024
});

function tempDir(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "tui-custom-asset-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test("add-custom-asset scaffolds tagged asset, passes check, and bundles X-Ray inspector", (t) => {
  const tmp = tempDir(t);
  const init = runScript("page.mjs", ["init", "--artifact-folder", tmp, "--name", "asset-demo", "--input", settingsInput]);
  assert.equal(init.status, 0, init.stderr);
  const { project } = JSON.parse(init.stdout);

  const created = runScript("page.mjs", [
    "add-custom-asset",
    "--project", project,
    "--id", "smart-search-summary",
    "--name", "智慧搜索摘要卡",
    "--category", "block-candidate",
    "--reason", "现有 card 不支持 AI 折叠摘要与命中词条高亮",
    "--query", "邮件卡片",
    "--based-on", "card,status-tag",
    "--page", "settings",
    "--owner", "designer-a"
  ]);
  assert.equal(created.status, 0, created.stderr);
  const payload = JSON.parse(created.stdout);
  assert.equal(payload.asset.id, "smart-search-summary");
  assert.equal(payload.asset.reusable, true);
  assert.ok(Array.isArray(payload.asset.reviewedCandidates) && payload.asset.reviewedCandidates.length > 0);
  assert.ok(fs.existsSync(path.join(project, "src/custom-assets/smart-search-summary/meta.json")));
  assert.ok(fs.existsSync(path.join(project, "src/custom-assets/smart-search-summary/index.js")));
  assert.ok(fs.existsSync(path.join(project, "src/custom-assets/smart-search-summary/styles.css")));

  // Duplicate ID must be rejected
  const dup = runScript("page.mjs", [
    "add-custom-asset",
    "--project", project,
    "--id", "smart-search-summary",
    "--name", "重复",
    "--reason", "测试重复"
  ]);
  assert.notEqual(dup.status, 0);
  assert.match(dup.stderr, /already exists/);

  const built = runScript("page.mjs", ["build", "--project", project]);
  assert.equal(built.status, 0, built.stderr);

  const report = checkPageProject(project);
  assert.equal(report.ok, true, JSON.stringify(report, null, 2));
  assert.equal(report.customAssets.length, 1);
  assert.equal(report.customAssets[0].id, "smart-search-summary");

  // Generated offline runtime includes the X-Ray inspector
  const bundle = fs.readFileSync(path.join(project, "public/library/runtime/app.js"), "utf8");
  assert.match(bundle, /data-tui-asset-inspector-panel/);
  assert.match(bundle, /inspect=assets/);
});

test("check-project validates custom asset meta, DOM tag, CSS scope, and promoted warnings", (t) => {
  const tmp = tempDir(t);
  const init = runScript("page.mjs", ["init", "--artifact-folder", tmp, "--name", "bad-asset", "--input", settingsInput]);
  assert.equal(init.status, 0, init.stderr);
  const { project } = JSON.parse(init.stdout);

  // 1. Missing meta.json
  fs.mkdirSync(path.join(project, "src/custom-assets/no-meta"), { recursive: true });
  fs.writeFileSync(path.join(project, "src/custom-assets/no-meta/index.js"), "export const x = 1;\n");

  // 2. Missing data-custom-asset tag + global CSS pollution
  const untagged = path.join(project, "src/custom-assets/untagged-widget");
  fs.mkdirSync(untagged, { recursive: true });
  fs.writeFileSync(path.join(untagged, "meta.json"), JSON.stringify({
    schemaVersion: 1,
    id: "untagged-widget",
    name: "未打标组件",
    category: "variant-gap",
    reason: "缺少变体"
  }, null, 2));
  fs.writeFileSync(path.join(untagged, "index.js"), "export function render() { return '<div>hi</div>'; }\n");
  fs.writeFileSync(path.join(untagged, "styles.css"), ".header { color: red; }\n");

  // 3. Promoted asset ID (already exists in Skill as official block 'card')
  const promoted = path.join(project, "src/custom-assets/card");
  fs.mkdirSync(promoted, { recursive: true });
  fs.writeFileSync(path.join(promoted, "meta.json"), JSON.stringify({
    schemaVersion: 1,
    id: "card",
    name: "旧自制卡片",
    category: "block-candidate",
    reason: "早期自制卡片"
  }, null, 2));
  fs.writeFileSync(path.join(promoted, "index.js"), "export const html = '<div data-custom-asset=\"card\"></div>';\n");

  const report = checkPageProject(project);
  assert.equal(report.ok, false);
  const errText = report.errors.join("\n");
  const warnText = report.warnings.join("\n");
  assert.match(errText, /INVALID_CUSTOM_ASSET_META.*no-meta/);
  assert.match(errText, /MISSING_CUSTOM_ASSET_TAG.*untagged-widget/);
  assert.match(errText, /GLOBAL_CSS_POLLUTION.*untagged-widget/);
  assert.match(warnText, /ASSET_PROMOTED.*card/);
});

test("audit-custom-assets aggregates custom assets across multiple projects and ranks by reuse", (t) => {
  const tmp = tempDir(t);
  const p1 = JSON.parse(runScript("page.mjs", ["init", "--artifact-folder", tmp, "--name", "proj-a", "--input", settingsInput]).stdout).project;
  const p2 = JSON.parse(runScript("page.mjs", ["init", "--artifact-folder", tmp, "--name", "proj-b", "--input", settingsInput]).stdout).project;

  runScript("page.mjs", ["add-custom-asset", "--project", p1, "--id", "smart-summary", "--name", "智慧摘要卡", "--reason", "缺 AI 摘要卡", "--based-on", "card"]);
  runScript("page.mjs", ["add-custom-asset", "--project", p1, "--id", "one-off-banner", "--name", "活动横幅", "--category", "business-only", "--reason", "一次性活动"]);
  runScript("page.mjs", ["add-custom-asset", "--project", p2, "--id", "smart-summary", "--name", "智慧摘要卡", "--reason", "缺 AI 摘要卡", "--based-on", "button"]);

  const report = auditCustomAssets([p1, p2]);
  assert.equal(report.scannedProjects, 2);
  assert.equal(report.uniqueCustomAssets, 2);
  assert.equal(report.totalInstances, 3);
  assert.equal(report.summary[0].id, "smart-summary");
  assert.equal(report.summary[0].projectCount, 2);
  assert.deepEqual(report.summary[0].basedOn, ["button", "card"]);

  const md = formatCustomAssetMarkdown(report);
  assert.match(md, /智慧摘要卡/);
  assert.match(md, /候选沉淀/);
  assert.match(md, /仅本业务保留/);

  const help = runScript("audit-custom-assets.mjs", ["--help"]);
  assert.equal(help.status, 0);
  assert.match(help.stdout, /audit-custom-assets\.mjs/);
});
