#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { officialBlockIds } from "./page-runtime-paths.mjs";

const SKILL_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const CATEGORY_LABEL = {
  "block-candidate": "候选沉淀",
  "variant-gap": "变体缺口",
  "business-only": "业务特例"
};

const CATEGORY_PRIORITY = {
  "block-candidate": 0,
  "variant-gap": 1,
  "business-only": 2
};

function loadOfficialAssetIds() {
  const ids = new Set(officialBlockIds);
  const catalogPath = path.join(SKILL_ROOT, "consumer/catalog.json");
  if (fs.existsSync(catalogPath)) {
    const catalog = JSON.parse(fs.readFileSync(catalogPath, "utf8"));
    for (const c of catalog.components || []) {
      if (c.id) ids.add(c.id);
    }
  }
  return ids;
}

function listProjectCustomAssets(projectDir, officialIds) {
  const root = fs.realpathSync(path.resolve(projectDir));
  const projectName = path.basename(root);
  const baseDir = path.join(root, "src/custom-assets");
  if (!fs.existsSync(baseDir)) return [];

  const rows = [];
  for (const entry of fs.readdirSync(baseDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    if (!entry.isDirectory() || entry.name.startsWith(".")) continue;
    const dir = path.join(baseDir, entry.name);
    const metaPath = path.join(dir, "meta.json");
    let meta = null;
    let parseError = null;
    if (fs.existsSync(metaPath)) {
      try { meta = JSON.parse(fs.readFileSync(metaPath, "utf8")); }
      catch (err) { parseError = err.message; }
    }
    const files = fs.readdirSync(dir).filter((f) => !f.startsWith(".")).sort();
    const jsFiles = files.filter((f) => /\.(?:m?js|ts)$/.test(f));
    const hasDomTag = jsFiles.some((f) => /data-custom-asset/.test(fs.readFileSync(path.join(dir, f), "utf8")));
    const lines = files
      .filter((f) => /\.(?:m?js|ts|css)$/.test(f))
      .reduce((sum, f) => sum + fs.readFileSync(path.join(dir, f), "utf8").split(/\r?\n/).length, 0);

    const id = meta?.id || entry.name;
    rows.push({
      id,
      name: meta?.name || id,
      category: meta?.category || "block-candidate",
      reason: meta?.reason || "",
      basedOn: Array.isArray(meta?.basedOn) ? meta.basedOn : [],
      reviewedCandidates: Array.isArray(meta?.reviewedCandidates) ? meta.reviewedCandidates : [],
      page: meta?.page || "",
      owner: meta?.owner || "",
      createdAt: meta?.createdAt || "",
      project: projectName,
      projectDir: root,
      path: path.join("src/custom-assets", entry.name),
      lines,
      hasMeta: Boolean(meta),
      hasDomTag,
      promotedInSkill: officialIds.has(id),
      ...(parseError ? { parseError } : {})
    });
  }
  return rows;
}

export function auditCustomAssets(projectDirs) {
  const officialIds = loadOfficialAssetIds();
  const projects = [...new Set(projectDirs.map((d) => fs.realpathSync(path.resolve(d))))];
  const entries = projects.flatMap((dir) => listProjectCustomAssets(dir, officialIds));

  const grouped = new Map();
  for (const item of entries) {
    if (!grouped.has(item.id)) {
      grouped.set(item.id, {
        id: item.id,
        name: item.name,
        category: item.category,
        promotedInSkill: item.promotedInSkill,
        projectCount: 0,
        projects: [],
        basedOn: new Set(),
        reasons: [],
        locations: []
      });
    }
    const record = grouped.get(item.id);
    record.projectCount += 1;
    record.projects.push(item.project);
    for (const dep of item.basedOn) record.basedOn.add(dep);
    if (item.reason && !record.reasons.includes(item.reason)) record.reasons.push(item.reason);
    record.locations.push(`${item.project}/${item.path}`);
  }

  const summary = [...grouped.values()]
    .map((g) => ({
      ...g,
      basedOn: [...g.basedOn].sort()
    }))
    .sort((a, b) => {
      if (b.projectCount !== a.projectCount) return b.projectCount - a.projectCount;
      const pa = CATEGORY_PRIORITY[a.category] ?? 9;
      const pb = CATEGORY_PRIORITY[b.category] ?? 9;
      if (pa !== pb) return pa - pb;
      return a.id.localeCompare(b.id);
    });

  return {
    ok: true,
    scannedProjects: projects.length,
    totalInstances: entries.length,
    uniqueCustomAssets: summary.length,
    summary,
    entries
  };
}

export function formatCustomAssetMarkdown(report) {
  const lines = [
    "# 特殊设计资产盘点清单",
    "",
    `- 扫描项目数：${report.scannedProjects}`,
    `- 特殊资产总数：${report.uniqueCustomAssets} 个（共出现 ${report.totalInstances} 次）`,
    ""
  ];
  if (!report.summary.length) {
    lines.push("当前扫描的项目中没有登记任何特殊设计资产。");
    return lines.join("\n") + "\n";
  }
  lines.push("| 资产 ID | 名称 | 分类 | 出现项目数 | 复用官方底座 | 缺口原因 | 源码位置 | 状态 |");
  lines.push("| --- | --- | --- | ---: | --- | --- | --- | --- |");
  for (const row of report.summary) {
    const cat = CATEGORY_LABEL[row.category] || row.category;
    const base = row.basedOn.length ? row.basedOn.join(", ") : "-";
    const reason = (row.reasons[0] || "-").replaceAll("|", "\\|");
    const loc = row.locations.join("<br>").replaceAll("|", "\\|");
    const status = row.promotedInSkill ? "✅ 已收入官方 Skill（可替换）" : row.category === "business-only" ? "仅本业务保留" : "待评审沉淀";
    lines.push(`| \`${row.id}\` | ${row.name} | ${cat} | ${row.projectCount} | ${base} | ${reason} | \`${loc}\` | ${status} |`);
  }
  return lines.join("\n") + "\n";
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (!args.length || args.includes("--help") || args.includes("-h")) {
    console.log('audit-custom-assets.mjs --projects "<dir1>,<dir2>" [--format markdown|json] [--out <file>]');
    process.exit(0);
  }
  const value = (flag) => {
    const idx = args.indexOf(flag);
    return idx >= 0 ? args[idx + 1] : null;
  };
  const raw = value("--projects") || value("--project") || "";
  const dirs = raw.split(",").map((s) => s.trim()).filter(Boolean);
  if (!dirs.length) {
    console.error("Provide --projects <dir1,dir2> or --project <dir>");
    process.exit(1);
  }
  const format = value("--format") || "markdown";
  const out = value("--out");
  const report = auditCustomAssets(dirs);
  const text = format === "json" ? JSON.stringify(report, null, 2) + "\n" : formatCustomAssetMarkdown(report);
  if (out) {
    fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
    fs.writeFileSync(path.resolve(out), text);
  }
  process.stdout.write(text);
}
