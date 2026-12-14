import fs from "node:fs";
import path from "node:path";

export const coremailEntryName = "index.coremail.html";

export function projectEntryName(root) {
  if (fs.lstatSync(path.join(root, coremailEntryName), { throwIfNoEntry: false })) return coremailEntryName;
  return fs.lstatSync(path.join(root, "index.html"), { throwIfNoEntry: false }) ? "index.html" : coremailEntryName;
}

export const projectPreviewDirectory = ".text-to-ui/preview";

const moduleEntry = '<script type="module" src="./main.js"></script>';
const previewEntry = '<link rel="stylesheet" href="./' + projectPreviewDirectory + '/styles/app.css">'
  + '<script defer src="./' + projectPreviewDirectory + '/runtime/app.js"></script>';

export function hasProjectPreviewHost(html) {
  return html.includes(previewEntry);
}

export function sourcePageHost(html) {
  return html.replace(previewEntry, moduleEntry);
}

export function projectPreviewHost(html) {
  const host = sourcePageHost(html);
  if (!host.includes(moduleEntry)) {
    throw new Error("OFFLINE_PROJECT_HOST: the project HTML must use the managed ./main.js entry; use an explicit export format for a custom host");
  }
  return host.replace(moduleEntry, previewEntry);
}
