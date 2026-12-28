#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { iconDirectory, iconKeyword, iconPair, projectIconFile, requestedIcons, svgImage } from "./project-icons.mjs";

const defaultBase = "https://octo.hdesign.huawei.com";

export async function fetchProjectIcons(root, { baseUrl = defaultBase, timeout = 10000, offline = false } = {}) {
  root = fs.realpathSync(root);
  const aliases = requestedIcons(root);
  const cached = aliases.filter(alias => iconPair(root, alias));
  const newAliases = aliases.filter(alias => !cached.includes(alias));
  const resolved = [...cached];
  let provider = "cache-only";
  const summary = () => ({
    provider, resolved, cached, missed: aliases.filter(alias => !resolved.includes(alias)),
    directory: path.join(root, iconDirectory)
  });
  if (!newAliases.length) return summary();
  if (offline || process.env.TUI_OFFLINE_ICONS === "1") {
    provider = "offline-skipped";
    return summary();
  }

  function request(endpoint, params = {}, ms = timeout) {
    const url = new URL("/assetRepository/iconPlus/" + endpoint, baseUrl);
    url.search = new URLSearchParams(params).toString();
    return fetch(url, { signal: AbortSignal.timeout(ms) }).then(response => {
      if (!response.ok) throw new Error(endpoint + " HTTP " + response.status);
      return response.json();
    });
  }

  // Connectivity probe (5s, aligned with gts-ep-coder): returns parsed config, or null when unreachable.
  // Outside the intranet, automatically falls back to built-in Lucide icons without failing.
  const config = await request("getConfig", {}, Math.min(timeout, 5000)).catch(() => null);
  provider = config ? "reachable" : "unreachable";
  if (!config) return summary();

  const keywords = new Set(newAliases.map(iconKeyword));
  const array = value => Array.isArray(value) ? value : value ? [value] : [];
  const search = await request("getIconInfo", {
    keyword: [...keywords].join(","), topK: "5", source_id: "6", group_id: "74,77,93"
  }).catch(() => null);
  if (!search) {
    provider = "search-unavailable";
    return summary();
  }
  const byKeyword = new Map();
  for (const { keyword, icons } of array(search)) {
    const requested = [...keywords].find(name => name.toLowerCase() === String(keyword).toLowerCase());
    if (!requested) continue;
    const candidates = array(icons).filter(item => typeof item?.url === "string" && item.url);
    const match = candidates.find(item => String(item.englishName).toLowerCase() === requested.toLowerCase())
      ?? candidates.sort((a, b) => (b.score || 0) - (a.score || 0))[0];
    if (match) byKeyword.set(requested, match);
  }
  const matches = [...new Map([...byKeyword.values()].map(match => [match.url, match])).values()];
  if (!matches.length) return summary();

  const size = config.size?.find(value => value.key === "24")?.key ?? config.size?.[0]?.key ?? "24";
  const style = config.style?.find(value => value.key === "border")?.value ?? config.style?.[0]?.value ?? "线性";
  const color = values => values?.find(value => value.style === style)?.id ?? values?.[0]?.id;
  const lightColor = color(config.colors) ?? "";
  const getTheme = async (theme, themeColor) => {
    const payload = await request("getIcon", {
      url: matches.map(match => match.url).join(","),
      name: matches.map(match => match.name).filter(Boolean).join(","),
      category: [...new Set(matches.map(match => match.category).filter(Boolean))].join(","),
      theme, color: themeColor, size, style, fileType: "svg",
    }).catch(() => null);
    return new Map(array(payload).map(item => [item.url, svgImage(item.data)]));
  };
  const [light, dark] = await Promise.all([
    getTheme("light", lightColor), getTheme("dark", color(config.dark_colors) ?? lightColor)
  ]);

  for (const alias of newAliases) {
    const url = byKeyword.get(iconKeyword(alias))?.url;
    const svg = light.get(url);
    if (!svg) continue;
    const directory = path.join(root, iconDirectory);
    let parent = root;
    for (const part of iconDirectory.split("/")) {
      parent = path.join(parent, part);
      const existing = fs.lstatSync(parent, { throwIfNoEntry: false });
      if (existing && !existing.isDirectory()) throw new Error("ICON_OUTPUT_PATH: " + parent);
      if (!existing) {
        try { fs.mkdirSync(parent); }
        catch (error) { if (error.code !== "EEXIST" || !fs.lstatSync(parent).isDirectory()) throw error; }
      }
    }
    for (const [theme, image] of [["light", svg], ["dark", dark.get(url) ?? svg]]) {
      const file = projectIconFile(root, alias, theme);
      if (!fs.existsSync(file)) {
        try { fs.writeFileSync(file, image + "\n", { flag: "wx" }); }
        catch (error) { if (error.code !== "EEXIST") throw error; }
      }
    }
    if (iconPair(root, alias)) resolved.push(alias);
  }
  return summary();
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const args = process.argv.slice(2), options = new Map();
    if (!args.length || args.includes("--help") || args.includes("-h")) {
      console.log('Usage: fetch-icons.mjs --dir "<project>" [--base-url <url>] [--timeout <ms>] [--offline]');
      process.exit(0);
    }
    let offline = false;
    for (let index = 0; index < args.length; index++) {
      const flag = args[index];
      if (flag === "--offline") { offline = true; continue; }
      const value = args[++index];
      if (!["--dir", "--base-url", "--timeout"].includes(flag) || !value || value.startsWith("--")) {
        throw new Error("Unknown or incomplete option " + flag);
      }
      options.set(flag, value);
    }
    if (!options.has("--dir")) throw new Error('Usage: fetch-icons.mjs --dir "<project>" [--base-url <url>] [--timeout <ms>] [--offline]');
    const timeout = Number(options.get("--timeout") ?? 10000);
    if (!Number.isInteger(timeout) || timeout < 1 || timeout > 120000) throw new Error("Invalid icon request timeout");
    const report = await fetchProjectIcons(options.get("--dir"), { baseUrl: options.get("--base-url"), timeout, offline });
    console.log("RESULT: OK");
    console.log(`RESOLVED: ${report.resolved.length}, MISSED: ${report.missed.length}, CACHED: ${report.cached.length}`);
    if (report.missed.length) console.log("MISSED_LIST: " + report.missed.join(", "));
    console.log("ICONPLUS: " + report.provider);
    if (report.missed.length || report.provider !== "reachable") console.log("FALLBACK: lucide");
    console.log("ICONS_DIR: " + report.directory);
  } catch (error) {
    console.error("RESULT: FAIL | " + error.message);
    process.exitCode = 1;
  }
}
