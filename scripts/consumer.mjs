#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { catalog, select, ROOT } from "./consumer-lib.mjs";
import { pageTitlebarPolicy } from "./titlebar-scene.mjs";
import { readPatternRegistry } from "./pattern-contract-lib.mjs";

const USAGE = "consumer.mjs list | find <意图> [--type component|block|pattern|all] [--pattern <ID> --region <窗格> --scope detail-action --limit <N>] | describe <id...> [--context <语义>] [--full] [--since <已读接口状态.json>] [--write-state <状态.json>]";

const patternAliases = {
  "pattern-a-two-pane": "两栏 两栏布局 双栏 设置页 控制台 概览",
  "pattern-b-three-pane": "三栏 三栏布局 列表详情 邮件 工单 设备列表",
  "pattern-c-tool-workspace": "工具栏 工作区 文件管理 编辑器",
  "pattern-d-inspector": "检查器 属性面板 右侧检查器 详情检查器"
};

function tokenizeQuery(q) {
  const parts = q.match(/[a-z0-9-]+|[\u4e00-\u9fff]+/g) || [];
  const bigrams = parts.flatMap(t =>
    /[\u4e00-\u9fff]/.test(t) && t.length > 2
      ? Array.from({ length: t.length - 1 }, (_, idx) => t.slice(idx, idx + 2))
      : []
  );
  return { parts: [...new Set(parts)], bigrams: [...new Set(bigrams)] };
}

function scoreMatch(q, id, keywordsText, summaryText, extraTerms = []) {
  const idLower = id.toLowerCase();
  const kwTokens = keywordsText.toLowerCase().split(/\s+/).filter(Boolean);
  const summaryLower = summaryText.toLowerCase();
  const extraLower = extraTerms.map(t => t.toLowerCase());
  const { parts, bigrams } = tokenizeQuery(q);

  if (idLower === q) return 1000;
  if (kwTokens.includes(q)) return kwTokens[0] === q ? 600 : 500;

  let score = 0;
  // Exact word/phrase hits count once each across fields.
  for (const token of parts) {
    if (token === idLower) score += 200;
    else if (kwTokens.includes(token)) score += kwTokens[0] === token ? 140 : 100;
    else if (kwTokens.some(k => k.includes(token))) score += 45;
    else if (summaryLower.includes(token)) score += 30;
    else if (extraLower.some(e => e.includes(token))) score += 20;
  }

  // Secondary bigram fallback: lower weight and never overrides exact keyword match.
  const allText = [idLower, keywordsText.toLowerCase(), summaryLower, ...extraLower].join(" ");
  let bigramHits = 0;
  for (const bg of bigrams) {
    if (kwTokens.includes(bg)) score += kwTokens[0] === bg ? 35 : 25;
    else if (allText.includes(bg)) bigramHits++;
  }
  score += Math.min(bigramHits, 3) * 4;

  // Prefer shorter primary keyword match when otherwise tied.
  if (score > 0 && kwTokens.some(k => k.includes(q))) score += 35;
  return score;
}

const args = process.argv.slice(2);
const rawCommand = args.shift() || "help";
const command = ["--help", "-h"].includes(rawCommand) ? "help" : rawCommand;
const flags = new Map();
const ids = [];

for (let i = 0; i < args.length; i++) {
  const arg = args[i];
  if (["--help", "-h"].includes(arg)) {
    flags.set("--help", true);
  } else if (["--context", "--since", "--write-state", "--pattern", "--region", "--scope", "--limit", "--type"].includes(arg)) {
    if (!args[i + 1] || args[i + 1].startsWith("--")) throw Error("Missing " + arg);
    flags.set(arg, args[++i]);
  } else if (arg === "--full") {
    flags.set(arg, true);
  } else if (arg.startsWith("--")) {
    throw Error("Unknown option " + arg);
  } else {
    ids.push(arg);
  }
}

