import fs from "node:fs";
import path from "node:path";

export const hotalEntryName = "index.hotal.html";

export function deriveProjectEntryName(root) {
  const base = path.basename(path.resolve(root || ""));
  const slug = base.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return slug ? `index.${slug}.html` : hotalEntryName;
}

export function isManagedProjectEntry(entry) {
  return /^index\.[a-z0-9][a-z0-9-]*\.html$/.test(String(entry || ""));
}

export function projectEntryName(root) {
  const derived = deriveProjectEntryName(root);
  const direct = [derived, hotalEntryName, "index.coremail.html", "index.html"].find(entry =>
    fs.lstatSync(path.join(root, entry), { throwIfNoEntry: false })
  );
  if (direct) return direct;
  try {
    const existing = fs.readdirSync(root).find(entry => isManagedProjectEntry(entry));
    if (existing) return existing;
  } catch { /* directory may not exist yet */ }
  return derived;
}

const publicLibrary = "public/library";
const legacyPreview = ".text-to-ui/preview";

export function projectPreviewDirectory(entry) {
  return isManagedProjectEntry(entry) ? publicLibrary : legacyPreview;
}

const moduleEntry = '<script type="module" src="./main.js"></script>';
const previewEntry = directory => '<link rel="stylesheet" href="./' + directory + '/styles/app.css">'
  + '<script defer src="./' + directory + '/runtime/app.js"></script>';

export function hasProjectPreviewHost(html) {
  return [publicLibrary, legacyPreview].some(directory => html.includes(previewEntry(directory)));
}

export function sourcePageHost(html) {
  return html.replace(previewEntry(publicLibrary), moduleEntry).replace(previewEntry(legacyPreview), moduleEntry);
}

export function projectPreviewHost(html, directory) {
  const host = sourcePageHost(html);
  if (!host.includes(moduleEntry)) {
    throw new Error("OFFLINE_PROJECT_HOST: the project HTML must use the managed ./main.js entry; use an explicit export format for a custom host");
  }
  return host.replace(moduleEntry, previewEntry(directory));
}


export const projectMainLoader = 'import "./styles/index.css";\nimport "./src/main.js";\n';

export function mountEntry(source) {
  return 'import { mountGeneratedPage } from ' + JSON.stringify(source) + ';\nmountGeneratedPage();\n';
}
