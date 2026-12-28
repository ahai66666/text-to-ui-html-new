import { bindColorReferences } from "../../packages/components-html/src/color-references/index.js";
import { DEFAULT_CHECKBOX_CARD_ITEMS, DEFAULT_MAIL_CARD_ITEMS, DEFAULT_SCHEDULE_CARD_ITEMS, renderCard, renderCollapsibleNavigationGroup, renderGroupedMailList, renderHtmlComponent, renderIconButtonGroup, renderPrimaryNavigationSidebar, renderRuntimeHtmlComponent } from "../../packages/components-html/src/index.js";
import { bindPreviewInteractions } from "./preview-interactions.js";
import { renderContractInspectorBodyHtml } from "./contract-inspector.js";
import { readinessInfoFor, setCatalogPolicy } from "./catalog-helpers.js";
import { mountPatternBaseline } from "./pattern-baseline.js";

const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const chevronSvg = '<svg class="gallery-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>';
const statusEl = document.querySelector("#gallery-status");
const setStatus = message => { if (statusEl) statusEl.textContent = message; };

let data = globalThis.__TUI_GALLERY_DATA__ || null;
let activeCleanup = null;
let previewSequence = 0;
let searchQuery = "";
const openSections = new Set(["controls", "blocks", "patterns"]);
const openCategories = new Set();

const foundationItems = [
  { id: "type", label: "字体与排版", english: "Typography", desc: "HarmonyOS PC 排版层级、字号、字重与行高 Token。" },
  { id: "spacing", label: "间距与布局", english: "Spacing & Layout", desc: "标准间距阶梯、圆角与桌面端栏宽布局 Token。" },
  { id: "tokens", label: "色彩与设计 Token", english: "Design Tokens", desc: "来自 packages/tokens 的色彩、阴影与尺寸变量。" },
  { id: "icons", label: "图标库", english: "Icon Library", desc: "外网默认使用内置 Lucide 语义图标，内网运行 fetch-icons.mjs 自动切换 IconPlus 双主题 SVG。" }
];

const feedbackCopy = {
  info: { label: "Info / 信息", message: "系统将在今晚自动完成更新。", action: "查看详情" },
  success: { label: "Success / 成功", message: "所有修改已经同步到云端。", action: "查看详情" },
  warning: { label: "Warning / 警告", message: "连接不稳定，部分内容可能暂时无法加载。", action: "重新连接" },
  danger: { label: "Danger / 危险", message: "存储空间不足，请清理空间后重试。", action: "清理空间" },
  neutral: { label: "Neutral / 中性", message: "当前为只读模式，部分编辑操作暂不可用。", action: "知道了" }
};

const patternZhNames = {
  "pattern-a-two-pane": "两栏页面",
  "pattern-b-three-pane": "三栏列表详情",
  "pattern-c-tool-workspace": "工具工作区",
  "pattern-d-inspector": "带检查器工作区"
};

function componentDisplay(c) {
  const english = c.logicalName.split("/")[0];
  const zh = data.consumerById?.[c.id]?.zhName || english;
  return { english, zh };
}

function patternDisplay(p) {
  return { english: p.id, zh: patternZhNames[p.id] || p.name || p.id };
}
function badge(label, tone = "neutral") {
  return renderHtmlComponent("badge", { label, tone });
}

function specimensFor(c) {
  const base = c.specimens?.length ? c.specimens : [{ id: "default", variant: c.variants?.[0] || "default", state: "default" }];
  return c.id === "alert" ? base.map(s => ({ ...(feedbackCopy[s.variant] || feedbackCopy.info), ...s })) : base;
}

function componentGroups() {
  const comps = data.metadata.components;
  const byId = new Map(comps.map(c => [c.id, c]));
  const raw = data.metadata.registryPolicy?.comparisonGroups || [...new Set(comps.map(c => c.category))].map(id => ({
    id,
    label: comps.find(c => c.category === id)?.categoryLabel || id,
    componentIds: comps.filter(c => c.category === id).map(c => c.id)
  }));
  return raw.map(g => ({
    id: g.id,
    label: g.label,
    items: g.componentIds.filter(id => byId.has(id)).map(id => byId.get(id))
  })).filter(g => g.id !== "specialized" && g.items.length);
}

