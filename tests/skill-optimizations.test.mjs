import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function runNode(script, args = []) {
  return spawnSync(process.execPath, [path.join(ROOT, "scripts", script), ...args], {
    cwd: ROOT,
    encoding: "utf8",
    maxBuffer: 20 * 1024 * 1024
  });
}

test("all 49 components support dynamic parameters (zero specimen-only) and find reports truncated contexts", () => {
  const cat = JSON.parse(fs.readFileSync(path.join(ROOT, "consumer/catalog.json"), "utf8"));
  const specimenOnly = cat.components.filter(c => c.specimenOnly).map(c => c.id);
  assert.deepEqual(specimenOnly, []);

  const find = runNode("consumer.mjs", ["find", "搜索", "--limit", "5"]);
  assert.equal(find.status, 0, find.stderr);
  assert.match(find.stdout, /\(\+2 more/);
});

test("discover-page resolves expanded aliases and returns structured JSON for unknown tasks", () => {
  const matched = runNode("discover-page.mjs", ["--task", "设备列表管理"]);
  assert.equal(matched.status, 0, matched.stderr);
  const parsedMatched = JSON.parse(matched.stdout);
  assert.equal(parsedMatched.taskRoute, "record-management-workbench");

  const unknown = runNode("discover-page.mjs", ["--task", "完全不存在的外星任务XYZ"]);
  assert.equal(unknown.status, 0, unknown.stderr);
  const parsedUnknown = JSON.parse(unknown.stdout);
  assert.equal(parsedUnknown.matched, false);
  assert.equal(parsedUnknown.error, "NO_TASK_ROUTE_MATCH");
  assert.ok(Array.isArray(parsedUnknown.availableRoutes) && parsedUnknown.availableRoutes.length >= 4);
  assert.match(parsedUnknown.next, /discover-page\.mjs/);
});

test("all consumer CLIs support --help cleanly", () => {
  for (const script of ["discover-page.mjs", "consumer.mjs", "page.mjs", "fetch-icons.mjs", "work-plan.mjs", "business-module.mjs", "rebuild-skill.mjs", "check-project.mjs", "preview-components.mjs"]) {
    const res = runNode(script, ["--help"]);
    assert.equal(res.status, 0, `${script} --help failed: ${res.stderr}`);
    assert.ok(res.stdout.trim().length > 0, `${script} --help produced empty output`);
  }
});

test("offline component gallery preview is self-contained and server-free", async () => {
  const htmlPath = path.join(ROOT, "preview/index.text.html");
  assert.ok(fs.existsSync(htmlPath), "preview/index.text.html should exist");
  const html = fs.readFileSync(htmlPath, "utf8");
  assert.doesNotMatch(html, /<base\s/i);
  assert.doesNotMatch(html, /type="module"/i);
  assert.match(html, /\.\/assets\/app\.css/);
  assert.match(html, /\.\/assets\/gallery-data\.js/);
  assert.match(html, /\.\/assets\/app\.js/);
  for (const asset of ["app.css", "gallery-data.js", "app.js"]) {
    const file = path.join(ROOT, "preview/assets", asset);
    assert.ok(fs.existsSync(file) && fs.statSync(file).size > 1000, `missing or empty ${asset}`);
  }

  // Execute the bundled offline gallery script and render all 49 components (guards circular export hoisting).
  const dataSrc = fs.readFileSync(path.join(ROOT, "preview/assets/gallery-data.js"), "utf8");
  const appSrc = fs.readFileSync(path.join(ROOT, "preview/assets/app.js"), "utf8").replace("}__require(", "}globalThis.__TEST_REQ__=__require;__require(");
  const noop = () => {};
  const view = { MutationObserver: class { observe() {} disconnect() {} } };
  const doc = { defaultView: view, addEventListener: noop, removeEventListener: noop, styleSheets: [], querySelectorAll: () => [] };
  const el = () => ({ innerHTML: "", textContent: "", dataset: {}, className: "", hidden: false, style: {}, ownerDocument: doc, setAttribute: noop, removeAttribute: noop, addEventListener: noop, querySelector: () => el(), querySelectorAll: () => [], insertAdjacentHTML: noop, scrollIntoView: noop, replaceChildren: noop });
  const sandbox = {
    window: { addEventListener: noop, location: { hash: "" } },
    location: { hash: "" },
    document: { body: el(), querySelector: () => el(), querySelectorAll: () => [], createElement: () => el(), createDocumentFragment: () => ({ append: noop }) },
    ResizeObserver: class { observe() {} disconnect() {} },
    IntersectionObserver: class { observe() {} unobserve() {} disconnect() {} },
    console, setTimeout, clearTimeout, URL, Map, Set, Object, Array, JSON, Error, RegExp, Number, String, Boolean, Promise, Math, Date
  };
  sandbox.globalThis = sandbox;
  sandbox.self = sandbox;
  vm.runInNewContext(dataSrc + "\n" + appSrc, sandbox);
  let renderRuntime = null;
  for (let i = 0; i < 200; i++) {
    try {
      const m = sandbox.__TEST_REQ__(i);
      if (typeof m?.renderRuntimeHtmlComponent === "function" && typeof m?.renderHtmlComponent === "function") {
        renderRuntime = m.renderRuntimeHtmlComponent;
        break;
      }
    } catch {}
  }
  assert.ok(renderRuntime, "bundled gallery must expose renderRuntimeHtmlComponent");
  const { components } = sandbox.window.__TUI_GALLERY_DATA__.metadata;
  const { contracts } = sandbox.window.__TUI_GALLERY_DATA__;
  for (const c of components) {
    const full = contracts[c.id];
    const markup = renderRuntime(c.id, { specimens: full.specimens || [{ id: "default", variant: full.variants?.[0] || "default", state: "default" }], fixtureId: full.fixtureId });
    assert.ok(typeof markup === "string" && markup.length > 0, `component ${c.id} failed to render`);
  }
  await new Promise(resolve => setImmediate(resolve));
});

test("built project omits component wrappers, sets HTML title, passes check, and packages cleanly", t => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "tui-opt-"));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));

  const init = runNode("page.mjs", [
    "init", "--artifact-folder", tmp, "--name", "opt-settings",
    "--input", path.join(ROOT, "examples/settings/page-input.json")
  ]);
  assert.equal(init.status, 0, init.stderr);
  const { project } = JSON.parse(init.stdout);

  const build = runNode("page.mjs", ["build", "--project", project]);
  assert.equal(build.status, 0, build.stderr);

  // Build intermediates are stashed under .text-to-ui/build/ to keep project root GitHub-clean.
  assert.equal(fs.existsSync(path.join(project, "components")), false);
  assert.equal(fs.existsSync(path.join(project, "generated-page.js")), false);
  assert.equal(fs.existsSync(path.join(project, ".text-to-ui/build/components/button/index.js")), false);
  assert.equal(fs.existsSync(path.join(project, ".text-to-ui/build/components/button/contract.json")), false);
  assert.ok(fs.existsSync(path.join(project, ".text-to-ui/build/components/index.js")));

  // Static HTML title matches page-input title.
  const input = JSON.parse(fs.readFileSync(path.join(project, "page-input.json"), "utf8"));
  const entryName = fs.readdirSync(project).find((f) => /^index\.[a-z0-9-]+\.html$/.test(f));
  assert.ok(entryName);
  const html = fs.readFileSync(path.join(project, entryName), "utf8");
  assert.match(html, new RegExp(`<title>${input.title}</title>`));

  // check passes on clean project.
  const checkOk = runNode("page.mjs", ["check", "--project", project]);
  assert.equal(checkOk.status, 0, checkOk.stderr);
  assert.equal(JSON.parse(checkOk.stdout).ok, true);

  // package produces clean delivery folder without .text-to-ui or components/.
  const pkgOut = path.join(tmp, "opt-settings-delivery");
  const pkg = runNode("page.mjs", ["package", "--project", project, "--out", pkgOut]);
  assert.equal(pkg.status, 0, pkg.stderr);
  assert.ok(fs.existsSync(path.join(pkgOut, entryName)));
  assert.ok(fs.existsSync(path.join(pkgOut, "public/library/runtime/app.js")));
  assert.equal(fs.existsSync(path.join(pkgOut, ".text-to-ui")), false);
  assert.equal(fs.existsSync(path.join(pkgOut, "components")), false);

  // check catches direct mock import outside api/.
  const badFile = path.join(project, "src/pages", input.id, "bad.js");
  fs.mkdirSync(path.dirname(badFile), { recursive: true });
  fs.writeFileSync(badFile, 'import { items } from "../../api/mock/demo.js";\nexport const x = items;\n');
  const checkBad = runNode("page.mjs", ["check", "--project", project]);
  assert.equal(checkBad.status, 1);
  assert.match(checkBad.stdout, /DIRECT_MOCK_ACCESS/);
});

