#!/usr/bin/env node
// No dependency installation or generated project required. Supports both offline --out export and loopback HTTP preview.
import fsSync from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import http from "node:http";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { parse } from "../vendor/acorn.mjs";
import { iconDefinitions } from "../packages/components-html/src/icon-map.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const argv = process.argv.slice(2);
if (argv.includes("--help") || argv.includes("-h")) {
  console.log("preview-components.mjs [--out <dir>] [--port 4191] [--component button]");
  process.exit(0);
}
function argument(name, fallback) {
  const at = argv.indexOf(name);
  if (at < 0) return fallback;
  if (!argv[at + 1] || argv[at + 1].startsWith("--")) throw new Error(`Missing ${name} value`);
  return argv[at + 1];
}

const contractRoot = path.join(root, "packages/component-contracts/src/components");
const contractFiles = (await fs.readdir(contractRoot)).filter(f => f.endsWith(".json")).sort();
const contracts = await Promise.all(contractFiles.map(async file => JSON.parse(await fs.readFile(path.join(contractRoot, file), "utf8"))));
const components = contracts.map(({ id, logicalName, category, categoryLabel, order }) => ({ id, logicalName, category, categoryLabel, order })).sort((a, b) => (a.order ?? 999) - (b.order ?? 999) || a.id.localeCompare(b.id));
const registryPolicy = JSON.parse(await fs.readFile(path.join(root, "packages/component-contracts/src/registry.json"), "utf8")).registryPolicy;
const readinessPolicy = JSON.parse(await fs.readFile(path.join(root, "references/components/component-readiness-policy.json"), "utf8"));
const galleryRoot = path.join(root, "apps/component-gallery");
const packagesRoot = path.join(root, "packages");