function parseRoute() {
  const raw = decodeURIComponent((location.hash || "").replace(/^#/, "")).trim();
  if (!raw || raw === "runtime-view") return { section: "controls", id: data.metadata.components[0]?.id || "button" };
  if (raw === "pattern-view") return { section: "patterns", id: "primary-page" };
  if (raw === "icon-library") return { section: "foundations", id: "icons" };
  const [head, rest] = raw.split("/");
  if (head === "foundations" && foundationItems.some(f => f.id === rest)) return { section: "foundations", id: rest };
  if (head === "controls" && data.contracts[rest]) return { section: "controls", id: rest };
  if (head === "blocks" && data.blocks.some(b => b.id === rest)) return { section: "blocks", id: rest };
  if (head === "patterns" && (rest === "primary-page" || rest === "secondary-page" || data.patternRegistry.patterns.some(p => p.id === rest))) return { section: "patterns", id: rest };
  if (data.contracts[raw]) return { section: "controls", id: raw };
  return { section: "foundations", id: "type" };
}

function buildSearchIndex() {
  const entries = [];
  for (const f of foundationItems) {
    entries.push({ group: "设计基础", route: `foundations/${f.id}`, label: f.label, english: f.english, hay: `${f.id} ${f.label} ${f.english} ${f.desc}`.toLowerCase() });
  }
  for (const c of data.metadata.components) {
    const meta = data.consumerById?.[c.id] || {};
    const { english, zh } = componentDisplay(c);
    entries.push({ group: "组件库", route: `controls/${c.id}`, label: zh, english, specimenOnly: meta.specimenOnly, hay: `${c.id} ${english} ${zh} ${c.logicalName} ${c.categoryLabel} ${meta.keywords || ""} ${meta.summary || ""}`.toLowerCase() });
  }
  for (const b of data.blocks) {
    entries.push({ group: "组合资产 · Block", route: `blocks/${b.id}`, label: b.title, english: b.id, hay: `${b.id} ${b.title} ${b.when || ""} ${b.region || ""}`.toLowerCase() });
  }
  entries.push({ group: "组合资产 · Pattern", route: "patterns/primary-page", label: "一级页面", english: "primary-page", hay: "primary-page 一级页面 pattern runtime renderer 两栏 三栏 工作区 检查器".toLowerCase() });
  entries.push({ group: "组合资产 · Pattern", route: "patterns/secondary-page", label: "二级页面", english: "secondary-page", hay: "secondary-page 二级页面 延续一级布局 弹出新页面".toLowerCase() });
  for (const p of data.patternRegistry.patterns) {
    const { english, zh } = patternDisplay(p);
    entries.push({ group: "组合资产 · Pattern", route: `patterns/${p.id}`, label: zh, english, hay: `${p.id} ${zh} ${p.name || ""} ${(p.paneOrder || []).join(" ")}`.toLowerCase() });
  }
  return entries;
}

function renderSidebar(route) {
  const nav = document.querySelector("#gallery-nav");
  if (!nav) return;
  const activeRoute = `${route.section}/${route.id}`;
  const q = searchQuery.trim().toLowerCase();

  if (q) {
    const terms = q.split(/\s+/).filter(Boolean);
    const hits = buildSearchIndex().filter(item => terms.every(t => item.hay.includes(t)));
    if (!hits.length) {
      nav.innerHTML = `<p class="gallery-note" role="status" style="padding:8px 10px;">未找到匹配的资产</p>`;
      return;
    }
    const grouped = new Map();
    for (const h of hits) {
      if (!grouped.has(h.group)) grouped.set(h.group, []);
      grouped.get(h.group).push(h);
    }
    nav.innerHTML = [...grouped.entries()].map(([groupLabel, items]) => `
      <div class="gallery-nav-group">
        <span>${esc(groupLabel)}</span>
        <ul class="gallery-nav-list">
          ${items.map(it => `<li><a href="#${esc(it.route)}" ${activeRoute === it.route ? 'aria-current="page"' : ""}><span>${esc(it.english)} · ${esc(it.label)}</span>${it.specimenOnly ? '<span class="gallery-specimen-dot">示例</span>' : ""}</a></li>`).join("")}
        </ul>
      </div>
    `).join("");
    return;
  }

  const groups = componentGroups();
  if (route.section === "controls") {
    const activeCat = groups.find(g => g.items.some(i => i.id === route.id));
    if (activeCat) openCategories.add(activeCat.id);
  }
  if (!openCategories.size && groups[0]) openCategories.add(groups[0].id);

  nav.innerHTML = `
    <div class="gallery-nav-group">
      <span>设计基础</span>
      ${foundationItems.map(f => `<a href="#foundations/${esc(f.id)}" ${activeRoute === `foundations/${f.id}` ? 'aria-current="page"' : ""}><span>${esc(f.label)}</span>${f.id === "icons" ? `<span class="gallery-category-count">${data.icons.length}</span>` : ""}</a>`).join("")}
    </div>
    <div class="gallery-nav-group">
      <span>组件库</span>
      <button type="button" class="gallery-nav-toggle${route.section === "controls" ? " is-active" : ""}" data-toggle-section="controls" aria-expanded="${openSections.has("controls")}">
        <span>所有组件</span>
        <span class="gallery-category-count">${data.metadata.components.length}</span>
        ${chevronSvg}
      </button>
      <div class="gallery-component-nav" ${openSections.has("controls") ? "" : "hidden"}>
        ${groups.map(cat => `
          <div>
            <button type="button" class="gallery-category-toggle" data-toggle-cat="${esc(cat.id)}" aria-expanded="${openCategories.has(cat.id)}">
              <span>${esc(cat.label)}</span>
              <span class="gallery-category-count">${cat.items.length}</span>
              ${chevronSvg}
            </button>
            <ul class="gallery-nav-list" ${openCategories.has(cat.id) ? "" : "hidden"}>
              ${cat.items.map(c => {
                const specimen = data.consumerById?.[c.id]?.specimenOnly;
                const { english, zh } = componentDisplay(c);
                return `<li><a href="#controls/${esc(c.id)}" ${activeRoute === `controls/${c.id}` ? 'aria-current="page"' : ""} title="${esc(english)} · ${esc(zh)}"><span>${esc(english)} · ${esc(zh)}</span>${specimen ? '<span class="gallery-specimen-dot">示例</span>' : ""}</a></li>`;
              }).join("")}
            </ul>
          </div>
        `).join("")}
      </div>
    </div>
    <div class="gallery-nav-group">
      <span>组合资产</span>
      <button type="button" class="gallery-nav-toggle${route.section === "blocks" ? " is-active" : ""}" data-toggle-section="blocks" aria-expanded="${openSections.has("blocks")}">
        <span>Block 业务组合</span>
        <span class="gallery-category-count">${data.blocks.length}</span>
        ${chevronSvg}
      </button>
      <ul class="gallery-nav-list gallery-component-nav" ${openSections.has("blocks") ? "" : "hidden"}>
        ${data.blocks.map(b => `<li><a href="#blocks/${esc(b.id)}" ${activeRoute === `blocks/${b.id}` ? 'aria-current="page"' : ""}><span>${esc(b.id)} · ${esc(b.title)}</span></a></li>`).join("")}
      </ul>
      <button type="button" class="gallery-nav-toggle${route.section === "patterns" ? " is-active" : ""}" data-toggle-section="patterns" aria-expanded="${openSections.has("patterns")}">
        <span>Pattern 页面骨架</span>
        <span class="gallery-category-count">2</span>
        ${chevronSvg}
      </button>
      <ul class="gallery-nav-list gallery-component-nav" ${openSections.has("patterns") ? "" : "hidden"}>
        <li><a href="#patterns/primary-page" ${activeRoute === "patterns/primary-page" || (route.section === "patterns" && route.id.startsWith("pattern-")) ? 'aria-current="page"' : ""} title="primary-page · 一级页面"><span>primary-page · 一级页面</span></a></li>
        <li><a href="#patterns/secondary-page" ${activeRoute === "patterns/secondary-page" ? 'aria-current="page"' : ""} title="secondary-page · 二级页面"><span>secondary-page · 二级页面</span></a></li>
      </ul>
    </div>
  `;

  nav.querySelectorAll("[data-toggle-section]").forEach(btn => btn.addEventListener("click", () => {
    const key = btn.dataset.toggleSection;
    if (openSections.has(key)) openSections.delete(key); else openSections.add(key);
    renderSidebar(route);
  }));
  nav.querySelectorAll("[data-toggle-cat]").forEach(btn => btn.addEventListener("click", () => {
    const key = btn.dataset.toggleCat;
    if (openCategories.has(key)) openCategories.delete(key); else openCategories.add(key);
    renderSidebar(route);
  }));
}

function setPageHeader(breadcrumb, title, sub, intro) {
  document.querySelector("#gallery-breadcrumb").textContent = breadcrumb;
  document.querySelector("#gallery-page-title").innerHTML = `${esc(title)}${sub ? `<span class="gallery-title-english"> · ${esc(sub)}</span>` : ""}`;
  document.querySelector("#gallery-page-intro").textContent = intro || "";
}

function renderFoundationView(id, stage) {
  const item = foundationItems.find(f => f.id === id) || foundationItems[0];
  setPageHeader(`Text to UI / 设计基础 / ${item.label}`, item.label, item.english, item.desc);

  if (id === "type") {
    const map = new Map(data.tokens.typography.map(r => [r.name, r.value]));
    const resolve = val => {
      let cur = val || "";
      const seen = new Set();
      while (cur.startsWith("var(")) {
        const ref = /^var\((--[\w-]+)\)$/.exec(cur)?.[1];
        if (!ref || !map.has(ref) || seen.has(ref)) break;
        seen.add(ref);
        cur = map.get(ref);
      }
      return cur;
    };
    const weightLabel = w => ({ "400": "Regular 400", "500": "Medium 500", "600": "SemiBold 600", "700": "Bold 700" }[w] || w);
    const sizeTokens = data.tokens.typography.filter(r => r.name.endsWith("-size"));
    const otherTokens = data.tokens.typography.filter(r => !/^--type-/.test(r.name));
    stage.innerHTML = `
      <section class="gallery-box">
        <h2>字号与字重阶梯（${sizeTokens.length}）</h2>
        <div>
          ${sizeTokens.map(r => {
            const base = r.name.replace(/-size$/, "");
            const size = resolve(r.value);
            const leading = resolve(map.get(`${base}-leading`));
            const weight = resolve(map.get(`${base}-weight`));
            const detail = [size, weight ? `字重 ${weightLabel(weight)}` : "", leading ? `行高 ${leading}` : ""].filter(Boolean).join(" · ");
            return `<div class="gallery-type-row"><span class="gallery-type-row__sample" style="font-size:${esc(size)};${weight ? `font-weight:${esc(weight)};` : ""}${leading ? `line-height:${esc(leading)};` : ""}">鸿蒙 PC 排版示例 Aa 123</span><div class="gallery-type-row__meta"><code>${esc(base)}</code><code>${esc(detail)}</code></div></div>`;
          }).join("")}
        </div>
      </section>
      <section class="gallery-box">
        <h2>基础字体变量（${otherTokens.length}）</h2>
        <div class="gallery-scroll">${renderHtmlComponent("table", { title: "字号 / 行高 / 字重", columns: ["Token", "值"], rows: otherTokens.map(r => [r.name, r.value]) })}</div>
      </section>
    `;
    return;
  }

  if (id === "spacing") {
    const layoutRows = [...data.tokens.radius, ...data.tokens.layout].map(r => [r.name, r.value]);
    stage.innerHTML = `
      <section class="gallery-box">
        <h2>间距阶梯（${data.tokens.spacing.length}）</h2>
        <div>
          ${data.tokens.spacing.map(r => {
            const px = /^\d+(?:\.\d+)?px$/.test(r.value) ? Math.min(parseFloat(r.value) * 3, 360) + "px" : "24px";
            return `<div class="gallery-space-row"><code>${esc(r.name)}</code><code>${esc(r.value)}</code><span class="gallery-bar" style="width:${px}"></span></div>`;
          }).join("")}
        </div>
      </section>
      <section class="gallery-box">
        <h2>圆角与桌面布局（${layoutRows.length}）</h2>
        <div class="gallery-scroll">${renderHtmlComponent("table", { title: "圆角与布局变量", columns: ["Token", "值"], rows: layoutRows })}</div>
      </section>
    `;
    return;
  }

  if (id === "tokens") {
    const miscRows = [...data.tokens.shadow, ...data.tokens.size].map(r => [r.name, r.value]);
    stage.innerHTML = `
      <section class="gallery-box">
        <h2>色彩 Token（${data.tokens.colors.length}）</h2>
        <div class="gallery-swatch-grid">
          ${data.tokens.colors.map(r => `<div class="gallery-swatch-card"><span class="gallery-swatch" style="background:var(${esc(r.name)}, ${esc(r.value)})"></span><div class="gallery-swatch-info"><code title="${esc(r.name)}">${esc(r.name)}</code><small title="${esc(r.value)}">${esc(r.value)}</small></div></div>`).join("")}
        </div>
      </section>
      <section class="gallery-box">
        <h2>阴影与尺寸 Token（${miscRows.length}）</h2>
        <div class="gallery-scroll">${renderHtmlComponent("table", { title: "阴影与尺寸变量", columns: ["Token", "值"], rows: miscRows })}</div>
      </section>
    `;
    return;
  }

  if (id === "icons") {
    stage.innerHTML = `
      <section class="gallery-box">
        <div class="gallery-icon-toolbar">
          <div id="icon-search-host">${renderHtmlComponent("search", { placeholder: `筛选图标别名或 Lucide 名称（共 ${data.icons.length} 个）`, surface: "white" })}</div>
          ${badge("外网：Lucide 内置 SVG", "info")}
          ${badge("内网：IconPlus 双主题 SVG", "success")}
        </div>
        <div id="icon-grid-host" class="gallery-icon-grid"></div>
      </section>
    `;
    const host = stage.querySelector("#icon-grid-host");
    const draw = filter => {
      const q = (filter || "").trim().toLowerCase();
      const list = q ? data.icons.filter(i => i.alias.toLowerCase().includes(q) || i.name.toLowerCase().includes(q)) : data.icons;
      host.innerHTML = list.map(i => `<button type="button" class="gallery-icon-card" data-copy-alias="${esc(i.alias)}" title="点击复制语义别名 ${esc(i.alias)}"><svg viewBox="${esc(i.viewBox)}" aria-hidden="true">${i.content}</svg><code>${esc(i.alias)}</code><small>${esc(i.source)} · ${esc(i.name)}</small></button>`).join("");
      host.querySelectorAll("[data-copy-alias]").forEach(btn => btn.addEventListener("click", () => {
        const alias = btn.dataset.copyAlias;
        navigator.clipboard?.writeText(alias).catch(() => {});
        setStatus(`已复制图标别名：${alias}`);
      }));
    };
    draw("");
    const iconInput = stage.querySelector("#icon-search-host input");
    if (iconInput) iconInput.addEventListener("input", e => draw(e.target.value));
  }
}

function renderComponentView(id, stage) {
  const c = data.contracts[id];
  const meta = data.consumerById?.[id] || {};
  const readiness = readinessInfoFor(c);
  const { english, zh } = componentDisplay(c);
  const sizingClass = c.sizing === "fill" ? "tui-runtime-card--fill" : c.sizing === "overlay" ? "tui-runtime-card--overlay" : "tui-runtime-card--intrinsic";
  setPageHeader(`Text to UI / 组件库 / ${c.categoryLabel || c.category}`, zh, english, meta.summary || c.purpose || meta.keywords || "");

  const applyBtn = renderHtmlComponent("button", {
    label: "应用参数",
    variant: "secondary",
    size: "small",
    mode: "text",
    extraAttrs: "data-apply-parameters"
  });

  stage.innerHTML = `
    <section class="gallery-box tui-runtime-card tui-runtime-card--core ${sizingClass}" data-component-card="${esc(id)}" data-readiness="${esc(readiness.level)}" data-fixture-id="${esc(c.fixtureId || `fixture-${id}`)}">
      <h2>交互预览</h2>
      <div class="tui-runtime-card__preview" data-fixture-id="${esc(c.fixtureId || `fixture-${id}`)}">${renderRuntimeHtmlComponent(id, { specimens: specimensFor(c), fixtureId: c.fixtureId })}</div>
    </section>
    <section class="gallery-box">
      <h2>使用说明</h2>
      ${renderContractInspectorBodyHtml(c, "html", esc, meta)}
      <details class="compact-parameter-preview" data-parameters>
        <summary>参数实时调试</summary>
        <label>参数 JSON<textarea aria-label="${esc(id)} 参数 JSON" spellcheck="false">${esc(JSON.stringify(meta.example?.options || {}, null, 2))}</textarea></label>
        ${applyBtn}
        <p class="compact-parameter-message" role="status"></p>
        <div class="tui-runtime-card__preview" data-production-preview></div>
      </details>
    </section>
  `;

  const rebind = () => {
    activeCleanup?.();
    activeCleanup = bindPreviewInteractions(stage, setStatus, data.metadata.components);
  };
  rebind();

  stage.querySelectorAll("[data-copy-variant-id]").forEach(btn => btn.addEventListener("click", () => {
    const variantId = btn.dataset.copyVariantId;
    navigator.clipboard?.writeText(variantId).catch(() => {});
    setStatus(`已复制按钮 ID：${variantId}`);
  }));

  if (id === "dropdown-menu") {
    const demo = stage.querySelector("[data-dropdown-demo]");
    const host = demo?.querySelector("[data-dropdown-host]");
    if (demo && host) {
      const state = { variant: "default", showIcon: true, hasSubmenu: true, showTitle: true };
      const iconGroup = demo.querySelector("[data-dropdown-icon-group]");
      const submenuGroup = demo.querySelector("[data-dropdown-submenu-group]");
      const titleGroup = demo.querySelector("[data-dropdown-title-group]");
      const syncVariantButtons = (activeLabel) => {
        demo.querySelectorAll("[data-dropdown-variant-group] .tui-segmented-button__item").forEach((btn) => {
          const selected = btn.dataset.value === activeLabel;
          btn.classList.toggle("is-selected", selected);
          btn.setAttribute("aria-pressed", String(selected));
        });
      };
      const renderMenuDemo = () => {
        const isContact = state.variant === "contact";
        if (iconGroup) iconGroup.hidden = isContact;
        if (submenuGroup) submenuGroup.hidden = isContact;
        if (titleGroup) titleGroup.hidden = !isContact;
        if (isContact) {
          host.innerHTML = renderHtmlComponent("dropdown-menu", { panelOnly: true, variant: "contact", showTitle: state.showTitle });
        } else {
          const items = [
            { label: "新建项目", ...(state.showIcon ? { icon: "action/add" } : {}) },
            {
              label: "导入文件",
              ...(state.showIcon ? { icon: "action/download" } : {}),
              ...(state.hasSubmenu ? { hasSubmenu: true, submenu: [{ label: "从本地导入" }, { label: "从云端同步" }] } : {})
            },
            { label: "导出设置", ...(state.showIcon ? { icon: "action/settings" } : {}) }
          ];
          host.innerHTML = renderHtmlComponent("dropdown-menu", { panelOnly: true, items });
        }
        rebind();
      };
      demo.querySelectorAll("[data-dropdown-variant-group] .tui-segmented-button__item").forEach((btn) => {
        btn.addEventListener("click", () => {
          const value = btn.dataset.value;
          state.variant = value === "联系人菜单" ? "contact" : "default";
          syncVariantButtons(value);
          renderMenuDemo();
        });
      });
      demo.querySelector("[data-dropdown-icon-group] input")?.addEventListener("change", (event) => {
        state.showIcon = Boolean(event.target.checked);
        renderMenuDemo();
      });
      demo.querySelector("[data-dropdown-submenu-group] input")?.addEventListener("change", (event) => {
        state.hasSubmenu = Boolean(event.target.checked);
        renderMenuDemo();
      });
      demo.querySelector("[data-dropdown-title-group] input")?.addEventListener("change", (event) => {
        state.showTitle = Boolean(event.target.checked);
        renderMenuDemo();
      });
    }
  }
  if (id === "titlebar") {
    const demo = stage.querySelector("[data-titlebar-demo]");
    const host = demo?.querySelector("[data-titlebar-host]");
    const desc = demo?.querySelector("[data-titlebar-desc]");
    if (demo && host) {
      const sizeMap = { "S · 40px": "small", "M · 56px": "medium", "L · 64px": "large", "XL · 72px": "xlarge" };
      const layoutMap = { "单栏": "standalone", "两栏": "two-column", "三栏": "three-column" };
      const state = { size: "large", layout: "three-column", unfocus: false, leadingSelect: false, trailingMeta: false };
      const leadingSelectGroup = demo.querySelector("[data-titlebar-leading-select-group]");
      const trailingMetaGroup = demo.querySelector("[data-titlebar-trailing-meta-group]");
      const syncSegmented = (selector, activeValue) => {
        demo.querySelectorAll(`${selector} .tui-segmented-button__item`).forEach((btn) => {
          const selected = btn.dataset.value === activeValue;
          btn.classList.toggle("is-selected", selected);
          btn.setAttribute("aria-pressed", String(selected));
        });
      };
      const renderTitlebarDemo = () => {
        if (state.size === "small" && state.layout !== "standalone") {
          state.layout = "standalone";
          syncSegmented("[data-titlebar-layout-group]", "单栏");
        }
        const isSmallStandalone = state.size === "small" && state.layout === "standalone";
        const setSwitchDisabled = (groupEl, isDisabled) => {
          if (!groupEl) return;
          groupEl.hidden = false;
          const sw = groupEl.querySelector(".tui-switch");
          const input = groupEl.querySelector("input");
          if (sw) sw.dataset.state = isDisabled ? "disabled" : (input?.checked ? "selected" : "default");
          if (input) {
            input.disabled = isDisabled;
            if (isDisabled) input.checked = false;
          }
        };
        if (!isSmallStandalone) {
          state.leadingSelect = false;
          state.trailingMeta = false;
        }
        setSwitchDisabled(leadingSelectGroup, !isSmallStandalone);
        setSwitchDisabled(trailingMetaGroup, !isSmallStandalone);
        const barState = state.unfocus ? "unfocus" : "default";
        let segments = [];
        let columns = "one";
        let description = "";
        if (state.layout === "standalone") {
          columns = "one";
          const parts = [];
          if (state.leadingSelect) parts.push("Select(28px · body-m) + 8px | 16px");
          else parts.push("品牌 logo");
          parts.push("label");
          if (state.trailingMeta) parts.push("trailing-meta(body-m 二级文本)");
          parts.push("窗口控制");
          description = `预设：standalone ｜ ${parts.join(" · ")}`;
          segments = [{
            preset: "standalone",
            size: state.size,
            state: barState,
            slots: {
              label: "项目空间",
              ...(state.leadingSelect ? { "leading-select": { value: "全部", items: ["全部", "进行中", "已归档"] } } : {}),
              ...(state.trailingMeta ? { "trailing-meta": "共 12 项 · 已同步" } : {})
            }
          }];
        } else if (state.layout === "two-column") {
          columns = "two";
          description = "预设：brand + two-column-end ｜ 左：品牌 ｜ 右：返回 + 标题 + 窗口控制";
          segments = [
            { preset: "brand", layout: "two-column", size: state.size, state: barState, slots: { label: "项目空间" } },
            { preset: "two-column-end", size: state.size, state: barState, slots: { "main-content-leading": { id: "back", label: "返回", icon: "navigation/back", buttonType: "icon" }, "main-content-title": "项目详情" } }
          ];
        } else {
          columns = "three";
          description = "预设：brand + middle + three-column-end ｜ 左：品牌 ｜ 中：搜索 ｜ 右：动作组 + 窗口控制";
          segments = [
            { preset: "brand", layout: "three-column", size: state.size, state: barState, slots: { label: "项目空间" } },
            { preset: "middle", size: state.size, state: barState, slots: { "secondary-pane-content": { component: "search", props: { placeholder: "搜索项目" } } } },
            { preset: "three-column-end", size: state.size, state: barState, slots: { "main-detail-actions": [
              { id: "reply", label: "回复", icon: "action/reply", buttonType: "icon-text-ghost" },
              { id: "save", label: "保存", icon: "action/save", buttonType: "icon-text-ghost" },
              { id: "more", label: "更多操作", icon: "action/more", buttonType: "icon" }
            ] } }
          ];
        }
        host.className = `tui-runtime-titlebar-layout-shell tui-runtime-titlebar-layout-shell--${columns}`;
        host.innerHTML = segments.map((opts) => renderHtmlComponent("titlebar", opts)).join("");
        if (desc) desc.textContent = description;
        demo.querySelectorAll("[data-titlebar-layout-group] .tui-segmented-button__item").forEach((btn) => {
          btn.disabled = state.size === "small" && btn.dataset.value !== "单栏";
        });
        rebind();
      };
      demo.querySelectorAll("[data-titlebar-size-group] .tui-segmented-button__item").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.size = sizeMap[btn.dataset.value] || "large";
          syncSegmented("[data-titlebar-size-group]", btn.dataset.value);
          renderTitlebarDemo();
        });
      });
      demo.querySelectorAll("[data-titlebar-layout-group] .tui-segmented-button__item").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (btn.disabled) return;
          state.layout = layoutMap[btn.dataset.value] || "standalone";
          syncSegmented("[data-titlebar-layout-group]", btn.dataset.value);
          renderTitlebarDemo();
        });
      });
      demo.querySelector("[data-titlebar-unfocus-group] input")?.addEventListener("change", (event) => {
        state.unfocus = Boolean(event.target.checked);
        renderTitlebarDemo();
      });
      leadingSelectGroup?.querySelector("input")?.addEventListener("change", (event) => {
        state.leadingSelect = Boolean(event.target.checked);
        renderTitlebarDemo();
      });
      trailingMetaGroup?.querySelector("input")?.addEventListener("change", (event) => {
        state.trailingMeta = Boolean(event.target.checked);
        renderTitlebarDemo();
      });
      renderTitlebarDemo();
    }
  }

  const details = stage.querySelector("[data-parameters]");
  const editor = details.querySelector("textarea");
  const output = details.querySelector("[data-production-preview]");
  const message = details.querySelector('[role="status"]');
  let previewCreated = false;
  function applyParameters() {
    try {
      const options = JSON.parse(editor.value);
      if (!options || typeof options !== "object" || Array.isArray(options)) throw new Error("参数必须是 JSON 对象");
      const allowed = new Set([...(c.props || []), "variant", "state"]);
      const extra = Object.keys(options).filter(key => !allowed.has(key));
      if (extra.length) throw new Error(`契约未声明参数：${extra.join(", ")}`);
      if (options.variant && !c.variants?.includes(options.variant)) throw new Error("variant 不在契约范围内");
      if (options.state && !c.states?.includes(options.state)) throw new Error("state 不在契约范围内");
      output.innerHTML = renderHtmlComponent(id, options);
      const prefix = `parameter-${++previewSequence}-`, ids = new Map();
      output.querySelectorAll("[id]").forEach(el => { ids.set(el.id, prefix + el.id); el.id = prefix + el.id; });
      output.querySelectorAll("[for], [aria-controls], [aria-labelledby], [aria-describedby]").forEach(el => {
        for (const name of ["for", "aria-controls", "aria-labelledby", "aria-describedby"]) {
          if (el.hasAttribute(name)) el.setAttribute(name, el.getAttribute(name).split(/\s+/).map(v => ids.get(v) || v).join(" "));
        }
      });
      message.textContent = "已通过正式组件入口渲染。";
      rebind();
      previewCreated = true;
    } catch (error) {
      message.textContent = error.message;
    }
  }
  details.addEventListener("toggle", () => { if (details.open && !previewCreated) applyParameters(); });
  stage.querySelector("[data-apply-parameters]").addEventListener("click", applyParameters);
}

