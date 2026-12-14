import fs from "node:fs";
import path from "node:path";

export const hotalEntryName = "index.hotal.html";

export function projectEntryName(root) {
  return [hotalEntryName, "index.coremail.html", "index.html"].find(entry =>
    fs.lstatSync(path.join(root, entry), { throwIfNoEntry: false })
  ) ?? hotalEntryName;
}

const publicLibrary = "public/library";
const legacyPreview = ".text-to-ui/preview";

export function projectPreviewDirectory(entry) {
  return entry === hotalEntryName ? publicLibrary : legacyPreview;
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
