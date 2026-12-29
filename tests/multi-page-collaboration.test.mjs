import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { ROOT } from "../scripts/consumer-lib.mjs";
import { checkPageProject } from "../scripts/check-project.mjs";

const settingsInput = path.join(ROOT, "examples/settings/page-input.json");
const runPage = (args) => spawnSync(process.execPath, [path.join(ROOT, "scripts/page.mjs"), ...args], {
  cwd: ROOT,
  encoding: "utf8",
  maxBuffer: 20 * 1024 * 1024
});

function tempDir(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "tui-multipage-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test("init creates .gitignore and add-page scaffolds isolated merge-safe pages", (t) => {
  const tmp = tempDir(t);
  const init = runPage(["init", "--artifact-folder", tmp, "--name", "team-app", "--input", settingsInput]);
  assert.equal(init.status, 0, init.stderr);
  const { project } = JSON.parse(init.stdout);

  const gitignore = path.join(project, ".gitignore");
  assert.ok(fs.existsSync(gitignore), ".gitignore should be scaffolded on init");
  assert.match(fs.readFileSync(gitignore, "utf8"), /\.text-to-ui\//);

  const cal = runPage(["add-page", "--project", project, "--page", "calendar", "--label", "日历", "--icon", "primary-level/calendar"]);
  assert.equal(cal.status, 0, cal.stderr);
  const ct = runPage(["add-page", "--project", project, "--page", "contacts", "--label", "联系人", "--icon", "primary-level/contacts"]);
  assert.equal(ct.status, 0, ct.stderr);

  assert.ok(fs.existsSync(path.join(project, "src/pages/calendar/index.js")));
  assert.ok(fs.existsSync(path.join(project, "src/pages/calendar/styles.css")));
  assert.ok(fs.existsSync(path.join(project, "src/api/calendar.js")));
  assert.ok(fs.existsSync(path.join(project, "src/api/mock/calendar.js")));
  assert.ok(fs.existsSync(path.join(project, "src/pages/contacts/index.js")));

  // Re-adding an existing page must refuse to overwrite.
  const dup = runPage(["add-page", "--project", project, "--page", "calendar"]);
  assert.notEqual(dup.status, 0);
  assert.match(dup.stderr, /already exists/);

  fs.writeFileSync(path.join(project, "project-contract.json"), JSON.stringify({
    schemaVersion: 1,
    project: "team-app",
    skillVersion: JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8")).version,
    pages: [
      { id: "calendar", label: "日历", icon: "primary-level/calendar" },
      { id: "contacts", label: "联系人", icon: "primary-level/contacts" }
    ]
  }, null, 2));

  const built = runPage(["build", "--project", project]);
  assert.equal(built.status, 0, built.stderr);

  const report = checkPageProject(project);
  assert.equal(report.ok, true, JSON.stringify(report, null, 2));
  assert.deepEqual(report.errors, []);
  assert.ok(report.pages.includes("calendar") && report.pages.includes("contacts"));
});

test("business module imports official Skill Block directly without copying into src/", (t) => {
  const tmp = tempDir(t);
  const input = JSON.parse(fs.readFileSync(settingsInput, "utf8"));
  input.groups[1].module = {
    source: "src/pages/settings/schedule-panel.js",
    stylesheet: "src/pages/settings/schedule-panel.css",
    missingCapability: "动态渲染日程卡片",
    registryQueries: ["日程卡片"],
    reviewedCandidates: []
  };
  const inputPath = path.join(tmp, "input.json");
  fs.writeFileSync(inputPath, JSON.stringify(input, null, 2));

  const init = runPage(["init", "--artifact-folder", tmp, "--name", "block-import-demo", "--input", inputPath]);
  assert.equal(init.status, 0, init.stderr);
  const { project } = JSON.parse(init.stdout);

  fs.writeFileSync(path.join(project, "src/pages/settings/schedule-panel.js"), [
    'import { renderScheduleCard } from "@text-to-ui/components-html/blocks/card";',
    "export function mount(host) {",
    '  const box = host.ownerDocument.createElement("div");',
    '  box.className = "p-settings-cards";',
    '  box.innerHTML = renderScheduleCard({ title: "项目例会", time: "10:00", color: "blue" });',
    "  host.append(box);",
    "  return () => box.remove();",
    "}",
    ""
  ].join("\n"));
  fs.writeFileSync(path.join(project, "src/pages/settings/schedule-panel.css"), [
    '[data-page="settings"] .p-settings-cards {',
    "  display: grid;",
    "  gap: var(--space-3);",
    "}",
    ""
  ].join("\n"));

  const built = runPage(["build", "--project", project]);
  assert.equal(built.status, 0, built.stderr);
  const report = checkPageProject(project);
  assert.equal(report.ok, true, JSON.stringify(report, null, 2));
  const bundle = fs.readFileSync(path.join(project, "public/library/runtime/app.js"), "utf8");
  assert.match(bundle, /项目例会/);
});