function renderPrimaryNavBlockInstance({ showPrimaryAction = true, showCalendar = false, menuVariant = "single", groupItemType = "sidebar", primaryCount = 4 } = {}) {
  const isGrouped = menuVariant === "grouped";
  return renderPrimaryNavigationSidebar({
    variant: isGrouped ? "two-level" : "single-level",
    brandLabel: isGrouped ? "任务工作台" : "项目空间",
    showPrimaryAction,
    showCalendar,
    primaryAction: isGrouped
      ? { label: "新建任务", iconName: "action/add" }
      : { label: "新建项目", iconName: "action/add" },
    menuVariant: isGrouped ? "grouped" : "single",
    groupItemType,
    ariaLabel: "主导航",
    ...(isGrouped
      ? {}
      : {
          items: [
            { label: "概览", icon: "navigation/grid", count: 1, selected: true },
            { label: "项目", icon: "object/file", count: 12 },
            { label: "成员", icon: "navigation/contacts" }
          ]
        }),
    primaryCount
  });
}

function renderBlockDemoMarkup(blockId) {
  if (blockId === "card") {
    return `
      <div class="gallery-block-primary-nav-demo" data-card-demo>
        <div class="tui-button-gallery__rule"><span>邮件卡片 · mail</span></div>
        <div class="pattern-toolbar gallery-block-primary-nav-toolbar">
          <div class="pattern-toolbar__controls">
            <div class="pattern-toolbar__group" data-card-mode-group>
              <span class="pattern-toolbar__label">选择模式</span>
              ${renderHtmlComponent("segmented-button", { label: "选择模式", options: ["单选", "多选"], value: "单选" })}
            </div>
            <div class="pattern-toolbar__group" data-card-read-group>
              <span class="pattern-toolbar__label">阅读状态</span>
              ${renderHtmlComponent("segmented-button", { label: "阅读状态", options: ["默认", "未读", "已读"], value: "默认" })}
            </div>
          </div>
        </div>
        <div data-card-list-host style="max-width:360px;">
          ${DEFAULT_MAIL_CARD_ITEMS.map((item) => renderCard({ type: "mail", ...item })).join("")}
        </div>
        <div class="tui-button-gallery__rule" style="margin-top:8px;"><span>附件卡片 · attachment</span></div>
        <div style="max-width:360px;">
          ${renderHtmlComponent("attachment", { type: "PDF", name: "2026年陕西代表处工作计划评审材料（完整版）.pdf", meta: "24.8 MB · 已上传" })}
        </div>
        <div class="tui-button-gallery__rule" style="margin-top:8px;"><span>复选卡片 · checkbox-card</span></div>
        <div class="tui-block-checkbox-card-list" data-checkbox-card-list-host style="max-width:280px;">
          ${DEFAULT_CHECKBOX_CARD_ITEMS.map((item) => renderCard({ type: "checkbox", ...item })).join("")}
        </div>
        <div class="tui-button-gallery__rule" style="margin-top:8px;"><span>日程卡片 · schedule-card（4 状态 × 8 色 = 32 个 · 全量展示）</span></div>
        ${[
          { status: "organized", label: "我创建 / 我接受 · organized（8 色）" },
          { status: "shared", label: "我未响应 / 待定 / 默认 · shared（8 色）" },
          { status: "cancelled", label: "已取消 · cancelled（8 色）" },
          { status: "expired", label: "已过期 · expired（8 色）" }
        ].map(({ status, label }) => {
          const sample = DEFAULT_SCHEDULE_CARD_ITEMS.find((item) => item.status === status) || DEFAULT_SCHEDULE_CARD_ITEMS[0];
          const colorNames = ["蓝", "绿", "紫", "青", "粉", "橙", "棕", "玫"];
          return `
            <div style="display:grid;gap:6px;">
              <div style="font-size:12px;color:var(--color-text-muted);">${label}</div>
              <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;max-width:1040px;align-items:stretch;">
                ${Array.from({ length: 8 }, (_, colorIndex) => renderCard({
                  type: "schedule",
                  ...sample,
                  id: `${status}-${colorIndex}`,
                  title: `${sample.title}（${colorIndex}·${colorNames[colorIndex]}）`,
                  colorIndex
                })).join("")}
              </div>
            </div>
          `;
        }).join("")}
        <div class="tui-button-gallery__rule" style="margin-top:8px;"><span>日程卡片 · 月视图 · schedule-card[view="month"]（固定 32px · 40px时间 + 8px + 标题）</span></div>
        <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;max-width:1040px;align-items:center;">
          ${[
            { status: "organized", startTime: "09:00", colorIndex: 0, title: "陕西代表处周计划" },
            { status: "shared", startTime: "10:30", colorIndex: 1, title: "客户拜访与交付确认" },
            { status: "cancelled", startTime: "14:00", colorIndex: 2, title: "供应商对账沟通会" },
            { status: "expired", startTime: "16:00", colorIndex: 3, title: "版本发布复盘会议" }
          ].map((item, idx) => renderCard({
            type: "schedule",
            id: `month-${idx}`,
            view: "month",
            ...item
          })).join("")}
        </div>
        <div class="tui-button-gallery__rule" style="margin-top:8px;"><span>列表卡片 · list-card（白色卡片 · 内边距 4px · 圆角 12px · 项间 0.5px 分割线 · 末项无分割线）</span></div>
        <div style="display:grid;gap:16px;padding:16px;border-radius:12px;background:var(--color-surface-muted);max-width:552px;">
          <div class="tui-list-card-group" role="list">
            ${renderHtmlComponent("item", { title: "当前邮箱账号", description: "用于收发邮件与同步日历日程", leading: "", trailingSlot: '<span data-typography-role="body-m" style="color:var(--color-text-muted);white-space:nowrap;">zhaobohai@huawei.com</span>' })}
            ${renderHtmlComponent("item", { title: "切换邮件自动标为已读", description: "在阅读窗格打开未读邮件后立即更新状态", leading: "", trailingSlot: '<label class="tui-choice tui-switch"><input type="checkbox" role="switch" checked aria-label="切换邮件自动标为已读" /><span class="tui-switch__track" aria-hidden="true"></span></label>' })}
            ${renderHtmlComponent("item", { title: "电子邮件账号", description: "", leading: "", trailingSlot: renderHtmlComponent("select", { size: "standard", surface: "gray", label: "", showLabel: false, value: "zhaobohai@huawei.com", items: ["zhaobohai@huawei.com", "zhaobohai@coremail.cn"] }) })}
            ${renderHtmlComponent("item", { title: "显示名称", description: "收件人看到的默认发件人名称", leading: "", trailingSlot: '<span data-typography-role="body-m" style="color:var(--color-text-muted);white-space:nowrap;">赵博海</span>' })}
          </div>
          <div style="display:grid;gap:8px;">
            <span data-typography-role="body-m" style="color:var(--color-text-muted);">带标题的列表卡片（标题 body-m · 间距 8px）</span>
            <div class="tui-list-card-group" role="list">
              ${renderHtmlComponent("item", { title: "账号", description: "", leading: "", trailingSlot: '<span data-typography-role="body-m" style="color:var(--color-text-muted);white-space:nowrap;">00824519</span>' })}
              ${renderHtmlComponent("item", { title: "邮箱", description: "", leading: "", trailingSlot: '<span data-typography-role="body-m" style="color:var(--color-text-muted);white-space:nowrap;">zhaobohai@huawei.com</span>' })}
              ${renderHtmlComponent("item", { title: "状态", description: "", leading: "", trailingSlot: '<span data-typography-role="body-m" style="color:var(--color-text-muted);white-space:nowrap;">已连接</span>' })}
            </div>
          </div>
        </div>
      </div>
    `;
  }
  if (blockId === "primary-navigation-sidebar") {
    return `
      <div class="gallery-block-primary-nav-demo" data-primary-nav-demo>
        <div class="gallery-block-primary-nav-controls" role="toolbar" aria-label="左侧导航变体控制">
          <div class="gallery-block-primary-nav-control" data-primary-nav-control="action">
            ${renderHtmlComponent("switch", { label: "新建按钮", checked: true })}
          </div>
          <div class="gallery-block-primary-nav-control" data-primary-nav-control="calendar">
            ${renderHtmlComponent("switch", { label: "日历区", checked: false })}
          </div>
          <div class="gallery-block-primary-nav-control" data-primary-nav-control="menu">
            <span class="gallery-block-primary-nav-control__label">侧栏菜单</span>
            ${renderHtmlComponent("segmented-button", { label: "侧栏菜单", options: ["单组菜单", "可折叠分组"], value: "单组菜单" })}
          </div>
          <div class="gallery-block-primary-nav-control" data-primary-nav-control="count">
            <span class="gallery-block-primary-nav-control__label">一级导航数量</span>
            ${renderHtmlComponent("segmented-button", { label: "一级导航数量", options: ["1", "2", "3", "4"], value: "4" })}
          </div>
        </div>
        <div class="gallery-block-primary-nav-frame">
          ${renderPrimaryNavBlockInstance({ showPrimaryAction: true, showCalendar: false, menuVariant: "single", primaryCount: 4 })}
        </div>
      </div>
    `;
  }
  if (blockId === "icon-button-group") {
    return `
      <div class="gallery-block-primary-nav-demo" data-icon-button-group-demo>
        <div class="pattern-toolbar gallery-block-primary-nav-toolbar">
          <div class="pattern-toolbar__controls">
            <div class="pattern-toolbar__group" data-icon-group-count-group>
              <span class="pattern-toolbar__label">数量</span>
              ${renderHtmlComponent("segmented-button", { label: "图标按钮数量", options: ["2 个", "3 个", "4 个"], value: "3 个" })}
            </div>
            <div class="pattern-toolbar__group" data-icon-group-size-group>
              <span class="pattern-toolbar__label">尺寸</span>
              ${renderHtmlComponent("segmented-button", { label: "图标按钮尺寸", options: ["40×40", "28×28"], value: "40×40" })}
            </div>
          </div>
        </div>
        <div data-icon-button-group-host>${renderIconButtonGroup({ count: 3, size: "standard" })}</div>
      </div>
    `;
  }
  if (blockId === "grouped-mail-list") {
    return `
      <div data-grouped-mail-demo style="max-width:360px;">
        ${renderGroupedMailList({ selectedId: "design-review" })}
      </div>
    `;
  }
  if (blockId === "collapsible-navigation-group") {
    return `
      <div class="gallery-block-primary-nav-demo" data-collapsible-group-demo>
        <div class="pattern-toolbar gallery-block-primary-nav-toolbar">
          <div class="pattern-toolbar__controls">
            <div class="pattern-toolbar__group" data-group-item-type-group>
              <span class="pattern-toolbar__label">内容样式</span>
              ${renderHtmlComponent("segmented-button", { label: "内容样式", options: ["导航项", "Checkbox 卡片"], value: "导航项" })}
            </div>
            <div class="pattern-toolbar__group" data-group-count-group>
              <span class="pattern-toolbar__label">分组数量</span>
              ${renderHtmlComponent("segmented-button", { label: "分组数量", options: ["1 组", "2 组", "3 组", "4 组", "多组 (6)"], value: "2 组" })}
            </div>
          </div>
        </div>
        <div data-collapsible-group-host style="max-width:280px;">
          ${renderCollapsibleNavigationGroup({ count: 2, itemType: "sidebar", ariaLabel: "可折叠导航分组示例" })}
        </div>
      </div>
    `;
  }
  return `
    <div class="gallery-block-primary-nav-demo" style="width:100%;gap:20px;">
      <div class="tui-button-gallery__rule"><span>场景一：详情操作溢出组 · titlebar-action-overflow</span></div>
      <div class="tui-window-frame" data-window-frame>
        ${renderHtmlComponent("titlebar", {
          paneTitle: "详情操作溢出示例",
          size: "large",
          layout: "three-column",
          segmentRole: "final-pane",
          showWindowControls: true,
          slots: {
            "main-detail-actions": [
              { id: "reply", label: "回复", icon: "action/reply", buttonType: "icon-text-ghost" },
              { id: "forward", label: "转发", icon: "action/forward", buttonType: "icon-text-ghost" },
              { id: "archive", label: "归档", icon: "action/archive", buttonType: "icon-text-ghost" },
              { id: "delete", label: "删除", icon: "action/delete", buttonType: "icon-text-ghost" }
            ]
          }
        })}
      </div>
      <div class="tui-button-gallery__rule"><span>场景二：左侧标题（--type-title-s 一级文本色）+ 右侧窗口三键（点击放大全屏无圆角）</span></div>
      <div class="tui-window-frame" data-window-frame>
        ${renderHtmlComponent("titlebar", {
          paneTitle: "测试标题",
          size: "large",
          layout: "two-column",
          segmentRole: "final-pane",
          showLogo: false,
          showWindowControls: true
        })}
        <div class="tui-window-frame__body" data-typography-role="body-m">点击右上角放大（最大化）按钮可全屏无圆角显示，再次点击还原。</div>
      </div>
    </div>
  `;
}