try {
  if (command === "help" || flags.has("--help")) {
    console.log(USAGE);
    process.exit(0);
  }

  const data = catalog();
  const context = flags.get("--context") || null;

  if (command === "describe") {
    if (!ids.length) throw Error("Provide at least one exact component ID or capability");
    const previous = flags.has("--since")
      ? JSON.parse(fs.readFileSync(flags.get("--since"), "utf8"))
      : { schemaVersion: 1, entries: {} };
    if (previous.schemaVersion !== 1 || !previous.entries || typeof previous.entries !== "object" || Array.isArray(previous.entries)) {
      throw Error("Invalid query state");
    }

    const next = { schemaVersion: 1, entries: { ...previous.entries } };
    const seen = new Set();
    let changed = 0;
    let unchanged = 0;

    for (const id of ids) {
      const c = select(id, context);
      const key = JSON.stringify([c.id, c.context, Boolean(flags.get("--full"))]);
      if (seen.has(key)) continue;
      seen.add(key);

      const paths = new Map();
      function collectSource(file) {
        if (paths.has(file)) return;
        const text = fs.readFileSync(path.join(ROOT, file), "utf8");
        paths.set(file, text);
        for (const m of text.matchAll(/\bfrom\s*["']([^"']+)["']|\bimport\s*["']([^"']+)["']/g)) {
          const spec = m[1] || m[2];
          if (spec.startsWith(".")) {
            collectSource(path.posix.normalize(path.posix.join(path.posix.dirname(file), spec)));
          }
        }
      }

      const contract = JSON.parse(fs.readFileSync(path.join(ROOT, "packages/component-contracts/src/components", c.id + ".json"), "utf8"));
      collectSource(contract.implementations.html.split("#")[0]);
      const coverage = flags.get("--full")
        ? JSON.parse(fs.readFileSync(path.join(ROOT, "consumer/coverage.json"), "utf8")).components.find(x => x.id === c.id)
        : null;
      const revision = crypto.createHash("sha256").update(JSON.stringify({ c, contract, sources: [...paths].sort(), coverage })).digest("hex");

      next.entries[key] = revision;
      if (previous.entries[key] === revision) {
        unchanged++;
        continue;
      }
      changed++;

      if (flags.get("--full")) {
        console.log(JSON.stringify({ consumer: c, coverage }, null, 2));
        continue;
      }
      if (c.requiresContext) {
        console.log(`${c.id}: 需选择语义场景\n可选 context: ${c.availableContexts.join(", ")}\n使用 describe ${c.id} --context <场景>\n`);
        continue;
      }

      const open = Object.entries(c.inputs).filter(([keyName]) => !Object.hasOwn(c.fixed, keyName));
      const options = Object.hasOwn(c.inputs, "title")
        ? { title: "<业务文案>" }
        : Object.hasOwn(c.inputs, "label")
          ? { label: "<业务文案>" }
          : {};
      if (c.requiredProps.includes("scopeOptions")) options.scopeOptions = ["<范围选项>"];
      const slots = Object.entries(c.slotSchemas).map(([name, rule]) =>
        name + ": " + (rule.items?.required ?? []).join(", ") + " 必填"
        + (rule.items?.properties?.buttonType?.enum ? "；buttonType=" + rule.items.properties.buttonType.enum.join("|") : "")
      );
      const example = { use: c.id, ...(c.context ? { context: c.context } : {}), options };
      if (Object.hasOwn(c.slotSchemas, "main-detail-actions")) {
        example.slots = { "main-detail-actions": [{ id: "delete", label: "删除", icon: "action/delete" }] };
        example.actionBehaviors = { delete: "delete-current" };
      }

      const writable = open.map(([k, r]) =>
        k + (r.enum ? ":" + r.enum.join("|") : r.type ? ":" + r.type : "") + (Object.hasOwn(r, "default") ? "=" + JSON.stringify(r.default) : "")
      ).join(", ");
      console.log(
        `${c.id}${c.context ? " / " + c.context : ""}: ${c.keywords || c.summary}\n`
        + `可写: ${writable}\n`
        + `插槽: ${c.slots.join(", ") || "无"}`
        + `${c.requiredProps.length ? "\n必填: " + c.requiredProps.join(", ") : ""}`
        + `${c.requiredSlot ? "\nPattern槽位: " + c.requiredSlot : ""}`
        + `${Object.keys(c.fixed).length ? "\n固定（勿填写）: " + JSON.stringify(c.fixed) : ""}\n`
        + `示例: ${JSON.stringify(example)}`
        + `${slots.length ? "\n插槽结构: " + slots.join(" / ") : ""}\n`
      );
    }

    if (flags.has("--since")) {
      console.log(`接口增量: ${changed} 更新，${unchanged} 未变化；未变化项沿用已读接口。`);
    }
    if (flags.has("--write-state")) {
      const file = path.resolve(flags.get("--write-state"));
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, JSON.stringify(next, null, 2) + "\n");
    }
  } else if (command === "list") {
    console.log(data.components.map(c => `${c.id}: ${c.keywords || c.summary}`).join("\n"));
  } else if (command === "find") {
    const q = ids.join(" ").trim().toLowerCase();
    if (!q) throw Error("Provide a search intent");
    const type = flags.get("--type") || "component";
    if (!["component", "block", "pattern", "all"].includes(type)) {
      throw Error("Invalid --type (use component|block|pattern|all)");
    }
    const patternId = flags.get("--pattern");
    const region = flags.get("--region");
    const scope = flags.get("--scope");
    const registry = readPatternRegistry();
    const pattern = patternId ? registry.patterns.find(p => p.id === patternId) : null;
    if (patternId && !pattern) throw Error("Unknown Pattern: " + patternId);
    if (region && (!pattern || !pattern.paneOrder.includes(region))) {
      throw Error("--region must belong to the selected --pattern");
    }
    if (scope && scope !== "detail-action") throw Error("Unknown scope: " + scope);

    if (scope === "detail-action") {
      const detail = pattern && pageTitlebarPolicy(ROOT, pattern.id).preset.segments.find(segment => segment.businessActionSlot);
      if (!detail || (region && region !== detail.id)) {
        throw Error("CAPABILITY_GAP: this Pattern / region has no registered detail action slot");
      }
      console.log("组合: titlebar / " + detail.semanticContext + " → " + detail.businessActionSlot + "；page-input 使用 detailActions，动作与行为由业务声明。");
      process.exit(0);
    }

    const limit = flags.has("--limit") ? Number(flags.get("--limit")) : 5;
    if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw Error("Invalid --limit (use 1..50)");

    const blocks = JSON.parse(fs.readFileSync(path.join(ROOT, "references/blocks/index.json"), "utf8")).blocks || [];
    const blockHits = blocks.map(b => ({
      b,
      score: scoreMatch(q, b.id, b.title || "", b.when || "", (b.scenarios || []).map(s => `${s.name} ${s.description}`))
    })).filter(x => x.score > 0).sort((a, b) => b.score - a.score || a.b.id.localeCompare(b.b.id)).slice(0, limit);

    const patternHits = registry.patterns.map(p => ({
      p,
      score: scoreMatch(q, p.id, patternAliases[p.id] || "", p.name || "", p.paneOrder || [])
    })).filter(x => x.score > 0).sort((a, b) => b.score - a.score || a.p.id.localeCompare(b.p.id)).slice(0, limit);

    const slots = new Map((pattern?.slots ?? []).map(s => [s.id, s]));
    const compHits = data.components.map(c => {
      const rules = data.rules
        .filter(r => r.rendererKey === c.id && (!context || r.context === context))
        .filter(r => {
          if (!r.requiredSlot || !pattern) return true;
          const slot = slots.get(r.requiredSlot);
          return slot && (!region || slot.owner === region || slot.owner === "page");
        });
      const base = scoreMatch(q, c.id, c.keywords || "", c.summary || "", rules.flatMap(r => [r.context, ...r.capabilities]));
      // Region scoping breaks ties only; never overrides an exact component ID/keyword hit.
      const scopedBonus = base > 0 && region && rules.some(r => slots.get(r.requiredSlot)?.owner === region) ? 15 : 0;
      return { c, rules, score: base + scopedBonus };
    })
      .filter(x => x.score > 0 && (!context || x.rules.length))
      .sort((a, b) => b.score - a.score || a.c.id.localeCompare(b.c.id))
      .slice(0, limit);

    const lines = [];
    if (type === "component" || type === "all") {
      if (type === "all" && compHits.length) lines.push("[component]");
      for (const { c, rules } of compHits) {
        const contexts = [...new Set(rules.map(r => r.context))];
        const shown = contexts.slice(0, 3);
        const more = contexts.length > 3 ? ` (+${contexts.length - 3} more，用 describe ${c.id} 查看全部)` : "";
        lines.push(c.id + ": " + (c.keywords || c.summary) + (shown.length ? "\n场景: " + shown.join(", ") + more : ""));
      }
    }
    if (type === "block" || type === "all") {
      if (type === "all" && blockHits.length) lines.push("[block]");
      for (const { b } of blockHits) {
        lines.push(`${b.id} (${b.title}): ${b.when}\n读取: discover-page.mjs --task "<任务>" --block ${b.id}`);
      }
    }
    if (type === "pattern" || type === "all") {
      if (type === "all" && patternHits.length) lines.push("[pattern]");
      for (const { p } of patternHits) {
        lines.push(`${p.id}: ${(p.paneOrder || []).join(" -> ")} (${patternAliases[p.id] || ""})`);
      }
    }
    if (type === "component") {
      if (!compHits.length && blockHits.length) {
        lines.push(`推荐 Block: ${blockHits[0].b.id} (${blockHits[0].b.title}) — 用 --type block 或 discover-page.mjs --block ${blockHits[0].b.id}`);
      } else if (!compHits.length && patternHits.length) {
        lines.push(`推荐 Pattern: ${patternHits[0].p.id} — 用 --type pattern 查看`);
      } else if (blockHits.length && blockHits[0].score >= 140) {
        lines.push(`相关 Block: ${blockHits[0].b.id} (${blockHits[0].b.title})`);
      }
    }

    console.log(lines.length ? lines.join("\n") : "NO_QUERY_MATCH: 用组件/Block/Pattern 功能名重查；确认无注册资产后，再记录能力缺口");
  } else {
    console.log(USAGE);
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