test("work-plan resume includes cross-group and detailActions interactions", t => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "tui-plan-"));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  fs.writeFileSync(path.join(tmp, "page-input.json"), JSON.stringify({
    schemaVersion: 1, id: "demo", title: "Demo", task: "邮件",
    groups: [
      { id: "list", region: "secondary-list", children: [{ id: "row-1", use: "list-card" }] },
      { id: "detail", region: "main-detail", children: [{ id: "body-1", text: "正文" }] }
    ],
    detailActions: [{ id: "delete", label: "删除", icon: "action/delete", behavior: "delete-mail" }],
    interactions: [
      { id: "select-mail", kind: "set-selected", triggers: ["row-1"], sourceGroup: "list", targetGroup: "detail", outcome: "显示详情" },
      { id: "delete-mail", kind: "component-native", outcome: "删除当前邮件" }
    ]
  }, null, 2));

  assert.equal(runNode("work-plan.mjs", ["init", "--project", tmp, "--modules", "detail"]).status, 0);
  const planFile = path.join(tmp, ".text-to-ui/work-plan.json");
  const plan = JSON.parse(fs.readFileSync(planFile, "utf8"));
  plan.steps[0].read = [{ path: "page-input.json", groups: ["detail"] }];
  fs.writeFileSync(planFile, JSON.stringify(plan, null, 2));

  const res = runNode("work-plan.mjs", ["resume", "--project", tmp]);
  assert.equal(res.status, 0, res.stderr);
  const slice = JSON.parse(res.stdout).inputSlices[0];
  const ids = slice.interactions.map(i => i.id).sort();
  assert.deepEqual(ids, ["delete-mail", "select-mail"]);
  assert.equal(slice.detailActions.length, 1);
});

test("fetch-icons --offline skips intranet probe immediately", t => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "tui-icons-"));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  fs.writeFileSync(path.join(tmp, "page-input.json"), JSON.stringify({ icon: "action/reply" }));
  const res = runNode("fetch-icons.mjs", ["--dir", tmp, "--offline"]);
  assert.equal(res.status, 0, res.stderr);
  assert.match(res.stdout, /ICONPLUS: offline-skipped/);
});

test("SKILL.md, README.md, and top-level references have no broken file links", () => {
  const files = [
    "SKILL.md",
    "README.md",
    ...fs.readdirSync(path.join(ROOT, "references")).filter(f => f.endsWith(".md")).map(f => "references/" + f)
  ];
  const broken = [];
  for (const file of files) {
    const content = fs.readFileSync(path.join(ROOT, file), "utf8");
    const dir = path.dirname(path.join(ROOT, file));
    for (const m of content.matchAll(/\[[^\]]+\]\(([^)#]+)(#[^)]+)?\)/g)) {
      const target = m[1];
      if (/^https?:|^mailto:/.test(target)) continue;
      if (!fs.existsSync(path.resolve(dir, target))) broken.push({ file, target });
    }
    for (const m of content.matchAll(/\b((?:references|scripts|assets|examples|maintenance|schemas)\/[A-Za-z0-9._/-]+\.(?:md|mjs|json|js|svg|css|html))\b/g)) {
      const target = m[1];
      if (target === "assets/icons.svg") continue;
      if (!fs.existsSync(path.join(ROOT, target))) broken.push({ file, target });
    }
  }
  assert.deepEqual(broken, []);
});

test("packages, apps, and scripts have zero circular or broken relative ESM imports", async () => {
  const { parse } = await import(path.join(ROOT, "vendor/acorn.mjs"));
  const walk = (dir, out = []) => {
    if (!fs.existsSync(dir)) return out;
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p, out);
      else if (/\.(?:m?js)$/.test(e.name)) out.push(p);
    }
    return out;
  };
  const files = ["packages", "apps", "scripts"].flatMap(r => walk(path.join(ROOT, r)));
  const graph = new Map();
  const broken = [];
  for (const abs of files) {
    const rel = path.relative(ROOT, abs).replaceAll(path.sep, "/");
    const ast = parse(fs.readFileSync(abs, "utf8"), { ecmaVersion: "latest", sourceType: "module" });
    const deps = [];
    for (const node of ast.body) {
      const spec = (node.type === "ImportDeclaration" || node.type === "ExportNamedDeclaration" || node.type === "ExportAllDeclaration") && node.source?.value;
      if (!spec || !spec.startsWith(".")) continue;
      const resolved = path.resolve(path.dirname(abs), spec);
      if (!fs.existsSync(resolved)) broken.push({ file: rel, spec });
      else deps.push(path.relative(ROOT, resolved).replaceAll(path.sep, "/"));
    }
    graph.set(rel, [...new Set(deps)]);
  }
  assert.deepEqual(broken, []);
  const cycles = [], state = new Map(), stack = [];
  const dfs = u => {
    state.set(u, 1); stack.push(u);
    for (const v of graph.get(u) || []) {
      if (state.get(v) === 1) cycles.push([...stack.slice(stack.indexOf(v)), v]);
      else if (!state.get(v)) dfs(v);
    }
    stack.pop(); state.set(u, 2);
  };
  for (const f of graph.keys()) if (!state.get(f)) dfs(f);
  assert.deepEqual(cycles, []);
});