function renderBlockView(id, stage) {
  const block = data.blocks.find(b => b.id === id) || data.blocks[0];
  setPageHeader(`Text to UI / 组合资产 / Block`, block.title, block.id, block.when || "");
  const patterns = block.patterns || (block.pattern ? [block.pattern] : []);

  stage.innerHTML = `
    <section class="gallery-box">
      <div class="gallery-box__head">
        <h2>组合示例预览</h2>
        <div class="gallery-row">
          ${badge(`窗格: ${block.region || "-"}`, "info")}
          ${patterns.map(p => badge(p, "neutral")).join("")}
        </div>
      </div>
      <div class="gallery-stage-canvas">${renderBlockDemoMarkup(block.id)}</div>
      <p class="gallery-note">按需读取：<code>node scripts/discover-page.mjs --task "&lt;任务&gt;" --block ${esc(block.id)}</code></p>
    </section>
    <section class="gallery-box">
      <h2>适用场景</h2>
      <div class="gallery-scenario-grid">
        ${(block.scenarios || []).map(s => `<article class="gallery-scenario-card"><strong>${esc(s.name)}</strong><p>${esc(s.description)}</p></article>`).join("")}
      </div>
    </section>
    <section class="gallery-box">
      <h2>使用规则与验收要点</h2>
      <ul class="gallery-rule-list">${(block.rules || []).map(r => `<li>${esc(r)}</li>`).join("")}</ul>
      ${block.checks?.length ? `<h2>验收检查</h2><ul class="gallery-rule-list">${block.checks.map(c => `<li>${esc(c)}</li>`).join("")}</ul>` : ""}
    </section>
  `;
  activeCleanup?.();
  activeCleanup = bindPreviewInteractions(stage, setStatus, data.metadata.components);

  if (block.id === "icon-button-group") {
    const demo = stage.querySelector("[data-icon-button-group-demo]");
    const host = demo?.querySelector("[data-icon-button-group-host]");
    if (demo && host) {
      const state = { count: 3, size: "standard" };
      const countMap = { "2 个": 2, "3 个": 3, "4 个": 4 };
      const update = () => {
        host.innerHTML = renderIconButtonGroup({ count: state.count, size: state.size });
        rebind();
      };
      demo.querySelectorAll("[data-icon-group-count-group] .tui-segmented-button__item").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.count = countMap[btn.dataset.value] ?? 3;
          demo.querySelectorAll("[data-icon-group-count-group] .tui-segmented-button__item").forEach((item) => {
            const selected = item === btn;
            item.classList.toggle("is-selected", selected);
            item.setAttribute("aria-pressed", String(selected));
          });
          update();
        });
      });
      demo.querySelectorAll("[data-icon-group-size-group] .tui-segmented-button__item").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.size = btn.dataset.value === "28×28" ? "small" : "standard";
          demo.querySelectorAll("[data-icon-group-size-group] .tui-segmented-button__item").forEach((item) => {
            const selected = item === btn;
            item.classList.toggle("is-selected", selected);
            item.setAttribute("aria-pressed", String(selected));
          });
          update();
        });
      });
    }
  }
  if (block.id === "grouped-mail-list") {
    const host = stage.querySelector("[data-grouped-mail-demo]");
    if (host) {
      host.addEventListener("click", (event) => {
        const cardEl = event.target.closest?.("[data-block='card'][data-message-id]");
        if (!cardEl) return;
        host.querySelectorAll("[data-block='card'][data-message-id]").forEach((el) => {
          const isSelected = el === cardEl;
          el.classList.toggle("is-selected", isSelected);
          el.setAttribute("aria-selected", String(isSelected));
          if (isSelected) el.dataset.state = "selected";
          else delete el.dataset.state;
        });
      });
    }
  }
  if (block.id === "collapsible-navigation-group") {
    const demo = stage.querySelector("[data-collapsible-group-demo]");
    const host = demo?.querySelector("[data-collapsible-group-host]");
    if (demo && host) {
      const state = { count: 2, itemType: "sidebar" };
      const countMap = { "1 组": 1, "2 组": 2, "3 组": 3, "4 组": 4, "多组 (6)": 6 };
      const renderGroups = () => {
        host.innerHTML = renderCollapsibleNavigationGroup({ count: state.count, itemType: state.itemType, ariaLabel: "可折叠导航分组示例" });
        rebind();
      };
      demo.querySelectorAll("[data-group-item-type-group] .tui-segmented-button__item").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.itemType = btn.dataset.value === "Checkbox 卡片" ? "checkbox" : "sidebar";
          demo.querySelectorAll("[data-group-item-type-group] .tui-segmented-button__item").forEach((item) => {
            const selected = item === btn;
            item.classList.toggle("is-selected", selected);
            item.setAttribute("aria-pressed", String(selected));
          });
          renderGroups();
        });
      });
      demo.querySelectorAll("[data-group-count-group] .tui-segmented-button__item").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.count = countMap[btn.dataset.value] || 2;
          demo.querySelectorAll("[data-group-count-group] .tui-segmented-button__item").forEach((item) => {
            const selected = item === btn;
            item.classList.toggle("is-selected", selected);
            item.setAttribute("aria-pressed", String(selected));
          });
          renderGroups();
        });
      });
    }
  }
  if (block.id === "card") {
    const demo = stage.querySelector("[data-card-demo]");
    const listHost = demo?.querySelector("[data-card-list-host]");
    if (demo && listHost) {
      const state = { multiSelect: false, readMode: "default", selectedId: "design-review", checkedIds: new Set(["meeting-notice"]) };
      const readMap = { "默认": "default", "未读": "unread", "已读": "read" };
      const renderList = () => {
        listHost.innerHTML = DEFAULT_MAIL_CARD_ITEMS.map((item) => renderCard({
          type: "mail",
          ...item,
          unread: state.readMode === "unread" ? true : state.readMode === "read" ? false : item.unread,
          multiSelect: state.multiSelect,
          selected: !state.multiSelect && item.id === state.selectedId,
          checked: state.multiSelect && state.checkedIds.has(item.id)
        })).join("");
        rebind();
      };
      demo.querySelectorAll("[data-card-mode-group] .tui-segmented-button__item").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.multiSelect = btn.dataset.value === "多选";
          demo.querySelectorAll("[data-card-mode-group] .tui-segmented-button__item").forEach((item) => {
            const selected = item === btn;
            item.classList.toggle("is-selected", selected);
            item.setAttribute("aria-pressed", String(selected));
          });
          renderList();
        });
      });
      demo.querySelectorAll("[data-card-read-group] .tui-segmented-button__item").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.readMode = readMap[btn.dataset.value] || "default";
          demo.querySelectorAll("[data-card-read-group] .tui-segmented-button__item").forEach((item) => {
            const selected = item === btn;
            item.classList.toggle("is-selected", selected);
            item.setAttribute("aria-pressed", String(selected));
          });
          renderList();
        });
      });
      listHost.addEventListener("click", (event) => {
        const cardEl = event.target.closest?.("[data-block='card'][data-message-id]");
        if (!cardEl) return;
        const messageId = cardEl.dataset.messageId;
        if (state.multiSelect) {
          if (state.checkedIds.has(messageId)) state.checkedIds.delete(messageId);
          else state.checkedIds.add(messageId);
        } else {
          state.selectedId = messageId;
        }
        renderList();
      });
    }
  }
  if (block.id === "primary-navigation-sidebar") {
    const demo = stage.querySelector("[data-primary-nav-demo]");
    const frame = demo?.querySelector(".gallery-block-primary-nav-frame");
    const controls = demo?.querySelector(".gallery-block-primary-nav-controls");
    if (frame && controls) {
      const state = {
        showPrimaryAction: true,
        showCalendar: false,
        menuVariant: "single",
        groupItemType: "sidebar",
        primaryCount: 4
      };
      const updatePreview = () => {
        frame.innerHTML = renderPrimaryNavBlockInstance(state);
        activeCleanup?.();
        activeCleanup = bindPreviewInteractions(stage, setStatus, data.metadata.components);
      };
      controls.addEventListener("change", (event) => {
        const input = event.target.closest?.('input[type="checkbox"][role="switch"]');
        if (!input || !controls.contains(input)) return;
        const controlType = input.closest("[data-primary-nav-control]")?.dataset.primaryNavControl;
        if (controlType === "calendar") {
          state.showCalendar = Boolean(input.checked);
          if (state.showCalendar) {
            state.menuVariant = "grouped";
            state.groupItemType = "checkbox";
          } else {
            state.groupItemType = "sidebar";
          }
        } else {
          state.showPrimaryAction = Boolean(input.checked);
        }
        updatePreview();
      });
      controls.addEventListener("click", (event) => {
        const option = event.target.closest?.(".tui-segmented-button__item");
        if (!option || !controls.contains(option)) return;
        const group = option.closest("[data-primary-nav-control]");
        const controlType = group?.dataset.primaryNavControl;
        if (controlType === "menu") {
          state.menuVariant = option.dataset.value === "可折叠分组" ? "grouped" : "single";
          updatePreview();
        } else if (controlType === "count") {
          const parsed = Number(option.dataset.value);
          if (parsed >= 1 && parsed <= 4) {
            state.primaryCount = parsed;
            updatePreview();
          }
        }
      });
    }
  }
}

