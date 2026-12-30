#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { parse } from "../vendor/acorn.mjs";
import { verifyProjectLocales } from "./project-locales.mjs";
import { inspectDelivery } from "./delivery-entry.mjs";
import { officialBlockIds } from "./page-runtime-paths.mjs";

const SKILL_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SKILL_VERSION = JSON.parse(fs.readFileSync(path.join(SKILL_ROOT, "package.json"), "utf8")).version;
const CUSTOM_ASSET_CATEGORIES = new Set(["block-candidate", "variant-gap", "business-only"]);

function loadOfficialAssetIds() {
  const ids = new Set(officialBlockIds);
  const catalogPath = path.join(SKILL_ROOT, "consumer/catalog.json");
  if (fs.existsSync(catalogPath)) {
    const catalog = JSON.parse(fs.readFileSync(catalogPath, "utf8"));
    for (const c of catalog.components || []) if (c.id) ids.add(c.id);
  }
  return ids;
}

const GENERIC_BARE_CLASSES = new Set([
  "header", "footer", "nav", "navbar", "sidebar", "toolbar", "topbar", "titlebar",
  "main", "content", "container", "wrapper", "layout", "panel", "pane", "section",
  "group", "card", "list", "item", "row", "col", "column", "grid", "table", "cell",
  "title", "subtitle", "label", "text", "desc", "description", "meta", "badge",
  "tag", "chip", "pill", "btn", "button", "actions", "action", "icon", "avatar",
  "logo", "search", "input", "field", "form", "select", "tabs", "tab", "menu",
  "dropdown", "popup", "popover", "tooltip", "modal", "dialog", "drawer", "overlay",
  "backdrop", "mask", "empty", "loading", "error", "status", "notice", "toast",
  "alert", "divider", "separator", "body", "head", "box", "block", "active",
  "selected", "disabled", "hidden", "open", "close"
]);

const SHARED_EVENT_TARGETS = new Set([
  "document", "window", "globalThis", "pane", "root", "shell", "sidebar"
]);

const DOM_EVENT_PROP = /^on(?:click|dblclick|keydown|keyup|keypress|mousedown|mouseup|mousemove|pointerdown|pointerup|input|change|submit|focus|blur|resize|scroll|hashchange|popstate|contextmenu)$/;

const BUILD_INTERMEDIATE_PATTERNS = [
  /^\.text-to-ui\//,
  /^components\//,
  /^styles\//,
  /^generated-page\.js$/,
  /^generated-entry\.js$/,
  /^html-page-manifest\.json$/,
  /^ui-scene\.json$/,
  /^titlebar-scene\.json$/,
  /^component-usage\.json$/
];

function listFiles(dir, base = dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isSymbolicLink() || entry.name.startsWith(".")) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) listFiles(full, base, out);
    else if (entry.isFile()) out.push(path.relative(base, full).replaceAll(path.sep, "/"));
  }
  return out;
}

function pageOwnerOf(rel) {
  const match = rel.match(/^pages\/([a-z][a-z0-9-]*)\//);
  return match ? match[1] : null;
}

function stripCssComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, "");
}

function extractCssRuleSelectors(css) {
  const clean = stripCssComments(css);
  const selectors = [];
  let i = 0;
  const len = clean.length;

  function skipBlock() {
    let depth = 1;
    while (i < len && depth > 0) {
      const ch = clean[i++];
      if (ch === '"' || ch === "'") {
        const quote = ch;
        while (i < len && clean[i] !== quote) {
          if (clean[i] === "\\") i++;
          i++;
        }
        i++;
      } else if (ch === "{") depth++;
      else if (ch === "}") depth--;
    }
  }

  function scan(inGroup) {
    let start = i;
    while (i < len) {
      const ch = clean[i];
      if (ch === '"' || ch === "'") {
        const quote = ch;
        i++;
        while (i < len && clean[i] !== quote) {
          if (clean[i] === "\\") i++;
          i++;
        }
        i++;
        continue;
      }
      if (ch === "}") {
        if (inGroup) { i++; return; }
        i++;
        start = i;
        continue;
      }
      if (ch === ";") {
        i++;
        start = i;
        continue;
      }
      if (ch === "{") {
        const prelude = clean.slice(start, i).trim();
        i++;
        if (prelude.startsWith("@")) {
          if (/^@(?:media|supports|container|layer|scope|document)\b/i.test(prelude)) {
            scan(true);
          } else {
            skipBlock();
          }
        } else {
          if (prelude) {
            for (const sel of splitSelectorList(prelude)) {
              if (sel) selectors.push(sel);
            }
          }
          skipBlock();
        }
        start = i;
        continue;
      }
      i++;
    }
  }

  scan(false);
  return selectors;
}