test("previously specimen-only components render custom business parameters dynamically", async () => {
  const cases = [
    ["alert", { title: "立即处理", message: "磁盘告警XYZ" }, ["立即处理", "磁盘告警XYZ"]],
    ["alert-dialog", { title: "销毁实例？", description: "销毁说明XYZ", confirmLabel: "确认销毁", cancelLabel: "暂不" }, ["销毁实例？", "销毁说明XYZ", "确认销毁", "暂不"]],
    ["breadcrumb", { items: ["首页", "设备中心", "华东节点"] }, ["首页", "设备中心", "华东节点"]],
    ["context-menu", { label: "行操作", value: "菜单XYZ", items: ["置顶XYZ"] }, ["行操作", "菜单XYZ", "置顶XYZ"]],
    ["date-picker", { label: "上线日期", value: "2026-12-31" }, ["上线日期", "2026-12-31"]],
    ["dialog", { title: "发布确认", description: "发布说明XYZ", actionLayout: "single", confirmLabel: "开始发布" }, ["发布确认", "发布说明XYZ", "开始发布"]],
    ["hover-card", { label: "指标说明", value: "口径详情XYZ" }, ["指标说明", "口径详情XYZ"]],
    ["pagination", { label: "设备分页", value: 2, total: 5 }, ["设备分页", 'data-page="2" aria-current="page"', 'data-page="5"']],
    ["popover", { label: "筛选器", value: "按区域过滤XYZ" }, ["筛选器", "按区域过滤XYZ"]],
    ["semi-modal", { title: "编辑规则", description: "规则说明XYZ", size: "l", surface: "gray", mode: "modal" }, ["编辑规则", "规则说明XYZ", "l-gray-modal"]],
    ["tabs", { tabs: [{ id: "overview", label: "设备概览", content: "机房统计XYZ" }, { id: "alarms", label: "告警", content: "告警详情" }] }, ["设备概览", "机房统计XYZ", "告警"]],
    ["time-picker", { label: "定时任务", value: "14:45" }, ["定时任务", "14:45"]],
    ["tooltip", { label: "同步", value: "拉取最新配置XYZ" }, ["同步", "拉取最新配置XYZ"]],
    ["tree-view", { nodes: [{ id: "root", label: "华东机房XYZ", children: [{ id: "rack-1", label: "机柜A1" }] }], selectedId: "rack-1", expandedIds: ["root"] }, ["华东机房XYZ", "机柜A1"]]
  ];
  for (const [id, options, expected] of cases) {
    const mod = await import(path.join(ROOT, `packages/components-html/src/${id}/index.js`));
    const html = mod.render(options);
    for (const token of expected) {
      assert.ok(html.includes(token), `${id} output missing expected token: ${token}`);
    }
  }
});

test("consumer find ranks exact colloquial intents accurately and supports block/pattern types", () => {
  const topHit = (args) => {
    const res = runNode("consumer.mjs", ["find", ...args]);
    assert.equal(res.status, 0, res.stderr);
    return res.stdout.trim().split("\n")[0];
  };
  assert.match(topHit(["搜索框"]), /^search:/);
  assert.match(topHit(["单选框"]), /^radio:/);
  assert.match(topHit(["下拉框"]), /^select:/);
  assert.match(topHit(["toast"]), /^snackbar:/);
  assert.match(topHit(["抽屉"]), /^semi-modal:/);
  assert.match(topHit(["标签页"]), /^tabs:/);
  assert.match(topHit(["分组列表", "--type", "block"]), /^grouped-mail-list/);
  assert.match(topHit(["两栏布局", "--type", "pattern"]), /^pattern-a-two-pane/);
});

test("discover-page hits common enterprise tasks and disambiguates compound phrases", () => {
  const expected = [
    ["用户管理", "record-management-workbench"],
    ["订单管理", "record-management-workbench"],
    ["知识库", "record-management-workbench"],
    ["工单详情", "record-management-workbench"],
    ["客服工作台", "dashboard-or-settings"],
    ["数据分析看板", "dashboard-or-settings"],
    ["权限配置", "dashboard-or-settings"],
    ["个人中心", "dashboard-or-settings"],
    ["邮件设置页面", "dashboard-or-settings"],
    ["消息通知", "communication-workbench"],
    ["文档协同", "tool-workspace"]
  ];
  for (const [task, route] of expected) {
    const res = runNode("discover-page.mjs", ["--task", task]);
    assert.equal(res.status, 0, `${task}: ${res.stderr}`);
    const parsed = JSON.parse(res.stdout);
    assert.equal(parsed.taskRoute, route, `task "${task}" mapped to ${parsed.taskRoute || parsed.error}, expected ${route}`);
  }
});