async function renderPatternView(id, stage) {
  const rebind = () => {
    activeCleanup?.();
    activeCleanup = bindPreviewInteractions(stage, setStatus, data.metadata.components);
  };
  if (id === "secondary-page") {
    setPageHeader("Text to UI / 组合资产 / Pattern", "二级页面", "Secondary Page Runtime", "延续一级布局使用返回按钮 + Titlebar_L；弹出新页面使用 Titlebar_S + 上下布局。");
    stage.innerHTML = `
      <section class="gallery-box">
        <div class="pattern-baseline-grid" data-pattern-baseline></div>
      </section>
      <section class="gallery-box">
        <h2>适用布局</h2>
        <div class="gallery-scenario-grid">
          <article class="gallery-scenario-card"><strong>延续一级布局（continuation）</strong><p>保留左栏全局导航，右侧使用返回按钮 + Titlebar_L，适合从列表进入详情或设置子页。</p></article>
          <article class="gallery-scenario-card"><strong>弹出新页面（new-page）</strong><p>独立上下结构，顶部使用 Titlebar_S，适合独立新建、编辑或二级任务。</p></article>
        </div>
      </section>
    `;
    await mountPatternBaseline(stage.querySelector("[data-pattern-baseline]"), data.patternRegistry, "secondary", rebind);
    return;
  }

  const patterns = data.patternRegistry.patterns;
  const selected = patterns.find(p => p.id === id) || patterns[0];
  setPageHeader("Text to UI / 组合资产 / Pattern", "一级页面", "Pattern Runtime Renderer", "负责窗格顺序、栏宽、Titlebar 分段与滚动归属，组件只填入声明槽位。");

  const overviewRows = patterns.map(p => {
    const { zh } = patternDisplay(p);
    return [p.id, zh, (p.paneOrder || []).join(" → "), `${p.minimumWindow?.width || 1100} × ${p.minimumWindow?.height || 720}`];
  });
  const regionRows = (selected.regions || []).map(r => [r.id, r.width?.token || r.width?.mode || "-", r.scrollOwner || r.id]);
  const slotRows = (selected.slots || []).map(s => [s.id, s.owner, s.cardinality || "-"]);

  stage.innerHTML = `
    <section class="gallery-box">
      <div class="pattern-baseline-grid" data-pattern-baseline></div>
    </section>
    <section class="gallery-box">
      <h2>Pattern 契约概览（${patterns.length}）</h2>
      <div class="gallery-scroll">${renderHtmlComponent("table", { title: "Pattern A–D", columns: ["Pattern ID", "中文名", "窗格顺序", "最小窗口"], rows: overviewRows })}</div>
    </section>
    <section class="gallery-box">
      <h2>${esc(patternDisplay(selected).zh)} · 窗格与槽位</h2>
      <div class="gallery-scroll">${renderHtmlComponent("table", { title: "窗格布局规则", columns: ["窗格 ID", "宽度策略", "滚动归属"], rows: regionRows })}</div>
      <div class="gallery-scroll">${renderHtmlComponent("table", { title: `声明槽位（${slotRows.length}）`, columns: ["槽位 ID", "所属窗格", "基数"], rows: slotRows })}</div>
    </section>
  `;
  await mountPatternBaseline(stage.querySelector("[data-pattern-baseline]"), data.patternRegistry, "primary", rebind);
}