function splitSelectorList(prelude) {
  const result = [];
  let current = "";
  let paren = 0;
  let bracket = 0;
  for (let i = 0; i < prelude.length; i++) {
    const ch = prelude[i];
    if (ch === "(") paren++;
    else if (ch === ")") paren = Math.max(0, paren - 1);
    else if (ch === "[") bracket++;
    else if (ch === "]") bracket = Math.max(0, bracket - 1);
    else if (ch === "," && paren === 0 && bracket === 0) {
      result.push(current.trim());
      current = "";
      continue;
    }
    current += ch;
  }
  if (current.trim()) result.push(current.trim());
  return result;
}

function leadingCompound(selector) {
  let out = "";
  let paren = 0;
  let bracket = 0;
  for (let i = 0; i < selector.length; i++) {
    const ch = selector[i];
    if (ch === "(") paren++;
    else if (ch === ")") paren = Math.max(0, paren - 1);
    else if (ch === "[") bracket++;
    else if (ch === "]") bracket = Math.max(0, bracket - 1);
    else if (paren === 0 && bracket === 0 && (/\s/.test(ch) || ch === ">" || ch === "+" || ch === "~")) {
      break;
    }
    out += ch;
  }
  return out.trim();
}

function walkAst(node, visit, parent = null) {
  if (!node || typeof node !== "object") return;
  visit(node, parent);
  for (const [k, v] of Object.entries(node)) {
    if (k === "start" || k === "end" || k === "loc") continue;
    if (Array.isArray(v)) {
      for (const item of v) walkAst(item, visit, node);
    } else if (v && typeof v === "object" && typeof v.type === "string") {
      walkAst(v, visit, node);
    }
  }
}