function parseTokenCss(file) {
  if (!fsSync.existsSync(file)) return [];
  const css = fsSync.readFileSync(file, "utf8");
  const seen = new Map();
  for (const [, name, raw] of css.matchAll(/^\s*(--[\w-]+)\s*:\s*([^;]+);/gm)) {
    const value = raw.trim();
    const isColor = /^(?:#|rgba?\(|hsla?\(|transparent$)/i.test(value) || /^--(?:color|bg|surface|border|text|icon|brand|accent|status|danger|warning|success|info)-/i.test(name);
    seen.set(name, { name, value, isColor });
  }
  return [...seen.values()];
}

async function collectGalleryData() {
  const consumerCatalog = JSON.parse(await fs.readFile(path.join(root, "consumer/catalog.json"), "utf8"));
  const consumerById = Object.fromEntries(consumerCatalog.components.map(c => {
    const contexts = [...new Set(consumerCatalog.rules.filter(r => r.rendererKey === c.id).map(r => r.context))];
    const example = {
      use: c.id,
      ...(contexts.length === 1 ? { context: contexts[0] } : {}),
      options: Object.hasOwn(c.inputs, "title") ? { title: "<业务文案>" } : Object.hasOwn(c.inputs, "label") ? { label: "<业务文案>" } : {}
    };
    const zhName = (c.keywords || "").trim().split(/\s+/)[0] || c.summary || c.id;
    return [c.id, { specimenOnly: Boolean(c.specimenOnly), zhName, keywords: c.keywords || "", summary: c.summary || "", contexts, example }];
  }));
  const designMappings = JSON.parse(await fs.readFile(path.join(galleryRoot, "design-component-mappings.json"), "utf8"));
  const patternRegistry = JSON.parse(await fs.readFile(path.join(root, "assets/design-system/pattern-contracts.json"), "utf8"));
  const blocksData = JSON.parse(await fs.readFile(path.join(root, "references/blocks/index.json"), "utf8"));
  const contractsById = Object.fromEntries(contracts.map(c => [c.id, c]));
  const tokenDir = path.join(root, "packages/tokens/src");
  const tokens = {
    typography: parseTokenCss(path.join(tokenDir, "tokens.typography.css")),
    spacing: parseTokenCss(path.join(tokenDir, "tokens.spacing.css")),
    radius: parseTokenCss(path.join(tokenDir, "tokens.radius.css")),
    layout: parseTokenCss(path.join(tokenDir, "tokens.layout.css")),
    colors: parseTokenCss(path.join(tokenDir, "tokens.colors.css")),
    shadow: parseTokenCss(path.join(tokenDir, "tokens.shadow.css")),
    size: parseTokenCss(path.join(tokenDir, "tokens.size.css"))
  };
  const icons = Object.entries(iconDefinitions).sort(([a], [b]) => a.localeCompare(b)).map(([alias, def]) => ({
    alias,
    name: def.name || alias.split("/")[1] || alias,
    group: alias.split("/")[0] || "other",
    source: def.source || "builtin",
    viewBox: def.viewBox || "0 0 24 24",
    content: def.content || ""
  }));
  return {
    metadata: { components, registryPolicy, readinessPolicy },
    designMappings,
    patternRegistry,
    blocks: blocksData.blocks || [],
    contracts: contractsById,
    consumerById,
    tokens,
    icons
  };
}

function bundleGalleryJs(entryFile) {
  const modules = new Map();
  let nextId = 0;
  function link(file) {
    const abs = fsSync.realpathSync(file);
    if (modules.has(abs)) return modules.get(abs).id;
    const id = nextId++;
    const rec = { id, code: "" };
    modules.set(abs, rec);
    const src = fsSync.readFileSync(abs, "utf8");
    const ast = parse(src, { ecmaVersion: "latest", sourceType: "module" });
    const patches = [];
    const exportsHead = [];
    const exportsTail = [];
    let impIdx = 0;
    const resolveDep = spec => {
      if (!spec.startsWith(".")) throw new Error(`Unsupported gallery import: ${spec}`);
      return link(path.resolve(path.dirname(abs), spec));
    };
    for (const node of ast.body) {
      if (node.type === "ImportDeclaration") {
        const depId = resolveDep(node.source.value);
        const tmp = `__imp${impIdx++}`;
        const lines = [`const ${tmp} = __require(${depId});`];
        for (const s of node.specifiers) {
          if (s.type === "ImportDefaultSpecifier") lines.push(`const ${s.local.name} = ${tmp}.default;`);
          else if (s.type === "ImportNamespaceSpecifier") lines.push(`const ${s.local.name} = ${tmp};`);
          else lines.push(`const ${s.local.name} = ${tmp}[${JSON.stringify(s.imported.name)}];`);
        }
        patches.push([node.start, node.end, lines.join(" ")]);
      } else if (node.type === "ExportDefaultDeclaration") {
        const d = node.declaration;
        if (d.type === "FunctionDeclaration" && d.id) {
          patches.push([node.start, d.start, ""]);
          exportsHead.push(`__exports.default = ${d.id.name};`);
        } else if (d.type === "ClassDeclaration" && d.id) {
          patches.push([node.start, d.start, ""]);
          exportsTail.push(`__exports.default = ${d.id.name};`);
        } else {
          patches.push([node.start, d.start, "__exports.default = "]);
        }
      } else if (node.type === "ExportNamedDeclaration") {
        if (node.source) {
          const depId = resolveDep(node.source.value);
          const tmp = `__re${impIdx++}`;
          const lines = [`const ${tmp} = __require(${depId});`];
          for (const s of node.specifiers) lines.push(`__exports[${JSON.stringify(s.exported.name)}] = ${tmp}[${JSON.stringify(s.local.name)}];`);
          patches.push([node.start, node.end, lines.join(" ")]);
        } else if (node.declaration) {
          patches.push([node.start, node.declaration.start, ""]);
          const d = node.declaration;
          if (d.type === "VariableDeclaration") {
            for (const decl of d.declarations) {
              const names = [];
              const collect = p => {
                if (p.type === "Identifier") names.push(p.name);
                else if (p.type === "ObjectPattern") p.properties.forEach(pr => collect(pr.type === "RestElement" ? pr.argument : pr.value));
                else if (p.type === "ArrayPattern") p.elements.forEach(el => el && collect(el));
                else if (p.type === "AssignmentPattern") collect(p.left);
                else if (p.type === "RestElement") collect(p.argument);
              };
              collect(decl.id);
              for (const n of names) exportsTail.push(`__exports[${JSON.stringify(n)}] = ${n};`);
            }
          } else if (d.type === "FunctionDeclaration" && d.id) {
            exportsHead.push(`__exports[${JSON.stringify(d.id.name)}] = ${d.id.name};`);
          } else if (d.id) {
            exportsTail.push(`__exports[${JSON.stringify(d.id.name)}] = ${d.id.name};`);
          }
        } else {
          const lines = node.specifiers.map(s => `__exports[${JSON.stringify(s.exported.name)}] = ${s.local.name};`);
          patches.push([node.start, node.end, lines.join(" ")]);
        }
      } else if (node.type === "ExportAllDeclaration") {
        const depId = resolveDep(node.source.value);
        patches.push([node.start, node.end, `Object.assign(__exports, __require(${depId}));`]);
      }
    }
    let out = src;
    for (const [s, e, rep] of patches.sort((a, b) => b[0] - a[0])) out = out.slice(0, s) + rep + out.slice(e);
    rec.code = (exportsHead.length ? exportsHead.join("\n") + "\n" : "") + out + (exportsTail.length ? "\n" + exportsTail.join("\n") : "");
    return id;
  }
  const entryId = link(entryFile);
  const runtime = `(()=>{'use strict';const __modules={${[...modules.values()].map(m => `${m.id}:(__exports,__require)=>{\n${m.code}\n}`).join(",\n")}};const __cache={};function __require(id){if(__cache[id])return __cache[id];const exports=__cache[id]={};__modules[id](exports,__require);return exports;}__require(${entryId});})();\n`;
  parse(runtime, { ecmaVersion: "latest", sourceType: "script" });
  return runtime;
}

function bundleGalleryCss(entryFile) {
  const seen = new Set();
  const assetFiles = new Map();
  function collect(file) {
    const abs = fsSync.realpathSync(file);
    if (seen.has(abs)) return "";
    seen.add(abs);
    let css = fsSync.readFileSync(abs, "utf8");
    css = css.replace(/@import\s+(?:url\(\s*)?(["']?)([^"')\s]+)\1\s*\)?\s*;/g, (_, __, spec) => {
      if (/^(?:https?:|data:)/.test(spec)) return _;
      return collect(path.resolve(path.dirname(abs), spec)) + "\n";
    });
    css = css.replace(/url\(\s*(["']?)([^"')\s]+)\1\s*\)/g, (match, _, ref) => {
      if (/^(?:https?:|data:|#)/.test(ref)) return match;
      const clean = ref.split(/[?#]/)[0];
      const target = path.resolve(path.dirname(abs), clean);
      if (!fsSync.existsSync(target)) return match;
      const buf = fsSync.readFileSync(target);
      const hash = crypto.createHash("sha256").update(buf).digest("hex").slice(0, 10);
      const outName = `files/${path.basename(clean, path.extname(clean))}-${hash}${path.extname(clean)}`;
      assetFiles.set(outName, buf);
      return `url("./${outName}")`;
    });
    return css;
  }
  return { css: collect(entryFile), assetFiles };
}

export async function exportOfflineGallery(outDir) {
  const targetDir = path.resolve(root, outDir);
  const assetsDir = path.join(targetDir, "assets");
  const galleryData = await collectGalleryData();
  const appJs = bundleGalleryJs(path.join(galleryRoot, "main.js"));
  const { css: appCss, assetFiles } = bundleGalleryCss(path.join(galleryRoot, "styles/index.css"));
  const rawHtml = await fs.readFile(path.join(galleryRoot, "index.html"), "utf8");
  const offlineHtml = rawHtml
    .replace(/^[ \t]*<base\s+[^>]*>[ \t]*\r?\n/im, "")
    .replace('<link rel="stylesheet" href="./styles/index.css">', '<link rel="stylesheet" href="./assets/app.css">')
    .replace('<script type="module" src="./main.js"></script>', '<script defer src="./assets/gallery-data.js"></script><script defer src="./assets/app.js"></script>');

  await fs.rm(assetsDir, { recursive: true, force: true });
  await fs.mkdir(assetsDir, { recursive: true });
  await fs.writeFile(path.join(assetsDir, "gallery-data.js"), `window.__TUI_GALLERY_DATA__ = ${JSON.stringify(galleryData)};\n`);
  await fs.writeFile(path.join(assetsDir, "app.js"), appJs);
  await fs.writeFile(path.join(assetsDir, "app.css"), appCss.trimEnd() + "\n");
  for (const [rel, buf] of assetFiles) {
    const dest = path.join(assetsDir, rel);
    await fs.mkdir(path.dirname(dest), { recursive: true });
    await fs.writeFile(dest, buf);
  }
  const htmlPath = path.join(targetDir, "index.text.html");
  await fs.rm(path.join(targetDir, "index.hotal.html"), { force: true });
  await fs.writeFile(htmlPath, offlineHtml);
  console.log("RESULT: OK");
  console.log("HTML_PATH: " + htmlPath);
  return { ok: true, htmlPath, components: components.length };
}

const outArg = argument("--out", null);
if (outArg) {
  await exportOfflineGallery(outArg);
  process.exit(0);
}

const port = Number(argument("--port", "4191"));
if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error("Invalid port");
const ids = new Set(components.map(c => c.id));
const selected = argument("--component", "button");
if (!ids.has(selected)) throw new Error(`Unknown component: ${selected}`);
const inside = (parent, child) => child.startsWith(parent + path.sep);
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2" };
const server = http.createServer(async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  try {
    if (!["GET", "HEAD"].includes(req.method)) { res.writeHead(405, { Allow: "GET, HEAD" }); res.end(); return; }
    const pathname = decodeURIComponent(new URL(req.url, "http://127.0.0.1").pathname);
    if (pathname === "/api/gallery-data") {
      res.setHeader("Content-Type", types[".json"]);
      res.end(req.method === "HEAD" ? undefined : JSON.stringify(await collectGalleryData())); return;
    }
    if (pathname === "/api/components") {
      res.setHeader("Content-Type", types[".json"]);
      res.end(req.method === "HEAD" ? undefined : JSON.stringify({ components, registryPolicy, readinessPolicy })); return;
    }
    if (pathname === "/api/patterns") {
      res.setHeader("Content-Type", types[".json"]);
      res.end(req.method === "HEAD" ? undefined : await fs.readFile(path.join(root, "assets/design-system/pattern-contracts.json"))); return;
    }
    let target = pathname === "/" ? path.join(galleryRoot, "index.html") : path.resolve(root, "." + pathname);
    target = await fs.realpath(target);
    if (!inside(galleryRoot, target) && !inside(packagesRoot, target)) { res.writeHead(404); res.end("Not found"); return; }
    const body = await fs.readFile(target);
    res.setHeader("Content-Type", types[path.extname(target)] || "application/octet-stream");
    res.end(req.method === "HEAD" ? undefined : body);
  } catch { res.writeHead(404); res.end("Not found"); }
});
server.on("error", error => { console.error(error.code === "EADDRINUSE" ? `Port ${port} is in use; choose --port <another-port>.` : error.message); process.exitCode = 1; });
server.listen(port, "127.0.0.1", () => console.log(`Component preview: http://127.0.0.1:${server.address().port}/apps/component-gallery/index.html#controls/${selected}`));
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => server.close());