test("project-icons scans primary-level and flat aliases and avoids forward keyword collision", async () => {
  const { requestedIcons, iconKeyword } = await import(path.join(ROOT, "scripts/project-icons.mjs"));
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "tui-icon-scan-"));
  try {
    fs.writeFileSync(path.join(tmp, "page-input.json"), JSON.stringify({
      items: [
        { icon: "primary-level/overview" },
        { icon: "action-add" },
        { iconName: "field-search" },
        { icon: "plus" }
      ]
    }));
    const found = requestedIcons(tmp);
    assert.ok(found.includes("primary-level/overview"), `missing primary-level/overview in ${found}`);
    assert.ok(found.includes("action/add"), `missing action/add in ${found}`);
    assert.ok(found.includes("field/search"), `missing field/search in ${found}`);
    assert.notEqual(iconKeyword("action/forward"), iconKeyword("navigation/forward"));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("49 component IDs match Pixso-critical baseline exactly", () => {
  const expectedIds = [
    "accordion", "alert", "alert-dialog", "attachment", "avatar", "badge",
    "breadcrumb", "button", "calendar", "checkbox", "chips", "collapsible",
    "color-picker", "combobox", "context-menu", "date-picker", "dialog",
    "dropdown-menu", "field", "form-field", "hover-card", "input", "label",
    "list-card", "native-select", "number-selector", "pagination",
    "popover", "primary-navigation-item", "progress", "radio", "radio-group",
    "search", "segmented-button", "select", "semi-modal", "sidebar", "slider",
    "snackbar", "status-tag", "sub-tabs", "switch", "table", "tabs", "textarea",
    "time-picker", "titlebar", "tooltip", "tree-view"
  ];
  const registry = JSON.parse(fs.readFileSync(path.join(ROOT, "packages/component-contracts/src/components.json"), "utf8"));
  const actualIds = registry.components.map(c => c.id).sort();
  assert.equal(actualIds.length, 49);
  assert.deepEqual(actualIds, expectedIds);
});

test("bindComponentInteractions is exported and wired into generated entries and CSS states/overflow rules exist", async () => {
  const pkgIndex = await import(path.join(ROOT, "packages/components-html/src/index.js"));
  assert.equal(typeof pkgIndex.bindComponentInteractions, "function");

  const genSource = fs.readFileSync(path.join(ROOT, "scripts/generate-html-page.mjs"), "utf8");
  assert.match(genSource, /bindComponentInteractions\(root\)/);

  const previewSource = fs.readFileSync(path.join(ROOT, "apps/component-gallery/preview-interactions.js"), "utf8");
  assert.match(previewSource, /bindComponentInteractions/);

  const css = fs.readFileSync(path.join(ROOT, "packages/component-styles/src/index.css"), "utf8");
  const requiredCssChecks = [
    /\.tui-slider:has\(input:focus-visible\)/,
    /\.tui-slider:has\(input:disabled\)/,
    /\.tui-snackbar__close:hover/,
    /\.tui-snackbar__close:focus-visible/,
    /\.tui-picker__trigger:focus-visible/,
    /\.tui-picker\[data-state="error"\] \.tui-picker__trigger/,
    /\.tui-switch:has\(input:disabled\)/,
    /\.tui-checkbox:has\(input:disabled\)/,
    /\.tui-radio:has\(input:disabled\)/,
    /\.tui-select:has\(:disabled\)/,
    /\.tui-calendar__days button:disabled/,
    /\.tui-tabs__list \[role="tab"\]:focus-visible/,
    /\.tui-tabs__list \[role="tab"\]:disabled/,
    /\.tui-pagination button:focus-visible/,
    /\.tui-pagination button:disabled/,
    /\.tui-breadcrumb a:focus-visible/,
    /\.tui-table tbody tr\.is-selected/,
    /\.tui-tabs__list\s*\{[^}]*overflow-x:\s*auto/,
    /\.tui-segmented-button\s*\{[^}]*overflow-x:\s*auto/,
    /\.tui-native-select__control\s*\{[^}]*min-width:\s*0/,
    /\.tui-color-picker\s*\{[^}]*min-width:\s*0/,
    /\.tui-tree-view\s*\{[^}]*min-width:\s*0/,
    /\.tui-sidebar-item \[data-slot="label"\][^}]*text-overflow:\s*ellipsis/
  ];
  for (const pattern of requiredCssChecks) {
    assert.match(css, pattern, `Missing CSS rule matching ${pattern}`);
  }
});

test("coremail-inbox builds offline bundle with shared component-interactions runtime", t => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "tui-coremail-"));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));

  const init = runNode("page.mjs", [
    "init", "--artifact-folder", tmp, "--name", "coremail-test",
    "--input", path.join(ROOT, "examples/coremail-inbox/page-input.json")
  ]);
  assert.equal(init.status, 0, init.stderr);
  const { project } = JSON.parse(init.stdout);
  fs.cpSync(path.join(ROOT, "examples/coremail-inbox/src"), path.join(project, "src"), { recursive: true, force: true });

  const build = runNode("page.mjs", ["build", "--project", project]);
  assert.equal(build.status, 0, build.stderr);

  const runtimeInteractions = path.join(project, ".text-to-ui/build/components/_runtime/packages/components-html/src/shared/component-interactions.js");
  assert.ok(fs.existsSync(runtimeInteractions), "generated project must include component-interactions.js");

  const appJs = fs.readFileSync(path.join(project, "public/library/runtime/app.js"), "utf8");
  assert.match(appJs, /bindComponentInteractions|interactionsBound/);
});