async function renderCurrentRoute() {
  activeCleanup?.();
  activeCleanup = null;
  const route = parseRoute();
  renderSidebar(route);
  const stage = document.querySelector("#gallery-stage");
  if (!stage) return;
  try {
    if (route.section === "foundations") renderFoundationView(route.id, stage);
    else if (route.section === "controls") renderComponentView(route.id, stage);
    else if (route.section === "blocks") renderBlockView(route.id, stage);
    else if (route.section === "patterns") await renderPatternView(route.id, stage);
    setStatus("");
  } catch (error) {
    stage.innerHTML = `<section class="gallery-box"><p class="tui-runtime-framework-missing">加载失败：${esc(error.message)}</p></section>`;
    setStatus(error.message);
  }
}

function bindSidebarResizer() {
  const layout = document.querySelector("#gallery-layout");
  const resizer = document.querySelector("#gallery-sidebar-resizer");
  if (!layout || !resizer) return;
  let dragging = false;
  let startX = 0;
  let startW = 320;
  const applyWidth = w => {
    const clamped = Math.max(240, Math.min(480, Math.round(w)));
    layout.style.gridTemplateColumns = `${clamped}px minmax(0, 1fr)`;
    startW = clamped;
  };
  resizer.addEventListener("pointerdown", e => {
    dragging = true;
    startX = e.clientX;
    startW = document.querySelector("#gallery-sidebar")?.getBoundingClientRect().width || 320;
    resizer.classList.add("is-dragging");
    resizer.setPointerCapture?.(e.pointerId);
  });
  resizer.addEventListener("pointermove", e => {
    if (!dragging) return;
    applyWidth(startW + (e.clientX - startX));
    startX = e.clientX;
  });
  const stop = () => { dragging = false; resizer.classList.remove("is-dragging"); };
  resizer.addEventListener("pointerup", stop);
  resizer.addEventListener("pointercancel", stop);
}

