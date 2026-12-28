#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { verifyProjectLocales } from "./project-locales.mjs";
import { inspectDelivery } from "./delivery-entry.mjs";

function listFiles(dir, base = dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) listFiles(full, base, out);
    else if (entry.isFile()) out.push(path.relative(base, full).replaceAll(path.sep, "/"));
  }
  return out;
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

  // Enforce service-layer boundary: non-api modules must not import /mock/ directly.
  const srcRoot = path.join(root, "src");
  const srcFiles = listFiles(srcRoot);
  for (const rel of srcFiles.filter(f => /\.(?:m?js|ts)$/.test(f))) {
    if (/(^|\/)api\//.test(rel)) continue;
    const text = fs.readFileSync(path.join(srcRoot, rel), "utf8");
    if (/(?:from\s*|import\s*\(?\s*)['"][^'"]*\/mock\//.test(text)) {
      errors.push("DIRECT_MOCK_ACCESS: src/" + rel + " imports mock directly; route through api/");
    }
  }

  // Check bilingual locale symmetry when src/i18n exists.
  try {
    verifyProjectLocales(root);
  } catch (error) {
    errors.push("LOCALE_CHECK_FAILED: " + error.message);
  }

  // Check official delivery status.
  const delivery = inspectDelivery(root);
  if (delivery.status === "failed") {
    errors.push("DELIVERY_FAILED: " + (delivery.error || "last build failed"));
  } else if (delivery.status === "stale") {
    warnings.push("DELIVERY_STALE: source changed since last build; run page.mjs build");
  }

  // Lightweight smoke check: verify declared literal labels/titles appear in generated output if present.
  const generatedPage = path.join(root, "generated-page.js");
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