test("primary-navigation-sidebar block is registered, discoverable, renderable, and reused in pattern-baseline", async () => {
  const blocksIndex = JSON.parse(fs.readFileSync(path.join(ROOT, "references/blocks/index.json"), "utf8"));
  const block = blocksIndex.blocks.find(b => b.id === "primary-navigation-sidebar");
  assert.ok(block, "primary-navigation-sidebar should be registered in references/blocks/index.json");

  const findRes = runNode("consumer.mjs", ["find", "左侧导航", "--type", "block"]);
  assert.equal(findRes.status, 0, findRes.stderr);
  assert.match(findRes.stdout, /primary-navigation-sidebar/);

  const pkg = await import(path.join(ROOT, "packages/components-html/src/index.js"));
  assert.equal(typeof pkg.renderPrimaryNavigationSidebar, "function");
  assert.equal(typeof pkg.createPrimaryNavigationBlockSlots, "function");

  const html = pkg.renderPrimaryNavigationSidebar({
    brandLabel: "项目空间",
    primaryAction: { label: "新建项目", iconName: "action/add" },
    primaryCount: 4
  });
  assert.match(html, /data-block="primary-navigation-sidebar"/);
  assert.match(html, /data-variant="single-level"/);
  assert.match(html, /data-menu-variant="single"/);
  assert.match(html, /data-has-action="true"/);
  assert.match(html, /data-layout="two-column"/);
  assert.match(html, /data-component="titlebar"/);
  assert.match(html, /data-component="button"/);
  assert.match(html, /data-variant="secondary"/);
  assert.match(html, /data-mode="icon-text"/);
  assert.match(html, /Icon Text Button\/Secondary\/Default/);
  assert.match(html, /data-component="sidebar"/);
  assert.match(html, /data-component="primary-navigation-item"/);
  assert.match(html, /新建项目/);
  assert.doesNotMatch(html, /tui-block-primary-nav__footer/);

  const noActionHtml = pkg.renderPrimaryNavigationSidebar({
    variant: "single-level",
    showPrimaryAction: false,
    primaryCount: 3
  });
  assert.match(noActionHtml, /data-has-action="false"/);
  assert.doesNotMatch(noActionHtml, /tui-block-primary-nav__action/);
  assert.match(noActionHtml, /data-count="3"/);

  const groupedHtml = pkg.renderPrimaryNavigationSidebar({
    variant: "two-level",
    brandLabel: "任务工作台",
    primaryAction: { label: "新建任务", iconName: "action/add" },
    menuVariant: "grouped",
    primaryCount: 2
  });
  assert.match(groupedHtml, /data-block="primary-navigation-sidebar"/);
  assert.match(groupedHtml, /data-variant="two-level"/);
  assert.match(groupedHtml, /data-menu-variant="grouped"/);
  assert.match(groupedHtml, /data-menu-block="collapsible-navigation-group"/);
  assert.match(groupedHtml, /data-block="collapsible-navigation-group"/);
  assert.match(groupedHtml, /alice@company\.com/);
  assert.match(groupedHtml, /team@company\.com/);
  assert.match(groupedHtml, /data-layout="three-column"/);
  assert.match(groupedHtml, /data-component="primary-navigation-item"/);
  assert.match(groupedHtml, /data-count="2"/);
  assert.doesNotMatch(groupedHtml, /tui-block-primary-nav__footer/);

  assert.equal(typeof pkg.renderCollapsibleNavigationGroup, "function");
  const collapsibleBlock = pkg.renderCollapsibleNavigationGroup({
    groups: [
      { title: "业务组", items: [{ label: "总览", icon: "navigation/grid", selected: true }] },
      { label: "管理组", items: [{ label: "日志", icon: "object/file" }] }
    ]
  });
  assert.match(collapsibleBlock, /data-block="collapsible-navigation-group"/);
  assert.match(collapsibleBlock, /业务组/);
  assert.match(collapsibleBlock, /管理组/);

  assert.equal(typeof pkg.renderPrimaryNavigationBar, "function");
  for (const count of [1, 2, 3, 4]) {
    const bar = pkg.renderPrimaryNavigationBar({ count });
    assert.match(bar, new RegExp(`data-count="${count}"`));
    const buttonCount = (bar.match(/data-component="primary-navigation-item"/g) || []).length;
    assert.equal(buttonCount, count, `expected ${count} primary-navigation-item buttons`);
  }

  const slots = pkg.createPrimaryNavigationBlockSlots({
    primaryAction: { label: "新建任务", iconName: "action/add" },
    primaryItems: [{ label: "工作台", iconName: "navigation/grid", selected: true }]
  });
  assert.ok(slots["secondary-navigation-content"]);
  assert.ok(slots["global-primary-action"]);
  assert.ok(slots["primary-navigation-bottom"]);
  assert.match(slots["primary-navigation-bottom"], /data-component="primary-navigation-item"/);

  const componentStylesCss = fs.readFileSync(path.join(ROOT, "packages/component-styles/src/index.css"), "utf8");
  assert.match(componentStylesCss, /\.tui-block-primary-nav\s*\{[^}]*background:\s*var\(--color-sidebar-bg/);
  assert.match(componentStylesCss, /\.tui-block-primary-nav__action\s*\{[^}]*padding:\s*var\(--space-3,\s*8px\)\s+var\(--space-5,\s*16px\)\s+var\(--space-4,\s*12px\)/);

  const baselineSource = fs.readFileSync(path.join(ROOT, "apps/component-gallery/pattern-baseline.js"), "utf8");
  assert.match(baselineSource, /renderPrimaryNavigationSidebar/);
  assert.match(baselineSource, /primary-navigation-block/);
  assert.match(baselineSource, /variant:\s*"single-level"/);
  assert.match(baselineSource, /variant:\s*"two-level"/);
  assert.match(baselineSource, /region !== "primary-navigation"/);

  const runtimeSource = fs.readFileSync(path.join(ROOT, "packages/pattern-runtime/src/index.js"), "utf8");
  assert.match(runtimeSource, /tui-pattern-runtime--nav-block/);
  assert.match(runtimeSource, /tui-pattern-runtime__pane--block/);
});

test("titlebar segment presets cover standalone, two-column, and three-column layouts and gallery frame has no double sidebar bg", async () => {
  const pkg = await import(path.join(ROOT, "packages/components-html/src/index.js"));
  assert.equal(typeof pkg.renderTitlebarSegment, "function");

  const standalone = pkg.renderTitlebarSegment("standalone", { label: "项目设置", size: "small" });
  assert.match(standalone, /data-component="titlebar"/);
  assert.match(standalone, /data-layout="standalone"/);
  assert.match(standalone, /data-pane-role="global"/);
  assert.match(standalone, /data-slot="titlebar-action"/);

  const twoBrand = pkg.renderTitlebarSegment("brand", { label: "项目空间" });
  assert.match(twoBrand, /data-component="titlebar"/);
  assert.match(twoBrand, /data-layout="two-column"/);
  assert.match(twoBrand, /data-pane-role="primary-navigation"/);
  assert.doesNotMatch(twoBrand, /data-slot="titlebar-action"/);

  const twoEnd = pkg.renderTitlebarSegment("two-column-end", {
    paneTitle: "项目设置",
    mainContentLeading: { id: "back", label: "返回项目", icon: "navigation/back", buttonType: "icon" }
  });
  assert.match(twoEnd, /data-component="titlebar"/);
  assert.match(twoEnd, /data-layout="two-column"/);
  assert.match(twoEnd, /data-pane-role="final-pane"/);
  assert.match(twoEnd, /data-slot="main-content-title"/);
  assert.match(twoEnd, /data-slot="titlebar-action"/);

  const threeBrand = pkg.renderTitlebarSegment("brand", { layout: "three-column", label: "任务工作台" });
  assert.match(threeBrand, /data-component="titlebar"/);
  assert.match(threeBrand, /data-layout="three-column"/);
  assert.match(threeBrand, /data-pane-role="primary-navigation"/);

  const middleSearch = pkg.renderTitlebarSegment("middle", {
    slots: { "secondary-pane-content": { component: "search", props: { placeholder: "搜索任务" } } }
  });
  assert.match(middleSearch, /data-component="titlebar"/);
  assert.match(middleSearch, /data-layout="three-column"/);
  assert.match(middleSearch, /data-pane-role="secondary-pane"/);
  assert.match(middleSearch, /data-slot="secondary-pane-content"/);

  const middleTitle = pkg.renderTitlebarSegment("middle", { paneTitle: "会话列表" });
  assert.match(middleTitle, /data-component="titlebar"/);
  assert.match(middleTitle, /data-slot="secondary-pane-title"/);
  assert.match(middleTitle, /会话列表/);

  const middleSlotTitle = pkg.renderTitlebarSegment("middle", { slots: { "secondary-pane-title": "工单列表" } });
  assert.match(middleSlotTitle, /data-slot="secondary-pane-title"/);
  assert.match(middleSlotTitle, /工单列表/);

  const middleEmpty = pkg.renderTitlebarSegment("middle", {});
  assert.match(middleEmpty, /data-component="titlebar"/);
  assert.doesNotMatch(middleEmpty, /data-slot="secondary-pane-title"/);
  assert.doesNotMatch(middleEmpty, /data-slot="secondary-pane-content"/);

  const threeEnd = pkg.renderTitlebarSegment("three-column-end", {
    slots: { "main-detail-actions": [{ id: "reply", label: "回复", icon: "action/reply", buttonType: "icon-text-ghost" }] }
  });
  assert.match(threeEnd, /data-component="titlebar"/);
  assert.match(threeEnd, /data-layout="three-column"/);
  assert.match(threeEnd, /data-pane-role="final-pane"/);
  assert.match(threeEnd, /data-block="titlebar-action-overflow"/);
  assert.match(threeEnd, /data-slot="main-detail-actions"/);
  assert.match(threeEnd, /data-slot="titlebar-action"/);

  for (const size of ["medium", "large", "xlarge"]) {
    const sizedEnd = pkg.renderTitlebarSegment("three-column-end", {
      size,
      slots: { "main-detail-actions": [{ id: "reply", label: "回复", icon: "action/reply", buttonType: "icon" }] }
    });
    assert.match(sizedEnd, /data-block="titlebar-action-overflow"/, `size=${size} should include titlebar-action-overflow block`);
    assert.match(sizedEnd, /data-slot="main-detail-actions"/);
  }

  assert.equal(typeof pkg.renderTitlebarActionOverflow, "function");
  const overflowBlock = pkg.renderTitlebarActionOverflow({
    actions: [
      { id: "reply", label: "回复", icon: "action/reply", buttonType: "icon-text-ghost" },
      { id: "delete", label: "删除", icon: "action/delete", buttonType: "icon-text-ghost" }
    ]
  });
  assert.match(overflowBlock, /data-block="titlebar-action-overflow"/);
  assert.match(overflowBlock, /tui-advanced-menu__panel/);
  assert.match(overflowBlock, /tui-advanced-menu__item/);

  const galleryCss = fs.readFileSync(path.join(ROOT, "apps/component-gallery/styles/gallery.css"), "utf8");
  const frameMatch = galleryCss.match(/\.gallery-block-primary-nav-frame\s*\{([^}]*)\}/);
  assert.ok(frameMatch, ".gallery-block-primary-nav-frame rule should exist");
  assert.doesNotMatch(frameMatch[1], /--color-sidebar-bg/);
});