function inspectJsModule(absPath, rel, srcRoot, pageId, errors, warnings) {
  const text = fs.readFileSync(absPath, "utf8");
  const specifiers = [];
  let hasMountExport = false;
  let hasGlobalListener = false;
  let hasListenerCleanup = false;
  let hasSetInterval = false;
  let hasClearInterval = false;

  let ast = null;
  if (/\.(?:m?js)$/.test(rel)) {
    try {
      ast = parse(text, { ecmaVersion: "latest", sourceType: "module", locations: true });
    } catch {
      ast = null;
    }
  }

  if (ast) {
    walkAst(ast, (node) => {
      if ((node.type === "ImportDeclaration" || node.type === "ExportNamedDeclaration" || node.type === "ExportAllDeclaration") && node.source?.value) {
        specifiers.push(node.source.value);
      }
      if (node.type === "ImportExpression" && node.source?.type === "Literal" && typeof node.source.value === "string") {
        specifiers.push(node.source.value);
      }
      if (node.type === "ExportNamedDeclaration") {
        if (node.declaration?.type === "FunctionDeclaration" && node.declaration.id?.name === "mount") {
          hasMountExport = true;
        } else if (node.declaration?.type === "VariableDeclaration") {
          for (const d of node.declaration.declarations) {
            if (d.id?.type === "Identifier" && d.id.name === "mount") hasMountExport = true;
          }
        }
        for (const spec of node.specifiers || []) {
          if ((spec.exported?.name || spec.exported?.value) === "mount") hasMountExport = true;
        }
      }
      if (pageId && node.type === "AssignmentExpression" && node.operator === "=" && node.left?.type === "MemberExpression" && !node.left.computed) {
        const prop = node.left.property?.name || "";
        if (DOM_EVENT_PROP.test(prop)) {
          const obj = node.left.object;
          let targetName = null;
          if (obj?.type === "Identifier" && SHARED_EVENT_TARGETS.has(obj.name)) {
            targetName = obj.name;
          } else if (
            obj?.type === "MemberExpression" && !obj.computed &&
            ((obj.object?.type === "Identifier" && obj.object.name === "document" && (obj.property?.name === "body" || obj.property?.name === "documentElement")) ||
              obj.property?.name === "ownerDocument")
          ) {
            targetName = `${obj.object?.name || "host"}.${obj.property.name}`;
          }
          if (targetName) {
            const line = node.loc?.start?.line ?? 0;
            errors.push(`SHELL_EVENT_OVERWRITE: src/${rel}:${line} overwrites shared ${targetName}.${prop}; use addEventListener with cleanup in unmount()`);
          }
        }
      }
      if (pageId && node.type === "CallExpression") {
        if (node.callee?.type === "MemberExpression" && !node.callee.computed) {
          const method = node.callee.property?.name;
          const objName = node.callee.object?.type === "Identifier"
            ? node.callee.object.name
            : node.callee.object?.type === "MemberExpression" ? node.callee.object.property?.name : null;
          if (method === "addEventListener" && ["document", "doc", "window", "globalThis", "ownerDocument"].includes(objName)) {
            hasGlobalListener = true;
            const opts = node.arguments?.[2];
            if (opts?.type === "ObjectExpression" && opts.properties.some((p) => p.key?.name === "signal" || p.key?.name === "once")) {
              hasListenerCleanup = true;
            }
          }
          if (method === "removeEventListener" || method === "abort") hasListenerCleanup = true;
        }
        if (node.callee?.type === "Identifier") {
          if (node.callee.name === "setInterval") hasSetInterval = true;
          if (node.callee.name === "clearInterval") hasClearInterval = true;
        }
      }
      if (pageId && node.type === "NewExpression" && node.callee?.type === "Identifier" && node.callee.name === "AbortController") {
        hasListenerCleanup = true;
      }
    });
  } else {
    for (const m of text.matchAll(/(?:from\s+|import\s*\(\s*)['"]([^'"]+)['"]/g)) {
      specifiers.push(m[1]);
    }
    if (/export\s+(?:async\s+)?(?:function|const|let)\s+mount\b/.test(text)) hasMountExport = true;
  }

  for (const spec of specifiers) {
    if (!/(^|\/)api\//.test(rel) && /(^|\/)mock\//.test(spec)) {
      errors.push(`DIRECT_MOCK_ACCESS: src/${rel} imports mock directly; route through api/`);
    }
    if (pageId && spec.startsWith(".")) {
      const resolved = path.resolve(path.dirname(absPath), spec);
      const relToSrc = path.relative(srcRoot, resolved).replaceAll(path.sep, "/");
      const targetPage = pageOwnerOf(relToSrc);
      if (targetPage && targetPage !== pageId) {
        errors.push(`CROSS_PAGE_IMPORT: src/${rel} imports src/pages/${targetPage}/ directly; share state/events via src/shared/ or mount(host, ctx)`);
      }
    }
  }

  if (pageId && hasGlobalListener && !hasListenerCleanup) {
    warnings.push(`POTENTIAL_LISTENER_LEAK: src/${rel} registers a document/window listener without visible cleanup (removeEventListener or AbortController)`);
  }
  if (pageId && hasSetInterval && !hasClearInterval) {
    warnings.push(`POTENTIAL_TIMER_LEAK: src/${rel} calls setInterval without visible clearInterval cleanup`);
  }

  return { hasMountExport };
}

function inspectPageCss(absPath, rel, pageId, errors, unscopedClassOwners) {
  const css = fs.readFileSync(absPath, "utf8");
  const selectors = extractCssRuleSelectors(css);
  const reported = new Set();

  for (const sel of selectors) {
    const lead = leadingCompound(sel);
    if (!lead) continue;
    const isScopedByAttr = /\[data-(?:page|composition-id|block|custom-asset)\b/.test(lead);

    // 1. Bare global root or universal selector
    if (/^(?::root|html|body|\*)(?::[a-z-]+(?:\([^)]*\))?)*$/i.test(lead)) {
      const key = "root:" + lead;
      if (!reported.has(key)) {
        reported.add(key);
        errors.push(`GLOBAL_CSS_POLLUTION: src/${rel} defines unscoped global rule '${sel}'; scope under [data-page="${pageId}"] or a page prefix`);
      }
      continue;
    }

    // 2. Bare HTML element selector without class, id, or attribute
    if (!isScopedByAttr && !/[.#\[]/.test(lead) && /^[a-z][a-z0-9-]*(?::[:a-z-]+(?:\([^)]*\))?)*$/i.test(lead)) {
      const key = "tag:" + lead;
      if (!reported.has(key)) {
        reported.add(key);
        errors.push(`GLOBAL_CSS_POLLUTION: src/${rel} styles bare HTML element '${sel}'; scope under [data-page="${pageId}"] or a page-prefixed class`);
      }
      continue;
    }

    // 3. Generic collision-prone bare class without page scope
    const leadClasses = [...lead.matchAll(/\.([a-zA-Z_-][a-zA-Z0-9_-]*)/g)].map((m) => m[1]);
    if (!isScopedByAttr && leadClasses.length > 0) {
      if (leadClasses.every((cls) => GENERIC_BARE_CLASSES.has(cls))) {
        const key = "generic:" + leadClasses.join(".");
        if (!reported.has(key)) {
          reported.add(key);
          errors.push(`GLOBAL_CSS_POLLUTION: src/${rel} uses generic unscoped class '${sel}'; scope under [data-page="${pageId}"] or prefix classes (e.g. .p-${pageId}-...)`);
        }
        continue;
      }
      for (const cls of leadClasses) {
        if (cls.startsWith("tui-")) continue;
        if (!unscopedClassOwners.has(cls)) unscopedClassOwners.set(cls, new Set());
        unscopedClassOwners.get(cls).add(pageId);
      }
    }
  }
}

function inspectProjectContract(root, pageEntries, errors, warnings) {
  const contractPath = path.join(root, "project-contract.json");
  if (!fs.existsSync(contractPath)) return null;
  let contract;
  try {
    contract = JSON.parse(fs.readFileSync(contractPath, "utf8"));
  } catch (error) {
    errors.push("INVALID_PROJECT_CONTRACT: " + error.message);
    return null;
  }
  if (contract.schemaVersion !== 1 || !Array.isArray(contract.pages) || !contract.pages.length) {
    errors.push("INVALID_PROJECT_CONTRACT: requires schemaVersion 1 and non-empty pages array");
    return contract;
  }
  const seen = new Set();
  for (const entry of contract.pages) {
    if (!entry?.id || !/^[a-z][a-z0-9-]*$/.test(entry.id) || !entry.label) {
      errors.push("INVALID_PROJECT_CONTRACT: each page requires kebab-case id and non-empty label");
      continue;
    }
    if (seen.has(entry.id)) {
      errors.push("INVALID_PROJECT_CONTRACT: duplicate page id " + entry.id);
    }
    seen.add(entry.id);
    if (pageEntries.has(entry.id) && !pageEntries.get(entry.id).hasMountExport) {
      errors.push(`MISSING_PAGE_MOUNT: src/pages/${entry.id}/index.js must export mount(host, ctx)`);
    }
  }
  if (contract.skillVersion && contract.skillVersion !== SKILL_VERSION) {
    warnings.push(`SKILL_VERSION_MISMATCH: project-contract.json expects ${contract.skillVersion}, installed Skill is ${SKILL_VERSION}`);
  }
  return contract;
}

function checkTrackedIntermediates(root, warnings) {
  if (!fs.existsSync(path.join(root, ".git"))) return;
  const cp = spawnSync("git", ["ls-files"], { cwd: root, encoding: "utf8" });
  if (cp.status !== 0 || !cp.stdout) return;
  const tracked = cp.stdout
    .split(/\r?\n/)
    .filter(Boolean)
    .filter((file) => BUILD_INTERMEDIATE_PATTERNS.some((re) => re.test(file)));
  if (tracked.length) {
    const sample = tracked.slice(0, 5).join(", ") + (tracked.length > 5 ? ` (+${tracked.length - 5} more)` : "");
    warnings.push(`TRACKED_BUILD_INTERMEDIATES: git tracks build outputs (${sample}); add them to .gitignore to avoid merge conflicts`);
  }
}

function inspectCustomAssets(srcRoot, errors, warnings, unscopedClassOwners) {
  const customRoot = path.join(srcRoot, "custom-assets");
  if (!fs.existsSync(customRoot)) return [];
  const officialIds = loadOfficialAssetIds();
  const assets = [];

  for (const entry of fs.readdirSync(customRoot, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    if (!entry.isDirectory() || entry.isSymbolicLink() || entry.name.startsWith(".")) continue;
    const id = entry.name;
    const dir = path.join(customRoot, id);
    const metaPath = path.join(dir, "meta.json");
    if (!fs.existsSync(metaPath)) {
      errors.push(`INVALID_CUSTOM_ASSET_META: src/custom-assets/${id}/meta.json is missing`);
      continue;
    }
    let meta;
    try {
      meta = JSON.parse(fs.readFileSync(metaPath, "utf8"));
    } catch (error) {
      errors.push(`INVALID_CUSTOM_ASSET_META: src/custom-assets/${id}/meta.json is invalid JSON (${error.message})`);
      continue;
    }
    if (
      meta.schemaVersion !== 1 ||
      meta.id !== id ||
      typeof meta.name !== "string" || !meta.name.trim() ||
      !CUSTOM_ASSET_CATEGORIES.has(meta.category) ||
      typeof meta.reason !== "string" || !meta.reason.trim()
    ) {
      errors.push(`INVALID_CUSTOM_ASSET_META: src/custom-assets/${id}/meta.json requires schemaVersion 1, matching id, non-empty name/reason, and category in block-candidate|variant-gap|business-only`);
      continue;
    }

    const files = listFiles(dir, srcRoot);
    const jsFiles = files.filter((f) => /\.(?:m?js|ts)$/.test(f));
    if (jsFiles.length) {
      const hasDomTag = jsFiles.some((f) => /data-custom-asset/.test(fs.readFileSync(path.join(srcRoot, f), "utf8")));
      if (!hasDomTag) {
        errors.push(`MISSING_CUSTOM_ASSET_TAG: src/custom-assets/${id}/ must render data-custom-asset="${id}" on its root element so the X-Ray inspector can highlight it`);
      }
    }
    for (const cssFile of files.filter((f) => f.endsWith(".css"))) {
      inspectPageCss(path.join(srcRoot, cssFile), cssFile, id, errors, unscopedClassOwners);
    }
    if (officialIds.has(id)) {
      warnings.push(`ASSET_PROMOTED: custom asset '${id}' now exists in official Skill components/blocks; migrate to the official import and remove src/custom-assets/${id}/`);
    }
    assets.push({ id: meta.id, name: meta.name, category: meta.category, reason: meta.reason });
  }
  return assets;
}

export function checkPageProject(projectDir) {
  const root = fs.realpathSync(projectDir);
  const errors = [];
  const warnings = [];
  const pageInputPath = path.join(root, "page-input.json");
  let pageInput = null;
  if (!fs.existsSync(pageInputPath)) {
    errors.push("MISSING_PAGE_INPUT: page-input.json not found");
  } else {
    try { pageInput = JSON.parse(fs.readFileSync(pageInputPath, "utf8")); }
    catch (error) { errors.push("INVALID_PAGE_INPUT: " + error.message); }
  }

  const srcRoot = path.join(root, "src");
  const srcFiles = listFiles(srcRoot);

  // Detect duplicated managed Skill components/blocks inside src/.
  const duplicatedDirs = new Set();
  for (const rel of srcFiles) {
    const dup = rel.match(/^(skill|components\/_runtime|packages\/components-html)\//);
    if (dup) duplicatedDirs.add(dup[1]);
  }
  for (const dir of [...duplicatedDirs].sort()) {
    errors.push(`DUPLICATED_SKILL_COMPONENT: src/${dir}/ duplicates managed Skill components/blocks; import from @text-to-ui/components-html or @text-to-ui/components-html/blocks/<id>`);
  }

  // Inspect JS/TS modules and page CSS boundaries.
  const pageDirs = new Set();
  const pageEntries = new Map();
  const unscopedClassOwners = new Map();

  for (const rel of srcFiles) {
    const pageId = pageOwnerOf(rel);
    if (pageId) pageDirs.add(pageId);
    if (/\.(?:m?js|ts)$/.test(rel)) {
      const info = inspectJsModule(path.join(srcRoot, rel), rel, srcRoot, pageId, errors, warnings);
      if (pageId && rel === `pages/${pageId}/index.js`) {
        pageEntries.set(pageId, info);
      }
    } else if (pageId && rel.endsWith(".css")) {
      inspectPageCss(path.join(srcRoot, rel), rel, pageId, errors, unscopedClassOwners);
    }
  }

  // Inspect custom design assets (src/custom-assets/<id>/).
  const customAssets = inspectCustomAssets(srcRoot, errors, warnings, unscopedClassOwners);

  // Multi-page checks: cross-page CSS class collision & mount contract.
  const contract = inspectProjectContract(root, pageEntries, errors, warnings);
  if (pageDirs.size > 1) {
    for (const [cls, owners] of unscopedClassOwners.entries()) {
      if (owners.size > 1) {
        const list = [...owners].sort().join(", ");
        errors.push(`CSS_CLASS_COLLISION: unscoped class '.${cls}' is defined across multiple pages (${list}); scope under [data-page="<page-id>"] or use distinct prefixes`);
      }
    }
    if (!contract) {
      for (const [pageId, info] of pageEntries.entries()) {
        if (!info.hasMountExport) {
          errors.push(`MISSING_PAGE_MOUNT: src/pages/${pageId}/index.js must export mount(host, ctx)`);
        }
      }
    }
  }

  // Check bilingual locale symmetry when src/i18n exists.
  try {
    verifyProjectLocales(root);
  } catch (error) {
    errors.push("LOCALE_CHECK_FAILED: " + error.message);
  }

  // Warn if build intermediates are tracked in git.
  checkTrackedIntermediates(root, warnings);

  // Check official delivery status.
  const delivery = inspectDelivery(root);
  if (delivery.status === "failed") {
    errors.push("DELIVERY_FAILED: " + (delivery.error || "last build failed"));
  } else if (delivery.status === "stale") {
    warnings.push("DELIVERY_STALE: source changed since last build; run page.mjs build");
  }

  // Lightweight smoke check: verify declared literal labels/titles appear in generated output if present.
  const generatedPage = fs.existsSync(path.join(root, ".text-to-ui/build/generated-page.js"))
    ? path.join(root, ".text-to-ui/build/generated-page.js")
    : path.join(root, "generated-page.js");
  if (pageInput && fs.existsSync(generatedPage)) {
    const genText = fs.readFileSync(generatedPage, "utf8");
    const specimenHits = [];
    const walk = nodes => {
      for (const node of nodes || []) {
        if (node.options?.title && !genText.includes(node.options.title)) specimenHits.push(`${node.id}.title`);
        walk(node.children);
      }
    };
    for (const group of pageInput.groups || []) {
      if (!group.module) walk(group.children);
    }
    if (specimenHits.length) {
      warnings.push("UNRENDERED_OPTIONS: " + specimenHits.join(", "));
    }
  }

  return {
    ok: errors.length === 0,
    project: root,
    entryStatus: delivery.status,
    primaryEntry: delivery.primaryEntry || null,
    srcFiles: srcFiles.length,
    pages: [...pageDirs].sort(),
    customAssets,
    warnings,
    errors
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (!args.length || args.includes("--help") || args.includes("-h")) {
    console.log('check-project.mjs --project "<dir>"');
    process.exit(0);
  }
  const idx = args.indexOf("--project");
  const dir = idx >= 0 ? args[idx + 1] : null;
  if (!dir) { console.error("Provide --project <dir>"); process.exit(1); }
  const report = checkPageProject(dir);
  console.log(JSON.stringify(report, null, 2));
  if (!report.ok) process.exitCode = 1;
}