async function boot() {
  const colorReferences = bindColorReferences(document.body);
  window.addEventListener("pagehide", () => colorReferences.dispose(), { once: true });
  try {
    if (!data) {
      const res = await fetch("/api/gallery-data");
      if (!res.ok) throw new Error(`${res.status}: /api/gallery-data`);
      data = await res.json();
    }
    setCatalogPolicy(data.metadata.readinessPolicy);

    const topMeta = document.querySelector("#gallery-top-meta");
    if (topMeta) topMeta.innerHTML = badge("HarmonyOS PC · 1728 × 1152", "neutral");

    const searchHost = document.querySelector("#gallery-search-host");
    if (searchHost) {
      searchHost.innerHTML = renderHtmlComponent("search", { placeholder: "搜索组件、图标、Block、Pattern", surface: "white" });
      const searchInput = searchHost.querySelector("input");
      if (searchInput) {
        searchInput.addEventListener("input", () => {
          searchQuery = searchInput.value;
          renderSidebar(parseRoute());
        });
        searchInput.addEventListener("keydown", e => {
          if (e.key === "Escape") {
            searchQuery = "";
            searchInput.value = "";
            renderSidebar(parseRoute());
          } else if (e.key === "Enter") {
            const first = document.querySelector("#gallery-nav a");
            if (first) location.hash = first.getAttribute("href");
          }
        });
      }
    }

    bindSidebarResizer();
    window.addEventListener("hashchange", () => renderCurrentRoute().catch(err => setStatus(err.message)));
    window.addEventListener("pagehide", () => activeCleanup?.(), { once: true });
    await renderCurrentRoute();
  } catch (error) {
    setStatus(error.message);
  }
}
boot();