test("card block is registered with mail variant and preserves component IDs", async () => {
  const blocksIndex = JSON.parse(fs.readFileSync(path.join(ROOT, "references/blocks/index.json"), "utf8"));
  const cardBlock = blocksIndex.blocks.find(b => b.id === "card");
  assert.ok(cardBlock, "card block should be registered");
  assert.equal(cardBlock.title, "卡片");
  assert.ok(cardBlock.variants.some(v => v.id === "mail-single"));
  assert.ok(cardBlock.variants.some(v => v.id === "mail-multi"));

  const pkg = await import(path.join(ROOT, "packages/components-html/src/index.js"));
  assert.equal(typeof pkg.renderCard, "function");
  const mailHtml = pkg.renderCard({
    type: "mail",
    id: "meeting-notice",
    sender: "zhuyucheng",
    subject: "【会议通知】陕西代表处2026年工作计划评审会",
    preview: "会议空间 WeMeeting",
    time: "09:42",
    unread: true,
    encrypted: true,
    important: true,
    multiSelect: true,
    checked: true
  });
  assert.match(mailHtml, /data-block="card"/);
  assert.match(mailHtml, /data-card-type="mail"/);
  assert.match(mailHtml, /is-unread/);
  assert.match(mailHtml, /is-checked/);
  assert.match(mailHtml, /has-leading-bracket/);
  assert.match(mailHtml, /data-component="checkbox"/);
  assert.match(mailHtml, /zhuyucheng/);
});

test("button split-dropdown renders via formal entry and index.css has small icon rules without selection-dropdown", async () => {
  const pkg = await import(path.join(ROOT, "packages/components-html/src/index.js"));
  const splitHtml = pkg.renderHtmlComponent("button", { mode: "split-dropdown", label: "导出文件" });
  assert.match(splitHtml, /class="[^"]*tui-split-button[^"]*"/);
  assert.match(splitHtml, /data-component="button"/);
  assert.match(splitHtml, /导出文件/);

  const css = fs.readFileSync(path.join(ROOT, "packages/component-styles/src/index.css"), "utf8");
  assert.match(css, /\.tui-button--icon\[data-size="small"\]/);
  assert.doesNotMatch(css, /selection-dropdown/);
});

