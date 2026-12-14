import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { ROOT } from "../scripts/consumer-lib.mjs";
import { coremailEntryName } from "../scripts/project-preview-host.mjs";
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
  assert.equal(path.basename(first.plannedEntry), coremailEntryName);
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
  assert.ok(!fs.existsSync(path.join(folder,coremailEntryName)));
});

test("bilingual build failure keeps the last successful Coremail HTML", t => {
  const folder = setup(t);
  const { project } = success(command(["init","--artifact-folder",folder,"--name","bilingual-demo","--input",input,"--i18n"]));
  const report = success(command(["build","--project",project]));
  assert.equal(report.output,coremailEntryName);
  const entry = path.join(project,coremailEntryName);
  const previous = fs.readFileSync(entry,"utf8");
  fs.writeFileSync(path.join(project,"src/i18n/locales/zh-cn.js"),'export default {"msg.settings.panel.title":"设置"};');
  const rejected = command(["build","--project",project]);
  assert.notEqual(rejected.status,0);
  assert.match(rejected.stderr,/LOCALE_KEYS_MISMATCH.*msg.settings.panel.title/);
  assert.equal(fs.readFileSync(entry,"utf8"),previous);
  const delivery = inspectDelivery(project);
  assert.equal(delivery.primaryEntry,coremailEntryName);
  assert.equal(delivery.status,"failed");
});