test("check-project blocks cross-page imports, component copies, CSS pollution/collisions, and shell event overwrites", (t) => {
  const tmp = tempDir(t);
  const init = runPage(["init", "--artifact-folder", tmp, "--name", "guardrail-demo", "--input", settingsInput]);
  assert.equal(init.status, 0, init.stderr);
  const { project } = JSON.parse(init.stdout);

  assert.equal(runPage(["add-page", "--project", project, "--page", "calendar", "--label", "日历"]).status, 0);
  assert.equal(runPage(["add-page", "--project", project, "--page", "contacts", "--label", "联系人"]).status, 0);

  // 1. Cross-page import + shell onclick overwrite + untracked global listener
  fs.writeFileSync(path.join(project, "src/pages/calendar/index.js"), [
    'import { mount as otherMount } from "../contacts/index.js";',
    "export function initBad(pane) {",
    "  pane.onclick = () => otherMount;",
    '  document.addEventListener("keydown", () => {});',
    "}",
    ""
  ].join("\n"));

  // 2. Global CSS pollution + cross-page unscoped class collision
  fs.writeFileSync(path.join(project, "src/pages/calendar/styles.css"), [
    ":root { --cal-leak: 1px; }",
    "button { padding: 0; }",
    ".toolbar { display: flex; }",
    ".shared-tile { display: grid; }",
    ""
  ].join("\n"));
  fs.writeFileSync(path.join(project, "src/pages/contacts/styles.css"), [
    ".shared-tile { display: flex; }",
    ""
  ].join("\n"));

  // 3. Duplicated managed Skill component folder
  fs.mkdirSync(path.join(project, "src/skill/blocks"), { recursive: true });
  fs.writeFileSync(path.join(project, "src/skill/blocks/card.js"), "export const x = 1;\n");

  // 4. Stale contract skillVersion
  fs.writeFileSync(path.join(project, "project-contract.json"), JSON.stringify({
    schemaVersion: 1,
    project: "guardrail-demo",
    skillVersion: "0.0.1",
    pages: [
      { id: "calendar", label: "日历" },
      { id: "contacts", label: "联系人" }
    ]
  }, null, 2));

  const report = checkPageProject(project);
  assert.equal(report.ok, false);
  const errText = report.errors.join("\n");
  const warnText = report.warnings.join("\n");

  assert.match(errText, /CROSS_PAGE_IMPORT/);
  assert.match(errText, /SHELL_EVENT_OVERWRITE/);
  assert.match(errText, /DUPLICATED_SKILL_COMPONENT/);
  assert.match(errText, /GLOBAL_CSS_POLLUTION.*:root/);
  assert.match(errText, /GLOBAL_CSS_POLLUTION.*button/);
  assert.match(errText, /GLOBAL_CSS_POLLUTION.*\.toolbar/);
  assert.match(errText, /CSS_CLASS_COLLISION.*\.shared-tile/);
  assert.match(errText, /MISSING_PAGE_MOUNT.*calendar/);
  assert.match(warnText, /POTENTIAL_LISTENER_LEAK/);
  assert.match(warnText, /SKILL_VERSION_MISMATCH/);
});