test("all dropdown and popup menus share the Dropdown Menu kernel and typography reset", async () => {
  const pkg = await import(path.join(ROOT, "packages/components-html/src/index.js"));
  const cases = [
    ["combobox", {}],
    ["form-field", { control: "select" }],
    ["button", { mode: "split-dropdown", label: "导出文件" }],
    ["attachment", {}],
    ["titlebar", { preset: "three-column-end", mainDetailActions: [{ id: "reply", label: "回复", icon: "action/reply" }] }],
    ["context-menu", {}]
  ];
  for (const [id, options] of cases) {
    const html = pkg.renderHtmlComponent(id, options);
    assert.match(html, /tui-advanced-menu__panel/, `${id} menu panel should use .tui-advanced-menu__panel`);
    assert.match(html, /tui-advanced-menu__item/, `${id} menu item should use .tui-advanced-menu__item`);
  }

  const contextHtml = pkg.renderHtmlComponent("context-menu", {});
  assert.match(contextHtml, /data-slot="leading"/, "context-menu default items should include leading icons");
  assert.match(contextHtml, /action\/copy|复制/, "context-menu default items should include copy");

  const contextPanelHtml = pkg.renderHtmlComponent("context-menu", { panelOnly: true });
  assert.match(contextPanelHtml, /tui-advanced-menu__panel/);
  assert.match(contextPanelHtml, /is-static-panel/);
  assert.match(contextPanelHtml, /data-slot="leading"/);

  const css = fs.readFileSync(path.join(ROOT, "packages/component-styles/src/index.css"), "utf8");
  assert.match(css, /\.tui-advanced-menu__panel\s*\{[^}]*font-family:\s*var\(--font-sans\);[^}]*font-size:\s*var\(--type-body-l-size\);[^}]*font-weight:\s*var\(--type-body-l-weight\);/);
  assert.match(css, /\.tui-advanced-menu__item\s*\{[^}]*font-family:\s*var\(--font-sans\);[^}]*font-size:\s*var\(--type-body-l-size\);[^}]*font-weight:\s*var\(--type-body-l-weight\);/);
  assert.match(css, /\.tui-select\[data-size="small"\] \.tui-advanced-menu__item\s*\{[^}]*font-size:\s*var\(--type-body-m-size\)/);
  assert.doesNotMatch(css, /\.tui-button-dropdown__item\s*\{[^}]*border-radius:\s*var\(--radius-popup-menu-item\)/);
  assert.doesNotMatch(css, /\.tui-titlebar__overflow-item\s*\{[^}]*border-radius:\s*var\(--radius-popup-menu-item\)/);
});

test("input tag-entry omits built-in label by default while form-field composes inline tag-entry with 16px gap", async () => {
  const pkg = await import(path.join(ROOT, "packages/components-html/src/index.js"));
  const pureTagEntry = pkg.renderHtmlComponent("input", { variant: "tag-entry", tags: ["林娜"] });
  assert.doesNotMatch(pureTagEntry, /tui-input-tag-entry__label/);
  assert.match(pureTagEntry, /data-component="input"/);
  assert.match(pureTagEntry, /aria-label="成员"/);
  assert.match(pureTagEntry, /data-tag-value="林娜"/);

  const compatTagEntry = pkg.renderHtmlComponent("input", { variant: "tag-entry", label: "参与成员", showLabel: true, tags: ["林娜"] });
  assert.match(compatTagEntry, /class="tui-input-tag-entry__label"/);
  assert.match(compatTagEntry, /参与成员/);

  const formFieldTagEntry = pkg.renderHtmlComponent("form-field", {
    surface: "gray",
    control: "tag-entry",
    label: "参与成员",
    tags: ["林娜"]
  });
  assert.match(formFieldTagEntry, /data-component="form-field"/);
  assert.match(formFieldTagEntry, /data-layout="inline"/);
  assert.match(formFieldTagEntry, /<span data-slot="label"[^>]*>参与成员<\/span>/);
  assert.match(formFieldTagEntry, /data-component="input"/);
  assert.match(formFieldTagEntry, /data-variant="tag-entry"/);
  assert.doesNotMatch(formFieldTagEntry, /tui-input-tag-entry__label/);

  const css = fs.readFileSync(path.join(ROOT, "packages/component-styles/src/index.css"), "utf8");
  assert.match(css, /\.tui-form-field\[data-layout="inline"\]\s*\{[^}]*display:\s*flex;[^}]*align-items:\s*center;[^}]*gap:\s*var\(--space-5\);/);
  assert.match(css, /\.tui-form-field\[data-layout="inline"\]\s*>\s*\[data-slot="label"\]\s*\{[^}]*flex:\s*0 0 auto;[^}]*white-space:\s*nowrap;[^}]*color:\s*var\(--color-text-muted\);/);
  assert.match(css, /\.tui-form-field\[data-layout="inline"\]\s*>\s*\.tui-form-field__control\s*\{[^}]*flex:\s*1 1 auto;[^}]*min-width:\s*0;/);
});

