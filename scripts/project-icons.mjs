import fs from "node:fs";
import path from "node:path";
import { iconDefinitions, resolveIcon } from "../packages/components-html/src/icon-map.js";

export const iconDirectory = "src/assets/icons/harmonyos";
const allowed = new Set(Object.entries(iconDefinitions)
  .filter(([alias, icon]) => !alias.startsWith("window/") && icon.source.startsWith("lucide"))
  .map(([alias]) => alias));

// Disambiguate colliding or compound aliases for IconPlus search.
const keywordOverrides = {
  "action/add": "Add",
  "action/forward": "Forward",
  "navigation/forward": "ArrowRight",
  "action/mark-important": "Flag",
  "action/multi-select": "Checklist",
  "action/sort-ascending": "SortAscending",
  "action/more": "More",
  "action/rename": "Edit",
  "action/delete": "Delete",
  "navigation/panel-left": "Sidebar",
  "navigation/mail-unread": "MailUnread",
  "primary-level/overview": "Overview",
  "primary-level/calendar": "Calendar",
  "primary-level/contacts": "Contacts",
  "primary-level/mail": "Mail",
  "primary-level/settings": "Settings"
};

export function requestedIcons(root) {
  const found = new Set();
  const addCandidate = raw => {
    const resolved = resolveIcon(raw)?.resolvedAlias;
    if (resolved && allowed.has(resolved)) found.add(resolved);
  };

  function read(file) {
    const stat = fs.lstatSync(file, { throwIfNoEntry: false });
    if (stat?.isDirectory()) {
      if (path.basename(file) === "mock" || file === path.join(root, "src/assets")) return;
      fs.readdirSync(file).sort().forEach(name => read(path.join(file, name)));
    } else if (stat?.isFile() && /\.(?:json|m?js)$/.test(file)) {
      const text = fs.readFileSync(file, "utf8");
      // Match canonical/flat/hyphenated icon aliases (including primary-level/*).
      for (const match of text.matchAll(/(["'`])([a-z][a-z\d-]*(?:\/|-)[a-z\d-]+)\1/g)) {
        addCandidate(match[2]);
      }
      // Match bare icon names only in explicit icon/iconName fields.
      for (const match of text.matchAll(/["']?icon(?:Name)?["']?\s*:\s*(["'`])([a-z][a-z\d-]*)\1/g)) {
        addCandidate(match[2]);
      }
    }
  }
  for (const name of ["page-input.json", "page-bindings.json", "src", "page-components"]) {
    read(path.join(root, name));
  }
  return [...found].sort();
}

export function iconKeyword(alias) {
  if (Object.hasOwn(keywordOverrides, alias)) return keywordOverrides[alias];
  const segment = alias.split("/")[1] || alias;
  return segment.replace(/(^|-)([a-z])/g, (_, prefix, letter) => letter.toUpperCase());
}

export function projectIconFile(root, alias, theme) {
  return path.join(root, iconDirectory, alias.replace("/", "--") + "." + theme + ".svg");
}

export function svgImage(input) {
  if (typeof input !== "string" || input.length > 256 * 1024) return null;
  const svg = input.trim().replace(/^<\?xml[^?]*\?>\s*/, "");
  if (!/^<svg\b[^>]*>[\s\S]*<\/svg>$/i.test(svg)) return null;
  return /^<svg\b[^>]*\sxmlns\s*=/.test(svg)
    ? svg
    : svg.replace(/^<svg\b/, '<svg xmlns="http://www.w3.org/2000/svg"');
}

export function iconPair(root, alias) {
  const files = ["light", "dark"].map(theme => projectIconFile(root, alias, theme));
  if (!files.every(file => fs.lstatSync(file, { throwIfNoEntry: false })?.isFile())) return null;
  const images = files.map(file => svgImage(fs.readFileSync(file, "utf8")));
  return images.every(Boolean) ? { files, images } : null;
}
