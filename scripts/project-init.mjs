import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { deriveProjectEntryName } from "./project-preview-host.mjs";

const skillRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const templates = fileURLToPath(new URL("../assets/project-scaffold/", import.meta.url));
const slugPattern = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const customAssetCategories = new Set(["block-candidate", "variant-gap", "business-only"]);

function reserveChild(parent, name) {
  for (let suffix = 1; ; suffix++) {
    const directory = path.join(parent, suffix === 1 ? name : name + "-" + suffix);
    try {
      fs.mkdirSync(directory);
      return directory;
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
    }
  }
}

export function prepareProjectSources(project, pageId) {
  if (!slugPattern.test(pageId ?? "")) throw new Error("Invalid project page id");
  const source = path.join(project, "src");
  for (const directory of ["pages/" + pageId + "/components", "api/mock", "assets/uploads"]) {
    fs.mkdirSync(path.join(source, directory), { recursive: true });
  }
  try {
    fs.copyFileSync(path.join(templates, "README.md"), path.join(source, "README.md"), fs.constants.COPYFILE_EXCL);
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
  }
  return source;
}

export function initPageProject({ artifactFolder, projectDir, name, inputFile, multilingual = false }) {
  if (artifactFolder && projectDir) throw new Error("Use --artifact-folder or --project-dir");
  const input = inputFile ? JSON.parse(fs.readFileSync(path.resolve(inputFile), "utf8")) : null;
  const pageId = input?.id ?? name;
  const slug = name ?? pageId;
  if (!slugPattern.test(slug ?? "") || !slugPattern.test(pageId ?? "")) {
    throw new Error("Provide a lowercase kebab-case --name and a valid page id in --input, if supplied");
  }

  const target = projectDir && path.resolve(projectDir);
  const parent = target ? path.dirname(target) : path.resolve(artifactFolder || process.env.ARTIFACT_FOLDER || ".");
  fs.mkdirSync(parent, { recursive: true });
  const realParent = fs.realpathSync(parent);
  const project = target ? path.join(realParent, path.basename(target)) : reserveChild(realParent, slug);
  if (target) {
    try { fs.mkdirSync(project); }
    catch (error) {
      if (error.code !== "EEXIST") throw error;
      throw new Error("Project directory already exists: " + project);
    }
  }

  const source = prepareProjectSources(project, pageId);
  try {
    fs.copyFileSync(path.join(templates, "gitignore"), path.join(project, ".gitignore"), fs.constants.COPYFILE_EXCL);
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
  }
  if (multilingual) fs.cpSync(path.join(templates, "i18n"), path.join(source, "i18n"), { recursive: true, errorOnExist: true, force: false });
  const pageInput = path.join(project, "page-input.json");
  if (input) fs.writeFileSync(pageInput, JSON.stringify(input, null, 2) + "\n", { flag: "wx" });

  return {
    ok: true, project, pageId, source, pageInput,
    plannedEntry: path.join(project, deriveProjectEntryName(project)),
    pageDirectory: path.join(source, "pages", pageId),
    multilingual,
    status: "initialized"
  };
}

export function addProjectPage({ projectDir, pageId, label, icon = "navigation/grid" }) {
  if (!projectDir) throw new Error("Provide --project <dir>");
  if (!slugPattern.test(pageId ?? "")) throw new Error("Provide a lowercase kebab-case --page <page-id>");
  const root = fs.realpathSync(path.resolve(projectDir));
  const pageLabel = (label && label.trim()) || pageId;
  const pageDir = path.join(root, "src/pages", pageId);
  const apiFile = path.join(root, "src/api", `${pageId}.js`);
  const mockFile = path.join(root, "src/api/mock", `${pageId}.js`);
  const assetsDir = path.join(root, "src/assets", pageId);
  const entryFile = path.join(pageDir, "index.js");
  const stylesFile = path.join(pageDir, "styles.css");

  if (fs.existsSync(entryFile)) throw new Error("Page already exists: src/pages/" + pageId + "/index.js");
  fs.mkdirSync(pageDir, { recursive: true });
  fs.mkdirSync(path.dirname(mockFile), { recursive: true });
  fs.mkdirSync(assetsDir, { recursive: true });

  const created = [];
  const writeOnce = (file, content) => {
    if (fs.existsSync(file)) return;
    fs.writeFileSync(file, content, { flag: "wx" });
    created.push(path.relative(root, file).replaceAll(path.sep, "/"));
  };

  writeOnce(mockFile, [
    `export const ${pageId.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase())}MockItems = [`,
    `  { id: ${JSON.stringify(pageId + "-item-1")}, title: ${JSON.stringify(pageLabel + " 示例项")} }`,
    "];",
    ""
  ].join("\n"));

  const camel = pageId.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase());
  writeOnce(apiFile, [
    `import { ${camel}MockItems } from "./mock/${pageId}.js";`,
    "",
    `export function list${camel[0].toUpperCase() + camel.slice(1)}Items() {`,
    `  return ${camel}MockItems.map((item) => ({ ...item }));`,
    "}",
    ""
  ].join("\n"));

  writeOnce(stylesFile, [
    `[data-page="${pageId}"] .p-${pageId}-root {`,
    "  display: flex;",
    "  flex-direction: column;",
    "  gap: var(--space-4);",
    "}",
    ""
  ].join("\n"));

  writeOnce(entryFile, [
    `import { list${camel[0].toUpperCase() + camel.slice(1)}Items } from "../../api/${pageId}.js";`,
    "",
    `export const pageMeta = Object.freeze({`,
    `  id: ${JSON.stringify(pageId)},`,
    `  label: ${JSON.stringify(pageLabel)},`,
    `  icon: ${JSON.stringify(icon)}`,
    `});`,
    "",
    `export function mount(host, ctx = {}) {`,
    `  const controller = new AbortController();`,
    `  host.setAttribute("data-page", pageMeta.id);`,
    `  const items = list${camel[0].toUpperCase() + camel.slice(1)}Items();`,
    `  const section = host.ownerDocument.createElement("section");`,
    `  section.className = "p-${pageId}-root";`,
    `  section.dataset.count = String(items.length);`,
    `  host.replaceChildren(section);`,
    `  return function unmount() {`,
    `    controller.abort();`,
    `    section.remove();`,
    `  };`,
    `}`,
    ""
  ].join("\n"));

  return {
    ok: true,
    project: root,
    pageId,
    label: pageLabel,
    icon,
    pageDirectory: pageDir,
    created
  };
}

