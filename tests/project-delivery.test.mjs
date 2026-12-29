import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { ROOT } from "../scripts/consumer-lib.mjs";
import { deriveProjectEntryName, hotalEntryName } from "../scripts/project-preview-host.mjs";
import { inspectDelivery } from "../scripts/delivery-entry.mjs";

const input = path.join(ROOT, "examples/settings/page-input.json");
const command = (args, options = {}) => spawnSync(process.execPath, [path.join(ROOT,"scripts/page.mjs"), ...args], {
  cwd: ROOT, encoding: "utf8", maxBuffer: 20 * 1024 * 1024, ...options
});
function setup(t) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "tui-artifact-folder-"));
  t.after(() => fs.rmSync(folder, { recursive: true, force: true }));
  return folder;
}
function success(result) {
  assert.equal(result.status, 0, result.stderr || result.stdout);
  return JSON.parse(result.stdout);
}

test("project init reserves folders and bilingual source only on request", t => {
  const folder = setup(t);
  const env = { ...process.env, ARTIFACT_FOLDER: folder };
  const first = success(command(["init","--name","coremail-demo","--input",input], { env }));
  const second = success(command(["init","--artifact-folder",folder,"--name","coremail-demo","--i18n"], { env }));
  assert.equal(first.project, path.join(fs.realpathSync(folder),"coremail-demo"));
  assert.equal(second.project, first.project + "-2");
  assert.equal(path.basename(first.plannedEntry), "index.coremail-demo.html");
  assert.ok(fs.statSync(path.join(first.source, "pages/settings")).isDirectory());
  assert.ok(fs.statSync(path.join(first.source, "api/mock")).isDirectory());
  assert.ok(!fs.existsSync(path.join(first.source, "i18n")));
  assert.ok(fs.existsSync(path.join(second.source,"i18n/locales/en.js")));
  assert.match(command(["init","--project-dir",first.project,"--name","coremail-demo"]).stderr,/already exists/);
});

test("build keeps legacy projects on their existing entry", t => {
  const folder = setup(t);
  fs.copyFileSync(input,path.join(folder,"page-input.json"));
  fs.writeFileSync(path.join(folder,"index.html"), '<!doctype html><html lang="zh-CN"><head><title>设置</title></head><body><div id="app"></div><script type="module" src="./main.js"></script></body></html>');
  const built = success(command(["build","--project",folder]));
  assert.equal(built.output,"index.html");
  assert.equal(inspectDelivery(folder).primaryEntry,"index.html");
  assert.ok(!fs.existsSync(path.join(folder,hotalEntryName)));
});

test("bilingual build failure keeps the last successful Hotal HTML", t => {
  const folder = setup(t);
  const { project } = success(command(["init","--artifact-folder",folder,"--name","bilingual-demo","--input",input,"--i18n"]));
  const report = success(command(["build","--project",project]));
  const expectedEntry = deriveProjectEntryName(project);
  assert.equal(report.output,expectedEntry);
  assert.equal(report.htmlPath,path.join(project,expectedEntry));
  assert.ok(fs.existsSync(path.join(project,"src/main.js")));
  assert.ok(fs.existsSync(path.join(project,"public/library/runtime/app.js")));
  const entry = path.join(project,expectedEntry);
  const previous = fs.readFileSync(entry,"utf8");
  fs.writeFileSync(path.join(project,"src/i18n/locales/zh-cn.js"),'export default {"msg.settings.panel.title":"设置"};');
  const rejected = command(["build","--project",project]);
  assert.notEqual(rejected.status,0);
  assert.match(rejected.stderr,/LOCALE_KEYS_MISMATCH.*msg.settings.panel.title/);
  assert.equal(fs.readFileSync(entry,"utf8"),previous);
  const delivery = inspectDelivery(project);
  assert.equal(delivery.primaryEntry,expectedEntry);
  assert.equal(delivery.status,"failed");
});

test("Pattern discovery lists compact Block uses and opens only the selected contract", () => {
  const discover = (...args) => spawnSync(process.execPath, [path.join(ROOT,"scripts/discover-page.mjs"), ...args], {
    cwd: ROOT, encoding: "utf8"
  });
  const inbox = success(discover("--task","邮箱工作台"));
  assert.equal(inbox.pattern,"pattern-b-three-pane");
  assert.ok(inbox.blockCandidates.every(block => block.when && !block.rules));
  assert.equal(inbox.block,undefined);
  for (const [id, region] of [["card", "secondary-list"], ["icon-button-group", "main-detail"]]) {
    assert.equal(success(discover("--task", "邮箱", "--block", id)).block.region, region);
    assert.equal(success(discover("--task", "设置", "--block", id)).block.region, "main-content");
  }
  const selected = success(discover("--task","邮箱工作台","--block","grouped-mail-list","--interaction","secondary-page"));
  assert.equal(selected.block.id,"grouped-mail-list");
  assert.ok(selected.block.rules.length);
  assert.equal(selected.secondaryPage.designSystem,"assets/design-system/design.md");
  assert.match(discover("--task","设置","--block","grouped-mail-list").stderr,/BLOCK_NOT_APPLICABLE/);
});
