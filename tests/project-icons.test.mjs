import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { fetchProjectIcons } from "../scripts/fetch-icons.mjs";
import { iconPair, requestedIcons } from "../scripts/project-icons.mjs";
import { exportOffline } from "../scripts/offline.mjs";

const iconMap = fileURLToPath(new URL("../packages/components-html/src/icon-map.js", import.meta.url));
const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M1 1H9"/></svg>';
const callsFor = async project => {
  const root = path.join(project, "components/_runtime/packages/components-html/src");
  fs.mkdirSync(root, { recursive: true });
  fs.copyFileSync(iconMap, path.join(root, "icon-map.js"));
  fs.mkdirSync(path.join(project, "styles"));
  fs.writeFileSync(path.join(project, "styles/index.css"), "body {}");
  fs.writeFileSync(path.join(project, "main.js"), `import { iconMarkup } from "./components/_runtime/packages/components-html/src/icon-map.js";
    globalThis.projectIcon = iconMarkup("field/search");
    globalThis.fallbackIcon = iconMarkup("action/settings");`);
  exportOffline(project, { format: "single-file" });
  const html = fs.readFileSync(path.join(project, "out/页面.html"), "utf8");
  const context = {};
  vm.runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1], context);
  return context;
};

test("IconPlus uses requested aliases, preserves cached SVG, and falls back to current icons", async t => {
  const offline = process.env.TUI_OFFLINE_ICONS;
  delete process.env.TUI_OFFLINE_ICONS;
  t.after(() => { if (offline !== undefined) process.env.TUI_OFFLINE_ICONS = offline; });
  const project = fs.mkdtempSync(path.join(os.tmpdir(), "tui-icon-test-"));
  t.after(() => fs.rmSync(project, { recursive: true, force: true }));
  fs.writeFileSync(path.join(project, "page-input.json"), JSON.stringify({
    icons: ["field/search", "action/settings", "window/close", "field/search"]
  }));
  assert.deepEqual(requestedIcons(project), ["action/settings", "field/search"]);
  t.mock.method(globalThis, "fetch", async () => { throw new Error("IconPlus unavailable"); });
  const outside = await fetchProjectIcons(project);
  assert.deepEqual(outside.missed, ["action/settings", "field/search"]);
  const baseline = await callsFor(project);
  assert.match(baseline.projectIcon, /data-icon-source="lucide@/);

  const requested = [];
  globalThis.fetch.mock.mockImplementation(async url => {
    const endpoint = url.pathname.split("/").at(-1);
    requested.push(endpoint + (url.searchParams.has("theme") ? ":" + url.searchParams.get("theme") : ""));
    if (endpoint === "getConfig") return Response.json({});
    if (endpoint === "getIconInfo") {
      assert.equal(url.searchParams.get("keyword"), "Settings,Search");
      return Response.json([{ keyword: "Search", icons: [
        { englishName: "Unrelated", score: 100, url: "wrong" },
        { englishName: "search", score: 1, url: "right" }
      ] }]);
    }
    assert.equal(url.searchParams.get("url"), "right");
    return Response.json(url.searchParams.get("theme") === "light" ? [{ url: "right", data: svg }] : []);
  });
  const first = await fetchProjectIcons(project);
  assert.deepEqual(first.resolved, ["field/search"]);
  assert.deepEqual(first.missed, ["action/settings"]);
  assert.deepEqual(requested, ["getConfig", "getIconInfo", "getIcon:light", "getIcon:dark"]);
  assert.deepEqual(iconPair(project, "field/search").images, [svg, svg]);

  fs.writeFileSync(path.join(project, "page-input.json"), JSON.stringify({ icons: ["field/search"] }));
  const second = await fetchProjectIcons(project);
  assert.deepEqual(second.cached, ["field/search"]);
  assert.equal(requested.length, 4);
  exportOffline(project, { format: "single-file" });
  const html = fs.readFileSync(path.join(project, "out/页面.html"), "utf8");
  const context = {};
  vm.runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1], context);
  assert.match(context.projectIcon, /data-icon-source="harmonyos-iconplus".*data:image\/svg\+xml;base64/);
  assert.equal(context.fallbackIcon, baseline.fallbackIcon);
});