test("dropdown-menu contact variant and input underline variants render properly without breaking component IDs", async () => {
  const pkg = await import(path.join(ROOT, "packages/components-html/src/index.js"));
  const contactMenu = pkg.renderHtmlComponent("dropdown-menu", { panelOnly: true, variant: "contact" });
  assert.match(contactMenu, /data-component="dropdown-menu"/);
  assert.match(contactMenu, /tui-advanced-menu__panel/);
  assert.match(contactMenu, /tui-advanced-menu__section-title[^>]*data-typography-role="body-s"[^>]*>最近联系人</);
  assert.match(contactMenu, /tui-advanced-menu__item--contact/);
  assert.match(contactMenu, /data-component="avatar"[^>]*data-size="40"[^>]*data-tone="brand"/);
  assert.match(contactMenu, /data-component="avatar"[^>]*data-size="40"[^>]*data-tone="green"/);
  assert.match(contactMenu, /tui-advanced-menu__contact-primary[^>]*data-typography-role="subtitle-m"[^>]*>林娜 00124812</);
  assert.match(contactMenu, /tui-advanced-menu__contact-department[^>]*data-typography-role="body-s"[^>]*>终端设计部</);
  assert.match(contactMenu, /tui-advanced-menu__contact-email[^>]*data-typography-role="body-s"[^>]*>linna@company\.com</);
  assert.match(contactMenu, /data-search-text="林娜 00124812 终端设计部 linna@company\.com"/);
  assert.match(contactMenu, /tui-advanced-menu__contact-list/);
  assert.match(contactMenu, /tui-advanced-menu__contact-footer/);
  assert.match(contactMenu, /tui-advanced-menu__divider[^>]*role="separator"/);
  assert.match(contactMenu, /从通讯录选择/);

  const statusTag = pkg.renderHtmlComponent("status-tag", { label: "在线", tone: "success" });
  assert.match(statusTag, /data-component="status-tag"/);
  assert.match(statusTag, /tui-status-tag--success/);
  assert.match(statusTag, /tui-status-tag__dot/);
  assert.match(statusTag, />在线</);

  const underlineTextPlain = pkg.renderHtmlComponent("input", {
    variant: "underline-text",
    placeholder: "请输入会议主题"
  });
  assert.match(underlineTextPlain, /data-component="input"/);
  assert.match(underlineTextPlain, /tui-input--underline/);
  assert.doesNotMatch(underlineTextPlain, /role="listbox"/);
  assert.doesNotMatch(underlineTextPlain, /tui-input-tag-entry__menu/);

  const underlineText = pkg.renderHtmlComponent("input", {
    variant: "underline-text",
    placeholder: "请输入会议主题",
    trailingSelect: { value: "全部", items: ["全部", "主题", "内容"] }
  });
  assert.match(underlineText, /data-component="input"/);
  assert.match(underlineText, /tui-input--underline/);
  assert.doesNotMatch(underlineText, /tui-input-tag-entry__menu/);
  assert.match(underlineText, /tui-input-underline__trailing/);
  assert.match(underlineText, /data-surface="gray"[^>]*data-size="small"/);

  const underlinePeople = pkg.renderHtmlComponent("input", {
    variant: "underline-people",
    label: "参与成员",
    tags: ["林娜"]
  });
  assert.match(underlinePeople, /data-component="input"/);
  assert.match(underlinePeople, /data-variant="tag-entry"/);
  assert.match(underlinePeople, /tui-input-tag-entry__contacts/);
  assert.match(underlinePeople, /tui-advanced-menu__section-title[^>]*>最近联系人</);
  assert.match(underlinePeople, /tui-advanced-menu__item--contact/);
  assert.match(underlinePeople, /data-search-text="王昊 00239105 基础平台部 wanghao@company\.com"/);
  assert.match(underlinePeople, /data-tag-value="林娜"/);

  const css = fs.readFileSync(path.join(ROOT, "packages/component-styles/src/index.css"), "utf8");
  assert.match(css, /\.tui-input-underline__editor,\s*\.tui-input-tag-entry__editor\s*\{[^}]*border-bottom:\s*0\.5px solid var\(--color-border\);/);
  assert.match(css, /\.tui-input--tag-entry\[data-state="focus"\] \.tui-input-tag-entry__editor\s*\{[^}]*border-bottom:\s*0\.5px solid var\(--color-primary\);[^}]*box-shadow:\s*none;/);
  assert.match(css, /\.tui-input-tag-entry__contacts\s*\{[^}]*display:\s*none;/);
  assert.match(css, /\.tui-input--tag-entry\[data-state="focus"\] \.tui-input-tag-entry__contacts\s*\{[^}]*display:\s*inline-flex;/);
  assert.match(css, /\.tui-advanced-menu__section-title\s*\{/);
  assert.match(css, /\.tui-advanced-menu__item--contact\s*\{/);
  assert.match(css, /\.tui-advanced-menu__divider\s*\{/);
});

test("pattern runtime renders primary-navigation-block without shell slot errors and adds draggable resizers on three-pane layout", async () => {
  const { createPatternRuntime, bindPatternPaneResizers } = await import(path.join(ROOT, "packages/pattern-runtime/src/index.js"));
  const registry = JSON.parse(fs.readFileSync(path.join(ROOT, "assets/design-system/pattern-contracts.json"), "utf8"));
  assert.equal(typeof bindPatternPaneResizers, "function");

  for (const patternId of ["pattern-a-two-pane", "pattern-b-three-pane"]) {
    const runtime = createPatternRuntime({
      registry,
      patternId,
      mode: "runtime",
      slots: {
        "global-title-layer": "<div class=\"tui-pattern-runtime__title-segments\"></div>",
        "primary-navigation-block": "<aside data-block=\"primary-navigation-sidebar\"></aside>"
      }
    });
    const html = runtime.render();
    assert.match(html, /tui-pattern-runtime__pane--block/);
    if (patternId === "pattern-b-three-pane") {
      assert.match(html, /data-pattern-resizer="primary-navigation"/);
      assert.match(html, /data-pattern-resizer="secondary-list"/);
    }
  }
});

test("primary-navigation-sidebar supports collapse toggle, 64px rail, gray avatar switcher, and vertical primary bar", async () => {
  const pkg = await import(path.join(ROOT, "packages/components-html/src/index.js"));
  const grayAvatar = pkg.renderHtmlComponent("avatar", { name: "alice@company.com", size: 40, tone: "neutral" });
  assert.match(grayAvatar, /data-size="40"[^>]*data-tone="neutral"/);

  const verticalBar = pkg.renderPrimaryNavigationBar({ count: 3, orientation: "vertical" });
  assert.match(verticalBar, /data-orientation="vertical"/);

  const collapsedNav = pkg.renderPrimaryNavigationSidebar({
    variant: "two-level",
    brandLabel: "邮件",
    menuVariant: "grouped",
    collapsed: true
  });
  assert.match(collapsedNav, /data-collapsed="true"/);
  assert.match(collapsedNav, /data-nav-collapse-toggle/);
  assert.match(collapsedNav, /data-variant="secondary-brand"/);
  assert.match(collapsedNav, /data-nav-group-rail/);
  assert.match(collapsedNav, /data-nav-group-avatar-trigger/);
  assert.match(collapsedNav, /data-tone="neutral"/);
  assert.match(collapsedNav, /data-nav-group-menu/);
  assert.match(collapsedNav, /tui-sidebar" data-sidebar-layout="items" data-collapsed="true"/);
  assert.match(collapsedNav, /data-orientation="vertical"/);

  const collapsedSidebarItem = pkg.renderHtmlComponent("sidebar", {
    collapsed: true,
    items: [{ label: "共享", icon: "action/more", children: ["全部共享", "我发起的"] }]
  });
  assert.match(collapsedSidebarItem, /data-variant="collapsed"/);
  assert.match(collapsedSidebarItem, /data-sidebar-collapsed-trigger="true"/);
  assert.match(collapsedSidebarItem, /tui-sidebar-item__submenu/);
});