export function addCustomAsset({
  projectDir,
  id,
  name,
  category = "block-candidate",
  reason,
  query = "",
  basedOn = [],
  page = "",
  owner = ""
}) {
  if (!projectDir) throw new Error("Provide --project <dir>");
  if (!slugPattern.test(id ?? "")) throw new Error("Provide a lowercase kebab-case --id <asset-id>");
  if (!name || !name.trim()) throw new Error("Provide --name <资产中文名>");
  if (!customAssetCategories.has(category)) {
    throw new Error("Invalid --category; choose block-candidate, variant-gap, or business-only");
  }
  if (!reason || !reason.trim()) throw new Error("Provide --reason <缺口原因>");

  const root = fs.realpathSync(path.resolve(projectDir));
  const assetDir = path.join(root, "src/custom-assets", id);
  const metaFile = path.join(assetDir, "meta.json");
  const entryFile = path.join(assetDir, "index.js");
  const stylesFile = path.join(assetDir, "styles.css");
  if (fs.existsSync(metaFile) || fs.existsSync(entryFile)) {
    throw new Error("Custom asset already exists: src/custom-assets/" + id);
  }

  let reviewedCandidates = [];
  const searchQuery = (query && query.trim()) || name.trim();
  const find = spawnSync(process.execPath, [path.join(skillRoot, "scripts/consumer.mjs"), "find", searchQuery, "--limit", "5"], {
    cwd: skillRoot,
    encoding: "utf8"
  });
  if (find.status === 0 && find.stdout) {
    const matches = new Set();
    for (const m of find.stdout.matchAll(/^(?:推荐 Block:\s*([a-z][a-z0-9-]*)|([a-z][a-z0-9-]*):)/gm)) {
      const candidate = m[1] || m[2];
      if (candidate) matches.add(candidate);
    }
    reviewedCandidates = [...matches].slice(0, 5);
  }

  const basedOnList = (Array.isArray(basedOn) ? basedOn : String(basedOn || "").split(","))
    .map((item) => item.trim())
    .filter(Boolean);

  fs.mkdirSync(assetDir, { recursive: true });
  const created = [];
  const writeOnce = (file, content) => {
    fs.writeFileSync(file, content, { flag: "wx" });
    created.push(path.relative(root, file).replaceAll(path.sep, "/"));
  };

  const meta = {
    schemaVersion: 1,
    id,
    name: name.trim(),
    category,
    reason: reason.trim(),
    query: searchQuery,
    reviewedCandidates,
    basedOn: basedOnList,
    ...(page ? { page: page.trim() } : {}),
    ...(owner ? { owner: owner.trim() } : {}),
    reusable: category !== "business-only",
    status: category === "business-only" ? "page-only" : "candidate",
    createdAt: new Date().toISOString().slice(0, 10)
  };
  writeOnce(metaFile, JSON.stringify(meta, null, 2) + "\n");

  const camel = id.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase());
  const pascal = camel[0].toUpperCase() + camel.slice(1);
  writeOnce(stylesFile, [
    `[data-custom-asset="${id}"] {`,
    "  display: flex;",
    "  flex-direction: column;",
    "  gap: var(--space-3);",
    "  padding: var(--space-4);",
    "  border-radius: var(--radius-3);",
    "  background: var(--color-surface);",
    "}",
    ""
  ].join("\n"));

  writeOnce(entryFile, [
    `import { renderHtmlComponent } from "@text-to-ui/components-html";`,
    "",
    `export const customAssetMeta = Object.freeze(${JSON.stringify({
      id: meta.id,
      name: meta.name,
      category: meta.category,
      reason: meta.reason
    })});`,
    "",
    `export function customAssetAttrs(extra = "") {`,
    `  const esc = (v) => String(v ?? "").replaceAll("&", "&amp;").replaceAll('"', "&quot;");`,
    `  const base = \`data-custom-asset="\${esc(customAssetMeta.id)}" data-asset-name="\${esc(customAssetMeta.name)}" data-asset-category="\${esc(customAssetMeta.category)}" data-asset-reason="\${esc(customAssetMeta.reason)}"\`;`,
    `  return extra ? \`\${base} \${extra}\` : base;`,
    `}`,
    "",
    `export function render${pascal}({ title = customAssetMeta.name } = {}) {`,
    `  const badge = renderHtmlComponent("status-tag", { label: "特殊资产", tone: "warning" });`,
    `  return \`<section \${customAssetAttrs()}><header><strong>\${title}</strong>\${badge}</header></section>\`;`,
    `}`,
    ""
  ].join("\n"));

  return {
    ok: true,
    project: root,
    asset: meta,
    assetDirectory: assetDir,
    created
  };
}
