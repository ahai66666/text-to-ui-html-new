(()=>{'use strict';const __modules={0:(__exports,__require)=>{
const __imp0 = __require(1); const bindColorReferences = __imp0["bindColorReferences"];
const __imp1 = __require(4); const DEFAULT_CHECKBOX_CARD_ITEMS = __imp1["DEFAULT_CHECKBOX_CARD_ITEMS"]; const DEFAULT_MAIL_CARD_ITEMS = __imp1["DEFAULT_MAIL_CARD_ITEMS"]; const DEFAULT_SCHEDULE_CARD_ITEMS = __imp1["DEFAULT_SCHEDULE_CARD_ITEMS"]; const renderCard = __imp1["renderCard"]; const renderCollapsibleNavigationGroup = __imp1["renderCollapsibleNavigationGroup"]; const renderGroupedMailList = __imp1["renderGroupedMailList"]; const renderHtmlComponent = __imp1["renderHtmlComponent"]; const renderIconButtonGroup = __imp1["renderIconButtonGroup"]; const renderPrimaryNavigationSidebar = __imp1["renderPrimaryNavigationSidebar"]; const renderRuntimeHtmlComponent = __imp1["renderRuntimeHtmlComponent"];
const __imp2 = __require(92); const bindPreviewInteractions = __imp2["bindPreviewInteractions"];
const __imp3 = __require(93); const renderContractInspectorBodyHtml = __imp3["renderContractInspectorBodyHtml"];
const __imp4 = __require(94); const readinessInfoFor = __imp4["readinessInfoFor"]; const setCatalogPolicy = __imp4["setCatalogPolicy"];
const __imp5 = __require(95); const mountPatternBaseline = __imp5["mountPatternBaseline"];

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

},
1:(__exports,__require)=>{
__exports["bindColorReferences"] = bindColorReferences;
const __imp0 = __require(2); const variableReferences = __imp0["variableReferences"]; const colorReferenceClass = __imp0["colorReferenceClass"]; const projectColorSelectors = __imp0["projectColorSelectors"];
const __imp1 = __require(3); const canonicalColorVariables = __imp1["canonicalColorVariables"];
const __re2 = __require(2); __exports["variableReferences"] = __re2["variableReferences"]; __exports["colorReferenceClass"] = __re2["colorReferenceClass"]; __exports["projectColorSelectors"] = __re2["projectColorSelectors"];
const controllers = new WeakMap();
const prefix = 'tui-colorref';
const colorProperties = new Set(['color','background','background-color','background-image','border','border-color','border-top','border-right','border-bottom','border-left','border-top-color','border-right-color','border-bottom-color','border-left-color','border-block','border-inline','border-block-color','border-inline-color','border-block-start','border-block-end','border-inline-start','border-inline-end','border-block-start-color','border-block-end-color','border-inline-start-color','border-inline-end-color','outline','outline-color','box-shadow','text-shadow','text-decoration','text-decoration-color','text-emphasis','text-emphasis-color','column-rule','column-rule-color','caret-color','accent-color','fill','stroke','stop-color','flood-color','lighting-color','scrollbar-color','-webkit-text-fill-color','-webkit-text-stroke','-webkit-text-stroke-color']);
const canonical = new Set(canonicalColorVariables);
/** Potential direct color references, not a computed/cascaded-style provenance engine. */
function bindColorReferences(root, { colorVariables = [] } = {}) {
  if (!root?.querySelectorAll) throw Error('Color reference root must be a DOM root');
  controllers.get(root)?.dispose();
  const doc = root.ownerDocument ?? root, view = doc.defaultView;
  const extra = new Set(colorVariables); for (const name of extra) colorReferenceClass(name);
  let disposed = false, scheduled = false, scanning = false, frame = null, evidence = null;
  let owned = new Map(), nodeKeys = new WeakMap(), sequence = 0;
  const classSnapshot = node => [...node.classList].filter(c => !c.startsWith(prefix)).sort().join(' ');
  const elements = () => [...(root.nodeType === 1 ? [root] : []), ...root.querySelectorAll('*')];
  const key = node => { if (!nodeKeys.has(node)) nodeKeys.set(node, ++sequence); return nodeKeys.get(node); };
  function refresh() {
    if (disposed || scanning) return evidence;
    scanning = true;
    try {
      const diagnostics = [], rules = [], definitions = new Map(), visited = new Set(), nodes = elements();
      const diagnostic = (code, source, detail) => diagnostics.push({code, source, detail});
      const declarations = (style, context, selectors, pseudoElements = []) => {
        const refs = [];
        for (const property of new Set([...style, ...colorProperties])) {
          const value = style.getPropertyValue(property);
          if (property.startsWith('--')) {
            if (!definitions.has(property)) definitions.set(property, []);
            definitions.get(property).push(value); continue;
          }
          if (!colorProperties.has(property)) continue;
          try { for (const ref of variableReferences(value)) refs.push({...ref, property, value}); }
          catch (e) { diagnostic('unparsed-value', context.source, e.message); }
        }
        if (refs.length) rules.push({...context, selectors, pseudoElements, refs});
      };
      const walk = (list, context) => {
        for (const rule of list) {
          if (rule.type === 3) { sheet(rule.styleSheet, {...context, conditions:[...context.conditions, {kind:'stylesheet-inclusion', text:rule.media?.mediaText ?? '', href:rule.href}]}); continue; }
          if (rule.type === 1) {
            try {
              const projected = projectColorSelectors(rule.selectorText);
              declarations(rule.style, {...context, selector:rule.selectorText}, projected.selectors, projected.pseudoElements);
              if (rule.cssRules?.length) diagnostic('unsupported-css-nesting', context.source, rule.selectorText);
            } catch (e) {
              // An unrelated unsupported selector must not hide readable color rules.
              if ([...new Set([...rule.style, ...colorProperties])].some(p => !p.startsWith('--') && colorProperties.has(p) && rule.style.getPropertyValue(p).includes('var('))) diagnostic('unsupported-selector', context.source, e.message + ': ' + rule.selectorText);
            }
          } else if (rule.cssRules) {
            if (rule.type === 7 || rule.type === 8) {
              if (rule.cssText.includes('var(')) diagnostic('unsupported-animation', context.source, 'Keyframe references require animation provenance');
              continue;
            }
            walk(rule.cssRules, {...context, conditions:[...context.conditions, {kind:rule.constructor?.name ?? 'conditional', text:rule.conditionText ?? rule.name ?? ''}]});
          }
        }
      };
      const sheet = (stylesheet, context) => {
        if (!stylesheet) { diagnostic('unreadable-stylesheet', context.source, 'Stylesheet has not loaded'); return; }
        if (visited.has(stylesheet)) return;
        visited.add(stylesheet);
        const next = {...context, source:stylesheet.href ?? context.source, conditions:[...context.conditions, ...(stylesheet.media?.mediaText ? [{kind:'media',text:stylesheet.media.mediaText}] : []), ...(stylesheet.disabled ? [{kind:'disabled-stylesheet',text:'potential only'}] : [])]};
        try { walk(stylesheet.cssRules, next); }
        catch (e) { diagnostic('unreadable-stylesheet', next.source, e.name + ': ' + e.message); }
      };
      for (const stylesheet of doc.styleSheets) sheet(stylesheet, {source:stylesheet.href ?? 'inline-stylesheet', conditions:[]});
      if (doc.adoptedStyleSheets?.length) diagnostic('unsupported-adopted-stylesheets', 'document', 'Constructed sheets are not scanned in v1');
      for (const link of doc.querySelectorAll('link[rel~="stylesheet"]')) if (!link.sheet) diagnostic('unreadable-stylesheet', link.href, 'Stylesheet has not loaded');
      for (const node of nodes) {
        if (node.style?.length) declarations(node.style, {source:'inline-style', conditions:[], selector:null, node}, null);
        if (node.shadowRoot) diagnostic('unsupported-shadow-root', 'node:' + key(node), 'Shadow DOM is outside this scan');
        if (node.tagName === 'IFRAME') diagnostic('unsupported-iframe', 'node:' + key(node), 'Frame document is outside this scan');
      }
      const isColor = (name, node, seen = new Set()) => {
        if (canonical.has(name) || extra.has(name)) return true;
        if (seen.has(name)) return false;
        const next = new Set([...seen, name]);
        const values = [...(definitions.get(name) ?? []), view.getComputedStyle(node).getPropertyValue(name)].filter(Boolean);
        return values.some(value => {
          const v = value.trim();
          if (view.CSS.supports('color', v) && !v.includes('var(') && !['inherit','initial','unset','revert','revert-layer'].includes(v.toLowerCase())) return true;
          try {
            const refs = variableReferences(v);
            return /^var\(/i.test(v) && refs.length > 0 && refs.every(r => isColor(r.name,node,next));
          } catch { return false; }
        });
      };
      const desired = new Map(), uses = [], ambiguous = new Set();
      for (const rule of rules) {
        let matches;
        try {
          matches = rule.node ? [rule.node] : [...new Set(rule.selectors.flatMap(s => [...(root.nodeType === 1 && root.matches(s) ? [root] : []), ...root.querySelectorAll(s)]))];
        } catch (e) { diagnostic('unsupported-selector', rule.source, e.message); continue; }
        for (const node of matches) for (const ref of rule.refs) {
          // rgb()/hsl() channel/alpha variables and similar numeric arguments are not color tokens.
          const numericFunction = ref.functions.some(f => ['rgb','rgba','hsl','hsla','hwb','lab','lch','oklab','oklch','color'].includes(f));
          if (numericFunction && !canonical.has(ref.name) && !extra.has(ref.name)) continue;
          if (!isColor(ref.name, node)) {
            const value = view.getComputedStyle(node).getPropertyValue(ref.name).trim();
            const knownNonColor = value && (/^[+-]?[\d.]+(?:[a-z%]+)?$/i.test(value) || ['none','auto','solid','dashed','normal'].includes(value));
            const id = rule.source + ref.name + ref.property;
            if (!knownNonColor && !ambiguous.has(id)) { ambiguous.add(id); diagnostic('unknown-color-variable', rule.source, ref.name + ' in ' + ref.property); }
            continue;
          }
          const className = colorReferenceClass(ref.name);
          if (!desired.has(node)) desired.set(node,new Set());
          desired.get(node).add(className);
          uses.push({nodeKey:key(node), tagName:node.localName, elementId:node.id || null, variable:ref.name, className, property:ref.property, value:ref.value, fallback:ref.fallback, source:rule.source, selector:rule.selector, projectedSelectors:rule.selectors, conditions:rule.conditions, pseudoElements:rule.pseudoElements});
        }
      }
      for (const [node, classes] of owned) for (const c of classes) if (!desired.get(node)?.has(c)) node.classList.remove(c);
      const nextOwned = new Map();
      for (const [node, classes] of desired) {
        const managed = new Set();
        for (const c of classes) {
          if (owned.get(node)?.has(c) || !node.classList.contains(c)) { node.classList.add(c); managed.add(c); }
          else diagnostic('preexisting-marker-class', 'node:' + key(node), c + ' already exists; retained without taking ownership');
        }
        if (managed.size) nextOwned.set(node, managed);
      }
      owned = nextOwned;
      const variableMap = [...new Set(uses.map(u => u.variable))].sort().map(variable => ({variable, className:colorReferenceClass(variable)}));
      evidence = {schemaVersion:1, scope:'potential-direct-color-variable-references', status:diagnostics.length ? 'partial' : 'complete', variableMap, nodeCount:desired.size, references:uses, diagnostics};
      return evidence;
    } finally { scanning = false; }
  }
  const schedule = () => {
    if (disposed || scheduled) return;
    scheduled = true;
    frame = view.requestAnimationFrame(() => { frame = null; scheduled = false; refresh(); });
  };
  const observer = new view.MutationObserver(records => {
    if (records.every(r => r.type === 'attributes' && r.attributeName === 'class' && (r.oldValue ?? '').split(/\s+/).filter(c => c && !c.startsWith(prefix)).sort().join(' ') === classSnapshot(r.target))) return;
    schedule();
  });
  const controller = {
    refresh,
    getEvidence:() => evidence,
    dispose() {
      if (disposed) return;
      disposed = true; observer.disconnect(); doc.removeEventListener('load', schedule, true); doc.removeEventListener('error', schedule, true);
      if (frame !== null) view.cancelAnimationFrame(frame);
      for (const [node,classes] of owned) for (const c of classes) node.classList.remove(c);
      owned.clear(); nodeKeys = new WeakMap(); evidence = null;
      if (controllers.get(root) === controller) controllers.delete(root);
    }
  };
  controllers.set(root,controller);
  observer.observe(doc.documentElement,{subtree:true,childList:true,attributes:true,attributeOldValue:true,characterData:true});
  doc.addEventListener('load',schedule,true); doc.addEventListener('error',schedule,true);
  refresh();
  return controller;
}

},
2:(__exports,__require)=>{
__exports["parseCss"] = parseCss;
__exports["splitCss"] = splitCss;
__exports["variableReferences"] = variableReferences;
__exports["colorReferenceClass"] = colorReferenceClass;
__exports["projectColorSelectors"] = projectColorSelectors;
// Balanced CSS component values: strings, comments, escapes, functions and blocks.
// Shared by the value reader and selector projection; no DOM or dependencies.
const decodeCssIdentifier = value => value.replace(/\\([0-9a-f]{1,6})(?:\r\n|[\t\n\r\f ])?|\\([^\n\r\f])/gi, (_, hex, char) => hex ? String.fromCodePoint(Math.min(parseInt(hex, 16) || 0xfffd, 0x10ffff)) : char);
function parseCss(text) {
  let i = 0;
  const ident = () => {
    const start = i;
    while (i < text.length) {
      if (/[-_a-zA-Z0-9\u0080-\uffff]/.test(text[i])) { i++; continue; }
      if (text[i] !== '\\') break;
      i++;
      let count = 0;
      while (count < 6 && /[0-9a-f]/i.test(text[i] ?? '') && i < text.length) { i++; count++; }
      if (count && /\s/.test(text[i] ?? '') && i < text.length) i++;
      else if (!count && i < text.length) i++;
    }
    return text.slice(start, i);
  };
  const read = closing => {
    const nodes = [];
    while (i < text.length) {
      const c = text[i];
      if (c === closing) { i++; return nodes; }
      if (c === '/' && text[i + 1] === '*') {
        const end = text.indexOf('*/', i + 2); if (end < 0) throw Error('Unclosed CSS comment');
        nodes.push({type:'space', raw:' '}); i = end + 2;
      } else if (c === '"' || c === "'") {
        const start = i++; let closed = false;
        while (i < text.length) { if (text[i] === '\\') { i += 2; continue; } if (text[i++] === c) { closed = true; break; } }
        if (!closed) throw Error('Unclosed CSS string');
        nodes.push({type:'string', raw:text.slice(start, i)});
      } else if (c === '[' || c === '(' || c === '{') {
        i++; nodes.push({type:'block', open:c, close:({'[':']','(':')','{':'}'})[c], children:read(({'[':']','(':')','{':'}'})[c])});
      } else if (/[-_a-zA-Z0-9\u0080-\uffff\\]/.test(c)) {
        const raw = ident();
        if (text[i] === '(') { i++; nodes.push({type:'function', raw, name:decodeCssIdentifier(raw).toLowerCase(), children:read(')')}); }
        else nodes.push({type:'word', raw});
      } else if (/\s/.test(c)) {
        const start = i++; while (i < text.length && /\s/.test(text[i])) i++;
        nodes.push({type:'space', raw:text.slice(start, i)});
      } else { nodes.push({type:'punct', raw:c}); i++; }
    }
    if (closing) throw Error('Unclosed CSS block');
    return nodes;
  };
  return read(null);
}
const cssText = nodes => nodes.map(n => n.children ? n.type === 'function' ? `${n.raw}(${cssText(n.children)})` : `${n.open}${cssText(n.children)}${n.close}` : n.raw).join('');
function splitCss(nodes, separator = ',') {
  const groups = [[]]; for (const node of nodes) { if (node.type === 'punct' && node.raw === separator) groups.push([]); else groups.at(-1).push(node); } return groups;
}
function variableReferences(value) {
  const result = [];
  const walk = (nodes, fallback = false, ancestors = []) => {
    for (const n of nodes) {
      if (n.type === 'function' && n.name === 'var') {
        const parts = splitCss(n.children); const name = decodeCssIdentifier(cssText(parts[0]).trim());
        if (!name.startsWith('--') || name.length === 2) throw Error('Invalid CSS variable reference');
        result.push({name, fallback, functions:ancestors});
        for (const part of parts.slice(1)) walk(part, true, ancestors);
      } else if (n.children && !(n.type === 'function' && n.name === 'url')) walk(n.children, fallback, [...ancestors, n.name ?? n.open]);
    }
  };
  walk(parseCss(value)); return result;
}
function colorReferenceClass(name) {
  if (!name.startsWith('--') || name.length === 2) throw Error('Expected a CSS custom property name');
  return /^--[A-Za-z0-9_-]+$/.test(name) ? 'tui-colorref' + name : 'tui-colorref-u-' + [...new TextEncoder().encode(name)].map(b => b.toString(16).padStart(2,'0')).join('');
}
const states = new Set(['hover','active','focus','focus-visible','focus-within','visited','link','target','enabled','disabled','checked','indeterminate','valid','invalid','user-valid','user-invalid','required','optional','read-only','read-write','placeholder-shown','autofill']);
const structural = new Set(['root','empty','first-child','last-child','only-child','first-of-type','last-of-type','only-of-type','nth-child','nth-last-child','nth-of-type','nth-last-of-type','lang','dir','scope']);
const stateAttributes = new Set(['data-state','aria-selected','aria-checked','aria-pressed','aria-expanded','aria-disabled','checked','selected','disabled']);
function projectColorSelectors(selector) {
  const pseudos = new Set();
  const project = nodes => {
    let output = '', compound = '', changed = false;
    const flush = () => { output += compound || '*'; compound = ''; };
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      if (n.type === 'space' || (n.type === 'punct' && ['>','+','~'].includes(n.raw))) {
        if (compound || changed) flush();
        output += n.raw; changed = false; continue;
      }
      if (n.type === 'block' && n.open === '[') {
        const attr = decodeCssIdentifier(n.children.find(t => t.type === 'word')?.raw ?? '').toLowerCase();
        const variantState = attr === 'data-variant' && /^(?:\s*data-variant\s*=\s*["']?(?:default|open|closed|selected|disabled|hover|pressed|focus)["']?\s*)$/.test(cssText(n.children));
        if (stateAttributes.has(attr) || variantState) { compound += attr === 'disabled' ? ':is(button,input,select,textarea,option,optgroup,fieldset)' : ''; changed = true; continue; }
      }
      if (n.type === 'punct' && n.raw === ':') {
        const double = nodes[i + 1]?.raw === ':'; if (double) i++;
        const p = nodes[++i]; if (!p || !['word','function'].includes(p.type)) throw Error('Unsupported pseudo selector');
        const name = decodeCssIdentifier(p.raw).toLowerCase();
        if (double || ['before','after','first-line','first-letter'].includes(name)) {
          if (!['before','after','marker','first-line','first-letter','placeholder','selection','-webkit-slider-runnable-track','-webkit-slider-thumb','-webkit-inner-spin-button','-webkit-outer-spin-button','-moz-range-track','-moz-range-thumb','-moz-range-progress'].includes(name)) throw Error('Unsupported pseudo element: ' + name);
          if (nodes.slice(i + 1).some(t => t.type === 'space' || ['>','+','~'].includes(t.raw))) throw Error('Pseudo element must belong to the selector subject');
          pseudos.add('::' + name); changed = true; continue;
        }
        if (states.has(name)) {
          if (name === 'disabled' || name === 'enabled') compound += ':is(button,input,select,textarea,option,optgroup,fieldset)';
          if (name === 'checked' || name === 'indeterminate') compound += ':is(input,option)';
          changed = true; continue;
        }
        if (['is','where','not','has'].includes(name) && p.type === 'function') {
          const branches = splitCss(p.children).map(project);
          if (name === 'not' && branches.some(b => b.changed)) {
            if (p.children.some(t => t.type === 'function' && ['is','where','has','not'].includes(t.name))) throw Error('Unsupported nested state negation');
            const fixed = branches.filter(b => !b.changed);
            if (fixed.length) compound += ':not(' + fixed.map(b => b.selector).join(',') + ')';
            changed = true; continue;
          }
          compound += ':' + p.raw + '(' + branches.map(b => b.selector).join(',') + ')';
          changed ||= branches.some(b => b.changed); continue;
        }
        if (!structural.has(name)) throw Error('Unsupported pseudo class: ' + name);
        // State gates nested in nth-child(... of ...) need a dedicated projection.
        if (p.children && /:(?:hover|active|focus)|\[\s*(?:data-state|aria-selected)/i.test(cssText(p.children))) throw Error('Unsupported state nested in ' + name);
        compound += ':' + cssText([p]); continue;
      }
      compound += cssText([n]);
    }
    if (compound || changed) flush();
    return {selector:output.trim() || '*', changed};
  };
  const selectors = splitCss(parseCss(selector)).map(nodes => project(nodes).selector);
  return {selectors, pseudoElements:[...pseudos]};
}

__exports["decodeCssIdentifier"] = decodeCssIdentifier;
__exports["cssText"] = cssText;
},
3:(__exports,__require)=>{
// Generated from packages/tokens/src/tokens.colors.css. Do not edit.
const canonicalColorVariables = Object.freeze([
  "--color-accent",
  "--color-accent-hover",
  "--color-accent-hover-layer",
  "--color-alert",
  "--color-alert-20",
  "--color-alert-neutral",
  "--color-alert-neutral-subtle",
  "--color-badge-danger-bg",
  "--color-badge-danger-text",
  "--color-badge-info-bg",
  "--color-badge-info-text",
  "--color-badge-neutral-bg",
  "--color-badge-neutral-text",
  "--color-badge-success-bg",
  "--color-badge-success-text",
  "--color-badge-warning-bg",
  "--color-badge-warning-text",
  "--color-bg",
  "--color-bg-subtle",
  "--color-black",
  "--color-border",
  "--color-brand-05",
  "--color-brand-10",
  "--color-brand-100",
  "--color-brand-15",
  "--color-brand-20",
  "--color-brand-30",
  "--color-brand-40",
  "--color-brand-5",
  "--color-brand-50",
  "--color-brand-60",
  "--color-brand-70",
  "--color-brand-80",
  "--color-brand-90",
  "--color-button-danger-bg",
  "--color-button-danger-hover-bg",
  "--color-button-danger-text",
  "--color-button-ghost-bg",
  "--color-button-ghost-hover-bg",
  "--color-button-ghost-text",
  "--color-button-secondary-bg",
  "--color-button-secondary-hover-bg",
  "--color-button-secondary-text",
  "--color-chart-1",
  "--color-chart-2",
  "--color-chart-3",
  "--color-chart-4",
  "--color-chart-5",
  "--color-confirm",
  "--color-confirm-10",
  "--color-confirm-20",
  "--color-danger",
  "--color-danger-subtle",
  "--color-dialog-bg",
  "--color-divider",
  "--color-focus-ring",
  "--color-function-danger-10",
  "--color-function-danger-100",
  "--color-function-danger-20",
  "--color-function-success-10",
  "--color-function-success-100",
  "--color-function-success-20",
  "--color-function-warning-10",
  "--color-function-warning-100",
  "--color-function-warning-20",
  "--color-gray-01",
  "--color-icon",
  "--color-icon-inverse",
  "--color-icon-muted",
  "--color-icon-subtle",
  "--color-icon-text-button-ghost-bg",
  "--color-icon-text-button-ghost-content",
  "--color-icon-text-button-ghost-hover-bg",
  "--color-info",
  "--color-info-subtle",
  "--color-input-bg",
  "--color-input-bg-on-default",
  "--color-input-bg-on-subtle",
  "--color-input-border",
  "--color-input-error-bg",
  "--color-input-error-bg-on-default",
  "--color-input-error-bg-on-subtle",
  "--color-input-error-border",
  "--color-input-focus-bg",
  "--color-input-focus-bg-on-default",
  "--color-input-focus-bg-on-subtle",
  "--color-input-hover-bg",
  "--color-input-hover-bg-on-default",
  "--color-input-hover-bg-on-subtle",
  "--color-input-hover-bg-on-subtle-layer",
  "--color-input-hover-border-on-subtle",
  "--color-link",
  "--color-modal-bg-gray",
  "--color-modal-bg-white",
  "--color-multi-01",
  "--color-multi-02",
  "--color-multi-03",
  "--color-multi-04",
  "--color-multi-05",
  "--color-multi-06",
  "--color-multi-07",
  "--color-multi-08",
  "--color-multi-09",
  "--color-multi-10",
  "--color-multi-11",
  "--color-neutral-dark-05",
  "--color-neutral-dark-10",
  "--color-neutral-dark-100",
  "--color-neutral-dark-15",
  "--color-neutral-dark-20",
  "--color-neutral-dark-30",
  "--color-neutral-dark-40",
  "--color-neutral-dark-5",
  "--color-neutral-dark-50",
  "--color-neutral-dark-60",
  "--color-neutral-dark-70",
  "--color-neutral-dark-80",
  "--color-neutral-dark-90",
  "--color-neutral-light-05",
  "--color-neutral-light-10",
  "--color-neutral-light-100",
  "--color-neutral-light-15",
  "--color-neutral-light-20",
  "--color-neutral-light-30",
  "--color-neutral-light-40",
  "--color-neutral-light-5",
  "--color-neutral-light-50",
  "--color-neutral-light-60",
  "--color-neutral-light-70",
  "--color-neutral-light-80",
  "--color-neutral-light-90",
  "--color-overlay",
  "--color-primary",
  "--color-primary-level-unselected",
  "--color-primary-text",
  "--color-secondary",
  "--color-secondary-hover",
  "--color-sidebar-accent",
  "--color-sidebar-accent-text",
  "--color-sidebar-bg",
  "--color-sidebar-selected",
  "--color-sidebar-selected-text",
  "--color-success",
  "--color-success-subtle",
  "--color-surface",
  "--color-surface-muted",
  "--color-surface-raised",
  "--color-tab-hover-bg",
  "--color-tab-list-bg",
  "--color-tab-selected-bg",
  "--color-tab-selected-text",
  "--color-tab-text",
  "--color-text",
  "--color-text-brand",
  "--color-text-inverse",
  "--color-text-muted",
  "--color-text-subtle",
  "--color-titlebar-normal-bg",
  "--color-titlebar-unfocus-bg",
  "--color-tooltip-bg",
  "--color-tooltip-text",
  "--color-warning",
  "--color-warning-10",
  "--color-warning-20",
  "--color-warning-subtle",
  "--color-white",
  "--opacity-40",
  "--state-disabled-opacity",
  "--state-layer-focus",
  "--state-layer-hover",
  "--state-layer-pressed",
  "--state-layer-selected",
  "--state-window-unfocus-opacity"
]);

__exports["canonicalColorVariables"] = canonicalColorVariables;
},
4:(__exports,__require)=>{
const __imp0 = __require(5); const baseHtmlComponents = __imp0["htmlComponents"]; const renderHtmlComponent = __imp0["renderHtmlComponent"]; const resolveHtmlRendererKey = __imp0["resolveHtmlRendererKey"];
const __imp1 = __require(78); const renderButtonGallery = __imp1["renderButtonGallery"]; const renderInputGallery = __imp1["renderInputGallery"]; const renderSearchGallery = __imp1["renderSearchGallery"]; const renderSidebarGallery = __imp1["renderSidebarGallery"]; const renderPrimaryNavigationItemGallery = __imp1["renderPrimaryNavigationItemGallery"]; const renderListCardGallery = __imp1["renderListCardGallery"]; const renderRuntimeHtmlComponent = __imp1["renderRuntimeHtmlComponent"];

const __re2 = __require(79); __exports["toggleDisclosure"] = __re2["toggleDisclosure"];
const __re3 = __require(80); __exports["selectSidebarItem"] = __re3["selectSidebarItem"];
const __re4 = __require(1); __exports["bindColorReferences"] = __re4["bindColorReferences"];
const __re5 = __require(29); __exports["createTitlebarSegments"] = __re5["createTitlebarSegments"];
const __re6 = __require(28); __exports["renderTitlebarSegment"] = __re6["renderTitlebarSegment"];
const __re7 = __require(81); __exports["bindTitlebarOverflow"] = __re7["bindTitlebarOverflow"];
const __re8 = __require(82); __exports["bindInputTagEntry"] = __re8["bindInputTagEntry"];
const __re9 = __require(83); __exports["bindComponentInteractions"] = __re9["bindComponentInteractions"];
const __re10 = __require(84); __exports["renderPrimaryNavigationSidebar"] = __re10["renderPrimaryNavigationSidebar"]; __exports["createPrimaryNavigationBlockSlots"] = __re10["createPrimaryNavigationBlockSlots"];
const __re11 = __require(85); __exports["renderCollapsibleNavigationGroup"] = __re11["renderCollapsibleNavigationGroup"]; __exports["DEFAULT_COLLAPSIBLE_NAV_GROUPS"] = __re11["DEFAULT_COLLAPSIBLE_NAV_GROUPS"];
const __re12 = __require(86); __exports["renderCard"] = __re12["renderCard"]; __exports["renderMailCard"] = __re12["renderMailCard"]; __exports["renderCheckboxCard"] = __re12["renderCheckboxCard"]; __exports["renderScheduleCard"] = __re12["renderScheduleCard"]; __exports["DEFAULT_MAIL_CARD_ITEMS"] = __re12["DEFAULT_MAIL_CARD_ITEMS"]; __exports["DEFAULT_CHECKBOX_CARD_ITEMS"] = __re12["DEFAULT_CHECKBOX_CARD_ITEMS"]; __exports["DEFAULT_SCHEDULE_CARD_ITEMS"] = __re12["DEFAULT_SCHEDULE_CARD_ITEMS"];
const __re13 = __require(87); __exports["renderGroupedMailList"] = __re13["renderGroupedMailList"]; __exports["DEFAULT_GROUPED_MAIL_LIST"] = __re13["DEFAULT_GROUPED_MAIL_LIST"];
const __re14 = __require(30); __exports["renderTitlebarActionOverflow"] = __re14["renderTitlebarActionOverflow"];
const __re15 = __require(88); __exports["renderIconButtonGroup"] = __re15["renderIconButtonGroup"]; __exports["DEFAULT_ICON_BUTTON_GROUP_ITEMS"] = __re15["DEFAULT_ICON_BUTTON_GROUP_ITEMS"];
const __re16 = __require(24); __exports["renderPrimaryNavigationBar"] = __re16["renderPrimaryNavigationBar"];
const __re17 = __require(89); __exports["collectHtmlComponentEvidence"] = __re17["collectHtmlComponentEvidence"]; __exports["collectHtmlVisualSnapshot"] = __re17["collectHtmlVisualSnapshot"];
__exports["renderHtmlComponent"] = renderHtmlComponent; __exports["resolveHtmlRendererKey"] = resolveHtmlRendererKey; __exports["renderButtonGallery"] = renderButtonGallery; __exports["renderInputGallery"] = renderInputGallery; __exports["renderSearchGallery"] = renderSearchGallery; __exports["renderSidebarGallery"] = renderSidebarGallery; __exports["renderPrimaryNavigationItemGallery"] = renderPrimaryNavigationItemGallery; __exports["renderListCardGallery"] = renderListCardGallery; __exports["renderRuntimeHtmlComponent"] = renderRuntimeHtmlComponent;

const htmlComponents = {
  ...baseHtmlComponents,
  "buttonGallery": () => renderButtonGallery(),
  "inputGallery": () => renderInputGallery(),
  "searchGallery": () => renderSearchGallery(),
  "sidebarGallery": () => renderSidebarGallery(),
  "primaryNavigationItemGallery": () => renderPrimaryNavigationItemGallery(),
  "listCardGallery": () => renderListCardGallery()
};

__exports["htmlComponents"] = htmlComponents;
},
5:(__exports,__require)=>{
__exports["renderHtmlComponent"] = renderHtmlComponent;
__exports["resolveHtmlRendererKey"] = resolveHtmlRendererKey;
const __imp0 = __require(6); const escapeHtml = __imp0["escapeHtml"];
const __imp1 = __require(7); const render_button = __imp1["render"];
const __imp2 = __require(12); const render_input = __imp2["render"];
const __imp3 = __require(18); const render_search = __imp3["render"];
const __imp4 = __require(21); const render_sidebar = __imp4["render"];
const __imp5 = __require(24); const render_primary_navigation_item = __imp5["render"];
const __imp6 = __require(25); const render_list_card = __imp6["render"];
const __imp7 = __require(26); const render_item = __imp7["render"];
const __imp8 = __require(28); const render_titlebar = __imp8["render"];
const __imp9 = __require(31); const render_textarea = __imp9["render"];
const __imp10 = __require(32); const render_field = __imp10["render"];
const __imp11 = __require(33); const render_form_field = __imp11["render"];
const __imp12 = __require(14); const render_select = __imp12["render"];
const __imp13 = __require(34); const render_combobox = __imp13["render"];
const __imp14 = __require(35); const render_native_select = __imp14["render"];
const __imp15 = __require(27); const render_checkbox = __imp15["render"];
const __imp16 = __require(36); const render_radio = __imp16["render"];
const __imp17 = __require(37); const render_radio_group = __imp17["render"];
const __imp18 = __require(38); const render_switch = __imp18["render"];
const __imp19 = __require(39); const render_segmented_button = __imp19["render"];
const __imp20 = __require(40); const render_number_selector = __imp20["render"];
const __imp21 = __require(41); const render_tabs = __imp21["render"];
const __imp22 = __require(42); const render_sub_tabs = __imp22["render"];
const __imp23 = __require(43); const render_tree_view = __imp23["render"];
const __imp24 = __require(44); const render_accordion = __imp24["render"];
const __imp25 = __require(45); const render_collapsible = __imp25["render"];
const __imp26 = __require(17); const render_avatar = __imp26["render"];
const __imp27 = __require(46); const render_badge = __imp27["render"];
const __imp28 = __require(47); const render_status_tag = __imp28["render"];
const __imp29 = __require(48); const render_table = __imp29["render"];
const __imp30 = __require(49); const render_data_table = __imp30["render"];
const __imp31 = __require(50); const render_pagination = __imp31["render"];
const __imp32 = __require(51); const render_breadcrumb = __imp32["render"];
const __imp33 = __require(52); const render_progress = __imp33["render"];
const __imp34 = __require(53); const render_empty = __imp34["render"];
const __imp35 = __require(54); const render_label = __imp35["render"];
const __imp36 = __require(55); const render_alert = __imp36["render"];
const __imp37 = __require(56); const render_tooltip = __imp37["render"];
const __imp38 = __require(57); const render_snackbar = __imp38["render"];
const __imp39 = __require(58); const render_chips = __imp39["render"];
const __imp40 = __require(59); const render_dialog = __imp40["render"];
const __imp41 = __require(62); const render_alert_dialog = __imp41["render"];
const __imp42 = __require(63); const render_semi_modal = __imp42["render"];
const __imp43 = __require(64); const render_context_menu = __imp43["render"];
const __imp44 = __require(19); const render_dropdown_menu = __imp44["render"];
const __imp45 = __require(65); const render_popover = __imp45["render"];
const __imp46 = __require(66); const render_hover_card = __imp46["render"];
const __imp47 = __require(67); const render_slider = __imp47["render"];
const __imp48 = __require(68); const render_color_picker = __imp48["render"];
const __imp49 = __require(69); const render_input_otp = __imp49["render"];
const __imp50 = __require(70); const render_kbd = __imp50["render"];
const __imp51 = __require(71); const render_chart = __imp51["render"];
const __imp52 = __require(72); const render_calendar = __imp52["render"];
const __imp53 = __require(74); const render_date_picker = __imp53["render"];
const __imp54 = __require(76); const render_time_picker = __imp54["render"];
const __imp55 = __require(77); const render_attachment = __imp55["render"];

const htmlComponents = {
  "native-select": render_native_select,
  "radio-group": render_radio_group,
  "sub-tabs": render_sub_tabs,
  "tree-view": render_tree_view,
  "button": render_button,
  "input": render_input,
  "search": render_search,
  "sidebar": render_sidebar,
  "primary-navigation-item": render_primary_navigation_item,
  "primaryNavigationItem": render_primary_navigation_item,
  "listCard": render_list_card,
  "list-card": render_list_card,
  "item": render_item,
  "titlebar": render_titlebar,
  "textarea": render_textarea,
  "field": render_field,
  "formField": render_form_field,
  "form-field": render_form_field,
  "select": render_select,
  "combobox": render_combobox,
  "nativeSelect": render_native_select,
  "checkbox": render_checkbox,
  "radio": render_radio,
  "radioGroup": render_radio_group,
  "switch": render_switch,
  "segmentedButton": render_segmented_button,
  "segmented-button": render_segmented_button,
  "numberSelector": render_number_selector,
  "tabs": render_tabs,
  "subTabs": render_sub_tabs,
  "treeView": render_tree_view,
  "accordion": render_accordion,
  "collapsible": render_collapsible,
  "avatar": render_avatar,
  "badge": render_badge,
  "status-tag": render_status_tag,
  "statusTag": render_status_tag,
  "table": render_table,
  "dataTable": render_data_table,
  "pagination": render_pagination,
  "breadcrumb": render_breadcrumb,
  "progress": render_progress,
  "empty": render_empty,
  "label": render_label,
  "alert": render_alert,
  "tooltip": render_tooltip,
  "snackbar": render_snackbar,
  "chips": render_chips,
  "dialog": render_dialog,
  "alert-dialog": render_alert_dialog,
  "semi-modal": render_semi_modal,
  "context-menu": render_context_menu,
  "dropdown-menu": render_dropdown_menu,
  "popover": render_popover,
  "hover-card": render_hover_card,
  "slider": render_slider,
  "color-picker": render_color_picker,
  "input-otp": render_input_otp,
  "kbd": render_kbd,
  "chart": render_chart,
  "calendar": render_calendar,
  "date-picker": render_date_picker,
  "time-picker": render_time_picker,
  "attachment": render_attachment,
  "colorPicker": render_color_picker,
  "number-selector": render_number_selector
};

function renderHtmlComponent(name, options) {
  const renderer = htmlComponents[name] ?? htmlComponents[String(name).replace(/-([a-z])/g, (_, character) => character.toUpperCase())];
  if (!renderer) throw new Error(`Unknown HTML component: ${name}`);
  // Gallery no-argument calls retain specimen text. Product calls must not
  // inherit unrelated demo descriptions or a pre-selected checkbox.
  const resolvedOptions = name === "checkbox" && options
    ? { checked: false, description: "", ...options } : options;
  const markup = renderer(resolvedOptions);
  if (/\bdata-renderer-key=/.test(markup)) return markup;
  return markup.replace(/(<[a-z][^>]*\bdata-component="[^"]+")/i, `$1 data-renderer-key="${escapeHtml(name)}"`);
}

function resolveHtmlRendererKey(componentId) {
  if (htmlComponents[componentId]) return componentId;
  const camelKey = String(componentId).replace(/-([a-z])/g, (_, character) => character.toUpperCase());
  return htmlComponents[camelKey] ? camelKey : null;
}

__exports["htmlComponents"] = htmlComponents;
},
6:(__exports,__require)=>{

const escapeHtml = (value = "") => String(value)
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;")
  .replaceAll("'", "&#39;");

__exports["escapeHtml"] = escapeHtml;
},
7:(__exports,__require)=>{
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(9); const icon = __imp1["icon"];
const __imp2 = __require(6); const escapeHtml = __imp2["escapeHtml"];
const __imp3 = __require(11); const attrs = __imp3["attrs"];

const buttonTypeName = (variant = "primary") => {
  if (variant === "secondary") return "Secondary";
  if (variant === "secondary-neutral") return "Secondary Neutral";
  if (variant === "ghost") return "Ghost";
  return "Primary";
};

const logicalNameForButton = ({ mode = "text", variant = "primary", iconOnly = false } = {}) => {
  if (mode === "icon-text") return `Icon Text Button/${buttonTypeName(variant)}/Default`;
  if (mode === "icon") return `Icon Button/${variant === "secondary" ? "Secondary" : "Ghost"}/Default`;
  if (mode === "split-dropdown") return `Split Dropdown Button/${iconOnly ? "Icon Only" : "Icon Text"}/Default`;
  return `Button/${buttonTypeName(variant)}/Default`;
};

const buttonContent = ({ label, iconName, icon: iconAlias, mode = "text", size = "standard", iconSize = null, includeChevron = false }) => {
  const resolvedIcon = iconName ?? iconAlias;
  const iconMarkup = resolvedIcon ? `<span data-slot="icon">${icon(resolvedIcon, "", iconSize ? { size: iconSize } : {})}</span>` : "";
  const labelMarkup = mode === "icon" ? "" : `<span data-slot="label" data-typography-role="${size === "small" ? "body-m" : "body-l"}">${escapeHtml(label)}</span>`;
  // Button dropdown chevrons use the shared 20px medium icon rule. Keep the
  // SVG's data-icon-size in sync with its CSS box and 1.25px outline weight.
  const chevronMarkup = includeChevron ? `<span data-slot="trigger">${icon("navigation/chevron-down", "", { size: 20 })}</span>` : "";
  return `${iconMarkup}${labelMarkup}${chevronMarkup}`;
};

const renderButton = ({
  label = "新建项目",
  variant = "primary",
  size = "standard",
  mode = "text",
  logicalName,
  iconName,
  icon,
  iconSize = null,
  disabled = false,
  state,
  className = "",
  extraAttrs = ""
} = {}) => {
  const resolvedState = state ?? (disabled ? "disabled" : "default");
  const resolvedLogicalName = logicalName ?? logicalNameForButton({ mode, variant });
  const disabledAttr = disabled ? " disabled" : "";
  const modeClass = mode === "icon" ? " tui-button--icon" : "";
  const typeAttrs = mode === "icon" ? ` aria-label="${escapeHtml(label)}"` : "";
  return `<button class="tui-component tui-button${modeClass}${className ? ` ${className}` : ""}" type="button" ${attrs("button", resolvedLogicalName, variant, resolvedState, ` data-mode="${mode}" data-size="${size}"`)}${typeAttrs}${extraAttrs}${disabledAttr}>${buttonContent({ label, iconName, icon, mode, size, iconSize })}</button>`;
};

const renderSplitDropdown = ({ label = "导出文件", iconName = "action/download", variant = "ghost", disabled = false, iconOnly = false, menuItems = ["导出为 PDF", "复制分享链接", "发送到设备"] } = {}) => {
  const resolvedVariant = ["secondary", "secondary-neutral", "ghost"].includes(variant) ? variant : "ghost";
  const state = disabled ? "disabled" : "default";
  const logicalName = logicalNameForButton({ mode: "split-dropdown", variant: resolvedVariant, iconOnly });
  const mainLabel = iconOnly ? "" : `<span data-slot="label" data-typography-role="body-l">${escapeHtml(label)}</span>`;
  // Split-button leading icons are 20px (1.25px outline), while the
  // adjacent chevron is the smaller 16px control icon.
  const mainIcon = `<span data-slot="icon">${icon(iconName, "", { size: 20 })}</span>`;
  const main = `<button class="tui-component tui-button tui-split-button__main${iconOnly ? " tui-split-button__main--icon" : ""}" type="button" ${attrs("button", logicalName, resolvedVariant, state, ` data-mode="split-dropdown" data-size="standard"`)}${iconOnly ? ` aria-label="${escapeHtml(label)}"` : ""}${disabled ? " disabled" : ""}>${mainIcon}${mainLabel}</button>`;
  const trigger = `<button class="tui-component tui-button tui-split-button__trigger" type="button" ${attrs("button", logicalName, resolvedVariant, state, ` data-mode="split-dropdown" data-size="standard"`)} aria-label="展开更多操作" aria-haspopup="menu" aria-expanded="false"${disabled ? " disabled" : ""}>${icon("navigation/chevron-down", "", { size: 16 })}</button>`;
  const menu = menuItems.map((item) => `<button class="tui-button-dropdown__item tui-advanced-menu__item" type="button" role="menuitem">${escapeHtml(item)}</button>`).join("");
  return `<div class="tui-component tui-split-button${iconOnly ? " tui-split-button--icon" : ""}" data-component="button" data-logical-component="${logicalName}" data-variant="${resolvedVariant}" data-state="${state}" data-mode="split-dropdown" data-framework="html"><div class="tui-split-button__control">${main}${trigger}</div><div class="tui-button-dropdown__menu tui-advanced-menu__panel" role="menu" hidden>${menu}</div></div>`;
};

const renderIconTextDropdown = ({ label = "新建项目", iconName = "action/add", variant = "secondary", size = "standard", disabled = false, menuItems = ["新建文档", "新建表格", "从模板创建"] } = {}) => {
  const resolvedVariant = ["secondary", "secondary-neutral", "ghost"].includes(variant) ? variant : "secondary";
  const state = disabled ? "disabled" : "default";
  const logicalName = logicalNameForButton({ mode: "icon-text", variant: resolvedVariant });
  const trigger = `<button class="tui-component tui-button tui-button-dropdown__trigger" type="button" ${attrs("button", logicalName, resolvedVariant, state, ` data-mode="icon-text" data-size="${size}"`)} aria-haspopup="menu" aria-expanded="false"${disabled ? " disabled" : ""}>${buttonContent({ label, iconName, mode: "icon-text", size, includeChevron: true })}</button>`;
  const menu = menuItems.map((item) => `<button class="tui-button-dropdown__item tui-advanced-menu__item" type="button" role="menuitem">${escapeHtml(item)}</button>`).join("");
  return `<div class="tui-button-dropdown" data-dropdown-mode="icon-text" data-variant="${resolvedVariant}">${trigger}<div class="tui-button-dropdown__menu tui-advanced-menu__panel" role="menu" hidden>${menu}</div></div>`;
};

const componentId = "button";
const renderer = (options = {}) => {
  if (options?.mode === "split-dropdown") return renderSplitDropdown(options);
  if (options?.mode === "icon-text-dropdown") return renderIconTextDropdown(options);
  return renderButton(options);
};
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["buttonTypeName"] = buttonTypeName;
__exports["logicalNameForButton"] = logicalNameForButton;
__exports["buttonContent"] = buttonContent;
__exports["renderButton"] = renderButton;
__exports["renderSplitDropdown"] = renderSplitDropdown;
__exports["renderIconTextDropdown"] = renderIconTextDropdown;
__exports["componentId"] = componentId;
__exports["render"] = render;
},
8:(__exports,__require)=>{
__exports["renderMarkup"] = renderMarkup;
const __imp0 = __require(6); const escapeHtml = __imp0["escapeHtml"];
function renderMarkup(name, options, renderer) {
  const resolvedOptions = name === 'checkbox' && options ? {checked: false, description: '', ...options} : options;
  const markup = renderer(resolvedOptions);
  if (/\bdata-renderer-key=/.test(markup)) return markup;
  return markup.replace(/(<[a-z][^>]*\bdata-component="[^"]+")/i, '$1 data-renderer-key="' + escapeHtml(name) + '"');
}

},
9:(__exports,__require)=>{
const __imp0 = __require(10); const iconMarkup = __imp0["iconMarkup"];

const icon = (name, className = "", options = {}) => iconMarkup(name, options).replace("class=\"", `class=\"${className ? `${className} ` : ""}`);

__exports["icon"] = icon;
},
10:(__exports,__require)=>{
__exports["resolveIcon"] = resolveIcon;
__exports["setProjectIconAssets"] = setProjectIconAssets;
__exports["iconMarkup"] = iconMarkup;
// Generated from packages/components-html/src/component-icons.svg. Do not edit by hand.
const iconDefinitions = {
  "action/add": {
    "viewBox": "0 0 24 24",
    "content": "<path d=\"M5 12h14\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M12 5v14\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "plus"
  },
  "action/archive": {
    "viewBox": "0 0 24 24",
    "content": "<rect width=\"20\" height=\"5\" x=\"2\" y=\"3\" rx=\"1\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M10 12h4\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "archive"
  },
  "action/check": {
    "viewBox": "0 0 24 24",
    "content": "<circle cx=\"12\" cy=\"12\" r=\"10\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"m9 12 2 2 4-4\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "circle-check"
  },
  "action/close": {
    "viewBox": "0 0 24 24",
    "content": "<path d=\"M18 6 6 18\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"m6 6 12 12\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "x"
  },
  "action/copy": {
    "viewBox": "0 0 24 24",
    "content": "<rect width=\"14\" height=\"14\" x=\"8\" y=\"8\" rx=\"2\" ry=\"2\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "copy"
  },
  "action/delete": {
    "viewBox": "0 0 24 24",
    "content": "<path d=\"M10 11v6\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M14 11v6\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M3 6h18\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "trash-2"
  },
  "action/download": {
    "viewBox": "0 0 24 24",
    "content": "<path d=\"M12 15V3\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"m7 10 5 5 5-5\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "download"
  },
  "action/filter": {
    "viewBox": "0 0 24 24",
    "content": "<path d=\"M2 5h20\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M6 12h12\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M9 19h6\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "list-filter"
  },
  "action/forward": {
    "viewBox": "0 0 24 24",
    "content": "<path d=\"m15 17 5-5-5-5\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M4 18v-2a4 4 0 0 1 4-4h12\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "forward"
  },
  "action/mark-important": {
    "viewBox": "0 0 24 24",
    "content": "<path d=\"M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "flag"
  },
  "action/mark-unread": {
    "viewBox": "0 0 24 24",
    "content": "<path d=\"M21.2 8.4c.5.38.8.97.8 1.6v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V10a2 2 0 0 1 .8-1.6l8-6a2 2 0 0 1 2.4 0l8 6Z\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"m22 10-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 10\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "mail-open"
  },
  "action/more": {
    "viewBox": "0 0 24 24",
    "content": "<circle cx=\"12\" cy=\"12\" r=\"1\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><circle cx=\"19\" cy=\"12\" r=\"1\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><circle cx=\"5\" cy=\"12\" r=\"1\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "ellipsis"
  },
  "action/multi-select": {
    "viewBox": "0 0 24 24",
    "content": "<path d=\"M16 5H3\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M16 12H3\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M11 19H3\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"m15 18 2 2 4-4\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "list-check"
  },
  "action/refresh": {
    "viewBox": "0 0 24 24",
    "content": "<path d=\"M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M21 3v5h-5\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M8 16H3v5\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "refresh-cw"
  },
  "action/reply": {
    "viewBox": "0 0 24 24",
    "content": "<path d=\"M20 18v-2a4 4 0 0 0-4-4H4\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"m9 17-5-5 5-5\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "reply"
  },
  "action/reply-all": {
    "viewBox": "0 0 24 24",
    "content": "<path d=\"m12 17-5-5 5-5\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M22 18v-2a4 4 0 0 0-4-4H7\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"m7 17-5-5 5-5\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "reply-all"
  },
  "action/rename": {
    "viewBox": "0 0 24 24",
    "content": "<path d=\"M13 21h8\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"m15 5 4 4\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "pencil-line"
  },
  "action/save": {
    "viewBox": "0 0 24 24",
    "content": "<path d=\"M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M7 3v4a1 1 0 0 0 1 1h7\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "save"
  },
  "action/settings": {
    "viewBox": "0 0 24 24",
    "content": "<path d=\"M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><circle cx=\"12\" cy=\"12\" r=\"3\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "settings"
  },
  "action/sort-ascending": {
    "viewBox": "0 0 24 24",
    "content": "<path d=\"M3 19h18\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M15 12H3\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M9 5H3\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "list-sort-ascending"
  },
  "field/search": {
    "viewBox": "0 0 24 24",
    "content": "<path d=\"m21 21-4.34-4.34\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><circle cx=\"11\" cy=\"11\" r=\"8\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "search"
  },
  "field/date": {
    "viewBox": "0 0 24 24",
    "content": "<path d=\"M8 2v4\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M16 2v4\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><rect width=\"18\" height=\"18\" x=\"3\" y=\"4\" rx=\"2\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M3 10h18\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M8 14h.01\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M12 14h.01\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M16 14h.01\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M8 18h.01\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M12 18h.01\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M16 18h.01\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "calendar-days"
  },
  "field/calendar": {
    "viewBox": "0 0 24 24",
    "content": "<path d=\"M8 2v4\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M16 2v4\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><rect width=\"18\" height=\"18\" x=\"3\" y=\"4\" rx=\"2\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M3 10h18\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M8 14h.01\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M12 14h.01\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M16 14h.01\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M8 18h.01\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M12 18h.01\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M16 18h.01\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "calendar-days"
  },
  "field/time": {
    "viewBox": "0 0 24 24",
    "content": "<circle cx=\"12\" cy=\"12\" r=\"10\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M12 6v6h4\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "clock-3"
  },
  "field/clock": {
    "viewBox": "0 0 24 24",
    "content": "<circle cx=\"12\" cy=\"12\" r=\"10\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M12 6v6h4\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "clock-3"
  },
  "navigation/archive": {
    "viewBox": "0 0 24 24",
    "content": "<rect width=\"20\" height=\"5\" x=\"2\" y=\"3\" rx=\"1\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M10 12h4\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "archive"
  },
  "navigation/back": {
    "viewBox": "0 0 24 24",
    "content": "<path d=\"m12 19-7-7 7-7\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M19 12H5\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "arrow-left"
  },
  "navigation/chevron-down": {
    "viewBox": "0 0 24 24",
    "content": "<path d=\"m6 9 6 6 6-6\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "chevron-down"
  },
  "navigation/chevron-right": {
    "viewBox": "0 0 24 24",
    "content": "<path d=\"m9 18 6-6-6-6\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "chevron-right"
  },
  "navigation/chevron-up": {
    "viewBox": "0 0 24 24",
    "content": "<path d=\"m18 15-6-6-6 6\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "chevron-up"
  },
  "navigation/deleted": {
    "viewBox": "0 0 24 24",
    "content": "<path d=\"M10 11v6\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M14 11v6\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M3 6h18\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "trash-2"
  },
  "navigation/drafts": {
    "viewBox": "0 0 24 24",
    "content": "<path d=\"M14.364 13.634a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506l4.013-4.009a1 1 0 0 0-3.004-3.004z\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M14.487 7.858A1 1 0 0 1 14 7V2\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M20 19.645V20a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l2.516 2.516\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M8 18h1\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "file-pen-line"
  },
  "navigation/forward": {
    "viewBox": "0 0 24 24",
    "content": "<path d=\"M5 12h14\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"m12 5 7 7-7 7\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "arrow-right"
  },
  "navigation/grid": {
    "viewBox": "0 0 24 24",
    "content": "<rect width=\"7\" height=\"7\" x=\"3\" y=\"3\" rx=\"1\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><rect width=\"7\" height=\"7\" x=\"14\" y=\"3\" rx=\"1\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><rect width=\"7\" height=\"7\" x=\"14\" y=\"14\" rx=\"1\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><rect width=\"7\" height=\"7\" x=\"3\" y=\"14\" rx=\"1\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "layout-grid"
  },
  "navigation/inbox": {
    "viewBox": "0 0 24 24",
    "content": "<polyline points=\"22 12 16 12 14 15 10 15 8 12 2 12\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "inbox"
  },
  "navigation/contacts": {
    "viewBox": "0 0 24 24",
    "content": "<path d=\"M18 21a8 8 0 0 0-16 0\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><circle cx=\"10\" cy=\"8\" r=\"5\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M22 20c0-3.37-2-6.5-4-8a5 5 0 0 0-.45-8.3\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "users-round"
  },
  "navigation/mail-unread": {
    "viewBox": "0 0 24 24",
    "content": "<path d=\"M21.2 8.4c.5.38.8.97.8 1.6v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V10a2 2 0 0 1 .8-1.6l8-6a2 2 0 0 1 2.4 0l8 6Z\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"m22 10-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 10\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "mail-open"
  },
  "navigation/outbox": {
    "viewBox": "0 0 24 24",
    "content": "<path d=\"M3.714 3.048a.498.498 0 0 0-.683.627l2.843 7.627a2 2 0 0 1 0 1.396l-2.842 7.627a.498.498 0 0 0 .682.627l18-8.5a.5.5 0 0 0 0-.904z\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M6 12h16\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "send-horizontal"
  },
  "navigation/list": {
    "viewBox": "0 0 24 24",
    "content": "<path d=\"M3 5h.01\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M3 12h.01\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M3 19h.01\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M8 5h13\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M8 12h13\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M8 19h13\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "list"
  },
  "navigation/panel-left": {
    "viewBox": "0 0 24 24",
    "content": "<rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M9 3v18\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "panel-left"
  },
  "navigation/recent": {
    "viewBox": "0 0 24 24",
    "content": "<path d=\"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M3 3v5h5\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M12 7v5l4 2\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "history"
  },
  "navigation/sent": {
    "viewBox": "0 0 24 24",
    "content": "<path d=\"M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"m21.854 2.147-10.94 10.939\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "send"
  },
  "navigation/spam": {
    "viewBox": "0 0 24 24",
    "content": "<path d=\"M12 16h.01\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M12 8v4\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M15.312 2a2 2 0 0 1 1.414.586l4.688 4.688A2 2 0 0 1 22 8.688v6.624a2 2 0 0 1-.586 1.414l-4.688 4.688a2 2 0 0 1-1.414.586H8.688a2 2 0 0 1-1.414-.586l-4.688-4.688A2 2 0 0 1 2 15.312V8.688a2 2 0 0 1 .586-1.414l4.688-4.688A2 2 0 0 1 8.688 2z\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "octagon-alert"
  },
  "navigation/starred": {
    "viewBox": "0 0 24 24",
    "content": "<path d=\"M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "star"
  },
  "object/attachment": {
    "viewBox": "0 0 24 24",
    "content": "<path d=\"m16 6-8.414 8.586a2 2 0 0 0 2.829 2.829l8.414-8.586a4 4 0 1 0-5.657-5.657l-8.379 8.551a6 6 0 1 0 8.485 8.485l8.379-8.551\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "paperclip"
  },
  "object/file": {
    "viewBox": "0 0 24 24",
    "content": "<path d=\"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M14 2v5a1 1 0 0 0 1 1h5\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "file"
  },
  "object/avatar": {
    "viewBox": "0 0 24 24",
    "content": "<path d=\"M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><circle cx=\"12\" cy=\"7\" r=\"4\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "user"
  },
  "object/device": {
    "viewBox": "0 0 24 24",
    "content": "<rect width=\"14\" height=\"20\" x=\"5\" y=\"2\" rx=\"2\" ry=\"2\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M12 18h.01\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "smartphone"
  },
  "status/error": {
    "viewBox": "0 0 24 24",
    "content": "<circle cx=\"12\" cy=\"12\" r=\"10\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"m15 9-6 6\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"m9 9 6 6\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "circle-x"
  },
  "status/danger": {
    "viewBox": "0 0 24 24",
    "content": "<circle cx=\"12\" cy=\"12\" r=\"10\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"m15 9-6 6\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"m9 9 6 6\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "circle-x"
  },
  "status/info": {
    "viewBox": "0 0 24 24",
    "content": "<circle cx=\"12\" cy=\"12\" r=\"10\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M12 16v-4\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M12 8h.01\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "info"
  },
  "status/loading": {
    "viewBox": "0 0 24 24",
    "content": "<path d=\"M21 12a9 9 0 1 1-6.219-8.56\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "loader-circle"
  },
  "status/neutral": {
    "viewBox": "0 0 24 24",
    "content": "<circle cx=\"12\" cy=\"12\" r=\"10\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M8 12h8\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "circle-minus"
  },
  "status/success": {
    "viewBox": "0 0 24 24",
    "content": "<circle cx=\"12\" cy=\"12\" r=\"10\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"m9 12 2 2 4-4\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "circle-check"
  },
  "status/warning": {
    "viewBox": "0 0 24 24",
    "content": "<circle cx=\"12\" cy=\"12\" r=\"10\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><line x1=\"12\" x2=\"12\" y1=\"8\" y2=\"12\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><line x1=\"12\" x2=\"12.01\" y1=\"16\" y2=\"16\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "circle-alert"
  },
  "primary-level/overview": {
    "viewBox": "0 0 24 24",
    "content": "<rect width=\"7\" height=\"7\" x=\"3\" y=\"3\" rx=\"1\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><rect width=\"7\" height=\"7\" x=\"14\" y=\"3\" rx=\"1\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><rect width=\"7\" height=\"7\" x=\"14\" y=\"14\" rx=\"1\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><rect width=\"7\" height=\"7\" x=\"3\" y=\"14\" rx=\"1\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "layout-grid"
  },
  "primary-level/calendar": {
    "viewBox": "0 0 24 24",
    "content": "<path d=\"M8 2v4\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M16 2v4\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><rect width=\"18\" height=\"18\" x=\"3\" y=\"4\" rx=\"2\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M3 10h18\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M8 14h.01\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M12 14h.01\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M16 14h.01\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M8 18h.01\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M12 18h.01\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M16 18h.01\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "calendar-days"
  },
  "primary-level/contacts": {
    "viewBox": "0 0 24 24",
    "content": "<path d=\"M18 21a8 8 0 0 0-16 0\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><circle cx=\"10\" cy=\"8\" r=\"5\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M22 20c0-3.37-2-6.5-4-8a5 5 0 0 0-.45-8.3\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "users-round"
  },
  "primary-level/mail": {
    "viewBox": "0 0 24 24",
    "content": "<path d=\"M21.2 8.4c.5.38.8.97.8 1.6v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V10a2 2 0 0 1 .8-1.6l8-6a2 2 0 0 1 2.4 0l8 6Z\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"m22 10-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 10\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "mail-open"
  },
  "primary-level/settings": {
    "viewBox": "0 0 24 24",
    "content": "<path d=\"M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><circle cx=\"12\" cy=\"12\" r=\"3\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "source": "lucide@1.24.0",
    "name": "settings"
  },
  "choice/check": {
    "viewBox": "0 0 13.9646 13.5884",
    "content": "<path d=\"M6.9995 10.2176C6.99984 10.2282 7 10.2388 7 10.2495C7 10.5225 6.89058 10.77 6.7132 10.9505C6.53174 11.1353 6.27902 11.25 5.9995 11.25C5.9888 11.25 5.97812 11.2498 5.9675 11.2495L1 11.2495C0.44772 11.2495 0 10.8018 0 10.2495C0 9.69722 0.44772 9.2495 1 9.2495L4.9995 9.2495L4.9995 1C4.9995 0.44772 5.44722 0 5.9995 0C6.5518 0 6.9995 0.44772 6.9995 1L6.9995 10.2176Z\" fill=\"rgb(255,255,255)\" fill-rule=\"evenodd\" transform=\"matrix(0.731354,0.681998,-0.681998,0.731354,8.25879,0)\" />\n  <path d=\"M8 10.2495C8 10.2344 7.99983 10.2193 7.9995 10.2044L7.9995 1C7.9995 -0.10458 7.10408 -1 5.9995 -1C4.89494 -1 3.9995 -0.10456 3.9995 1L3.9995 8.2495L1 8.2495C-0.104559 8.2495 -1 9.14494 -1 10.2495C-1 11.3541 -0.10456 12.2495 1 12.2495L5.95432 12.2495C5.96925 12.2498 5.98431 12.25 5.9995 12.25Q6.42018 12.25 6.77761 12.0996Q7.13331 11.95 7.42637 11.6515Q7.71313 11.3597 7.85654 11.0093Q8 10.6588 8 10.2495ZM7 10.2495C7 10.2388 6.99984 10.2282 6.9995 10.2176L6.9995 1C6.9995 0.44772 6.5518 0 5.9995 0C5.44722 0 4.9995 0.44772 4.9995 1L4.9995 9.2495L1 9.2495C0.44772 9.2495 0 9.69722 0 10.2495C0 10.8018 0.44772 11.2495 1 11.2495L5.9675 11.2495C5.97812 11.2498 5.9888 11.25 5.9995 11.25C6.27902 11.25 6.53174 11.1353 6.7132 10.9505C6.89058 10.77 7 10.5225 7 10.2495Z\" fill=\"rgb(0,0,0)\" fill-opacity=\"0.0470588244\" fill-rule=\"evenodd\" transform=\"matrix(0.731354,0.681998,-0.681998,0.731354,8.25879,0)\" />",
    "source": "asset",
    "path": "assets/icons/components/checkbox-check.svg",
    "preservePaint": true
  },
  "window/close": {
    "viewBox": "0 0 24 24",
    "content": "<path d=\"M.75 0H15.5992C16.0192 0 16.3492.33 16.3492.75C16.3492 1.17 16.0192 1.5 15.5992 1.5H.75C.33 1.5 0 1.17 0 .75C0 .33.33 0 .75 0Z\" fill=\"currentColor\" fill-rule=\"evenodd\" transform=\"matrix(.707107 .707107 -.707107 .707107 6.75 5.68896)\"/>\n  <path d=\"M.75 0H15.5992C16.0192 0 16.3492.33 16.3492.75C16.3492 1.17 16.0192 1.5 15.5992 1.5H.75C.33 1.5 0 1.17 0 .75C0 .33.33 0 .75 0Z\" fill=\"currentColor\" fill-rule=\"evenodd\" transform=\"matrix(-.707107 .707107 .707107 .707107 17.25 5.68896)\"/>",
    "source": "asset",
    "path": "assets/icons/titlebar/window-close.svg"
  },
  "window/maximize": {
    "viewBox": "0 0 24 24",
    "content": "<path class=\"tui-window-bracket--tl\" d=\"M5.25 7.33333V10.8C5.25 11.22 5.58 11.55 6 11.55C6.42 11.55 6.75 11.22 6.75 10.8V7.33333C6.75 7.25279 6.76424 7.17815 6.79271 7.1094C6.82119 7.04065 6.8639 6.97781 6.92085 6.92085C6.97781 6.8639 7.04065 6.82119 7.1094 6.79271C7.17815 6.76424 7.25279 6.75 7.33333 6.75H10.8C11.22 6.75 11.55 6.42 11.55 6C11.55 5.58 11.22 5.25 10.8 5.25H7.33333C7.18252 5.25 7.0351 5.26561 6.89106 5.29683C6.76553 5.32404 6.64257 5.36311 6.52218 5.41403C6.40243 5.46467 6.2893 5.5253 6.18279 5.5959C6.06751 5.67231 5.95998 5.76041 5.86019 5.86019C5.76041 5.95998 5.67231 6.06751 5.5959 6.18279C5.5253 6.2893 5.46467 6.40243 5.41403 6.52218C5.36311 6.64257 5.32404 6.76553 5.29683 6.89106C5.26561 7.0351 5.25 7.18252 5.25 7.33333Z\" fill=\"currentColor\" fill-rule=\"evenodd\"/><path class=\"tui-window-bracket--br\" d=\"M18.75 13.2C18.75 12.78 18.42 12.45 18 12.45C17.58 12.45 17.25 12.78 17.25 13.2V16.6667C17.25 16.7472 17.2358 16.8219 17.2073 16.8906C17.1788 16.9593 17.1361 17.0222 17.0791 17.0791C17.0222 17.1361 16.9593 17.1788 16.8906 17.2073C16.8219 17.2358 16.7472 17.25 16.6667 17.25H13.2C12.78 17.25 12.45 17.58 12.45 18C12.45 18.42 12.78 18.75 13.2 18.75H16.6667C16.8175 18.75 16.9649 18.7344 17.1089 18.7032C17.2344 18.676 17.3574 18.6369 17.4778 18.586C17.7272 18.4805 17.9478 18.3318 18.1398 18.1398C18.3318 17.9478 18.4805 17.7272 18.586 17.4778C18.6953 17.2193 18.75 16.9489 18.75 16.6667V13.2Z\" fill=\"currentColor\" fill-rule=\"evenodd\"/>",
    "source": "asset",
    "path": "assets/icons/titlebar/window-maximize.svg"
  },
  "window/minimize": {
    "viewBox": "0 0 24 24",
    "content": "<path d=\"M5.25 11.25H18.75C19.17 11.25 19.5 11.58 19.5 12C19.5 12.42 19.17 12.75 18.75 12.75H5.25C4.83 12.75 4.5 12.42 4.5 12C4.5 11.58 4.83 11.25 5.25 11.25Z\" fill=\"currentColor\" fill-rule=\"evenodd\"/>",
    "source": "asset",
    "path": "assets/icons/titlebar/window-minimize.svg"
  }
};
const flatAliasAliases = Object.freeze({"action-add":"action/add","action-archive":"action/archive","action-check":"action/check","action-close":"action/close","action-copy":"action/copy","action-delete":"action/delete","action-download":"action/download","action-filter":"action/filter","action-forward":"action/forward","action-mark-important":"action/mark-important","action-mark-unread":"action/mark-unread","action-more":"action/more","action-multi-select":"action/multi-select","action-refresh":"action/refresh","action-reply":"action/reply","action-reply-all":"action/reply-all","action-rename":"action/rename","action-save":"action/save","action-settings":"action/settings","action-sort-ascending":"action/sort-ascending","field-search":"field/search","field-date":"field/date","field-calendar":"field/calendar","field-time":"field/time","field-clock":"field/clock","navigation-archive":"navigation/archive","navigation-back":"navigation/back","navigation-chevron-down":"navigation/chevron-down","navigation-chevron-right":"navigation/chevron-right","navigation-chevron-up":"navigation/chevron-up","navigation-deleted":"navigation/deleted","navigation-drafts":"navigation/drafts","navigation-forward":"navigation/forward","navigation-grid":"navigation/grid","navigation-inbox":"navigation/inbox","navigation-contacts":"navigation/contacts","navigation-mail-unread":"navigation/mail-unread","navigation-outbox":"navigation/outbox","navigation-list":"navigation/list","navigation-panel-left":"navigation/panel-left","navigation-recent":"navigation/recent","navigation-sent":"navigation/sent","navigation-spam":"navigation/spam","navigation-starred":"navigation/starred","object-attachment":"object/attachment","object-file":"object/file","object-avatar":"object/avatar","object-device":"object/device","status-error":"status/error","status-danger":"status/danger","status-info":"status/info","status-loading":"status/loading","status-neutral":"status/neutral","status-success":"status/success","status-warning":"status/warning","primary-level-overview":"primary-level/overview","primary-level-calendar":"primary-level/calendar","primary-level-contacts":"primary-level/contacts","primary-level-mail":"primary-level/mail","primary-level-settings":"primary-level/settings","choice-check":"choice/check","window-close":"window/close","window-maximize":"window/maximize","window-minimize":"window/minimize"});
const compatibilityAliases = Object.freeze({"disclosure-down":"navigation/chevron-down","disclosure-right":"navigation/chevron-right","disclosure-up":"navigation/chevron-up","window-minimize":"window/minimize","window-maximize":"window/maximize","window-close":"window/close","close":"action/close","trash":"action/delete","document":"object/file","download":"action/download","refresh":"action/refresh","add":"action/add","settings":"action/settings","search":"field/search","more":"action/more","grid":"navigation/grid","history":"navigation/recent","user":"object/avatar","panel-left":"navigation/panel-left","device":"object/device","calendar":"field/calendar","clock":"field/clock","info":"status/info","success":"status/success","warning":"status/warning","danger":"status/danger","neutral":"status/neutral","sync":"action/refresh"});
const sourceNameAliases = Object.freeze({"plus":"action/add","archive":"navigation/archive","circle-check":"status/success","x":"action/close","copy":"action/copy","trash-2":"navigation/deleted","download":"action/download","list-filter":"action/filter","forward":"action/forward","flag":"action/mark-important","mail-open":"primary-level/mail","ellipsis":"action/more","list-check":"action/multi-select","refresh-cw":"action/refresh","reply":"action/reply","reply-all":"action/reply-all","pencil-line":"action/rename","save":"action/save","settings":"primary-level/settings","list-sort-ascending":"action/sort-ascending","search":"field/search","calendar-days":"primary-level/calendar","clock-3":"field/clock","arrow-left":"navigation/back","chevron-down":"navigation/chevron-down","chevron-right":"navigation/chevron-right","chevron-up":"navigation/chevron-up","file-pen-line":"navigation/drafts","arrow-right":"navigation/forward","layout-grid":"primary-level/overview","inbox":"navigation/inbox","users-round":"primary-level/contacts","send-horizontal":"navigation/outbox","list":"navigation/list","panel-left":"navigation/panel-left","history":"navigation/recent","send":"navigation/sent","octagon-alert":"navigation/spam","star":"navigation/starred","paperclip":"object/attachment","file":"object/file","user":"object/avatar","smartphone":"object/device","circle-x":"status/danger","info":"status/info","loader-circle":"status/loading","circle-minus":"status/neutral","circle-alert":"status/warning"});
const semanticSuffixAliases = Object.freeze({"add":"action/add","copy":"action/copy","delete":"action/delete","download":"action/download","filter":"action/filter","mark-important":"action/mark-important","mark-unread":"action/mark-unread","more":"action/more","multi-select":"action/multi-select","refresh":"action/refresh","reply":"action/reply","reply-all":"action/reply-all","rename":"action/rename","save":"action/save","sort-ascending":"action/sort-ascending","search":"field/search","date":"field/date","time":"field/time","clock":"field/clock","back":"navigation/back","chevron-down":"navigation/chevron-down","chevron-right":"navigation/chevron-right","chevron-up":"navigation/chevron-up","deleted":"navigation/deleted","drafts":"navigation/drafts","grid":"navigation/grid","inbox":"navigation/inbox","mail-unread":"navigation/mail-unread","outbox":"navigation/outbox","list":"navigation/list","panel-left":"navigation/panel-left","recent":"navigation/recent","sent":"navigation/sent","spam":"navigation/spam","starred":"navigation/starred","attachment":"object/attachment","file":"object/file","avatar":"object/avatar","device":"object/device","error":"status/error","danger":"status/danger","info":"status/info","loading":"status/loading","neutral":"status/neutral","success":"status/success","warning":"status/warning","overview":"primary-level/overview","mail":"primary-level/mail","maximize":"window/maximize","minimize":"window/minimize"});
const unresolvedIconDefinition = Object.freeze({ viewBox: "0 0 24 24", content: "<circle cx=\"12\" cy=\"12\" r=\"9\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M12 8v5\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M12 16h.01\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>", source: "unresolved-fallback", name: "unresolved", manualFallback: true });
const iconSizes = Object.freeze({16: 16, 20: 20, 24: 24});
const iconStrokeWidths = Object.freeze({16: 1, 20: 1.25, 24: 1.5});
const escapeAttribute = (value) => String(value).replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const normalizeLookup = (value) => String(value ?? "").trim().replace(/^lucide(?::|\/)/i, "").replace(/([a-z])([A-Z])/g, "$1-$2").replace(/[\s_]+/g, "-").toLowerCase();
function resolveIcon(name) {
  const requestedAlias = String(name ?? "").trim();
  const exact = iconDefinitions[requestedAlias];
  if (exact) return { ...exact, resolvedAlias: requestedAlias, resolution: "canonical", requestedAlias };
  const normalized = normalizeLookup(requestedAlias);
  const flatAlias = flatAliasAliases[normalized];
  if (flatAlias && iconDefinitions[flatAlias]) return { ...iconDefinitions[flatAlias], resolvedAlias: flatAlias, resolution: "flat-alias", requestedAlias };
  const compatibilityAlias = compatibilityAliases[normalized];
  if (compatibilityAlias && iconDefinitions[compatibilityAlias]) return { ...iconDefinitions[compatibilityAlias], resolvedAlias: compatibilityAlias, resolution: "compatibility-alias", requestedAlias };
  const sourceAlias = sourceNameAliases[normalized];
  if (sourceAlias && iconDefinitions[sourceAlias]) return { ...iconDefinitions[sourceAlias], resolvedAlias: sourceAlias, resolution: "source-name", requestedAlias };
  const suffixAlias = semanticSuffixAliases[normalized.split("/").at(-1)];
  if (suffixAlias && iconDefinitions[suffixAlias]) return { ...iconDefinitions[suffixAlias], resolvedAlias: suffixAlias, resolution: "semantic-suffix", requestedAlias };
  return { ...unresolvedIconDefinition, resolvedAlias: null, resolution: "unresolved-fallback", requestedAlias };
}
let projectIconAssets = {};

function setProjectIconAssets(assets) {
  projectIconAssets = assets;
}

function iconMarkup(name, { size = 20, decorative = true, ariaLabel = "", iconStyle = "regular" } = {}) {
  if (!["regular", "solid"].includes(iconStyle)) throw new Error(`Unsupported icon style: ${iconStyle}`);
  if (![16, 20, 24].includes(Number(size))) throw new Error(`Unsupported icon display size: ${size}`);
  const definition = resolveIcon(name);
  const label = decorative ? " aria-hidden=\"true\"" : ` role=\"img\" aria-label=\"${String(ariaLabel).replaceAll("\"", "&quot;")}\"`;
  const pair = Object.hasOwn(projectIconAssets, definition.resolvedAlias) && projectIconAssets[definition.resolvedAlias];
  const source = pair ? "harmonyos-iconplus" : definition.source;
  const viewBox = pair ? "0 0 24 24" : definition.viewBox;
  const content = pair
    ? pair.map((url, index) => `<image class="tui-icon-theme-${index === 0 ? 'light' : 'dark'}" width="24" height="24" href="${escapeAttribute(url)}"/>`).join("")
    : definition.content;
  return `<svg class=\"tui-icon tui-icon--${iconStyle}\" viewBox=\"${viewBox}\" width=\"${size}\" height=\"${size}\" data-icon-alias=\"${name}\" data-icon-size=\"${size}\" data-display-size-token=\"size/${size}\" data-icon-kind=\"${iconStyle}\" data-icon-source=\"${source}\"${label}>${content}</svg>`;
}

__exports["iconDefinitions"] = iconDefinitions;
__exports["iconSizes"] = iconSizes;
__exports["iconStrokeWidths"] = iconStrokeWidths;
},
11:(__exports,__require)=>{
const attrs = (id, logicalName, variant = "default", state = "default", extra = "") =>
  `data-component="${id}" data-renderer-key="${id}" data-logical-component="${logicalName}" data-variant="${variant}" data-state="${state}" data-framework="html"${extra}`;

__exports["attrs"] = attrs;
},
12:(__exports,__require)=>{
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(13); const renderInputTagChip = __imp1["renderInputTagChip"];
const __imp2 = __require(6); const escapeHtml = __imp2["escapeHtml"];
const __imp3 = __require(11); const attrs = __imp3["attrs"];
const __imp4 = __require(9); const icon = __imp4["icon"];
const __imp5 = __require(7); const renderButton = __imp5["renderButton"];
const __imp6 = __require(14); const selectState = __imp6["selectState"];
const __imp7 = __require(15); const DEFAULT_CONTACT_MENU_ITEMS = __imp7["DEFAULT_CONTACT_MENU_ITEMS"]; const DEFAULT_CONTACT_FOOTER_ITEMS = __imp7["DEFAULT_CONTACT_FOOTER_ITEMS"]; const renderContactMenuContent = __imp7["renderContactMenuContent"];

let nextInputTagEntryId = 0;
let nextInputUnderlineId = 0;

const renderTrailingSelect = (trailingSelect, fallbackId) => {
  if (!trailingSelect) return "";
  if (typeof trailingSelect === "string") {
    return `<div class="tui-input-underline__trailing" data-slot="trailing">${trailingSelect}</div>`;
  }
  const selectMarkup = selectState({
    id: trailingSelect.id ?? `${fallbackId}-trailing-select`,
    size: "small",
    surface: "gray",
    label: "",
    showLabel: false,
    ...trailingSelect
  });
  return `<div class="tui-input-underline__trailing" data-slot="trailing">${selectMarkup}</div>`;
};

const inputUnderlineState = ({
  surface = "white",
  state = "default",
  label = "文本",
  showLabel = false,
  placeholder = "请输入内容",
  disabled = false,
  value = "",
  trailingSelect = null,
  id
} = {}) => {
  const resolvedState = disabled ? "disabled" : state;
  const inputId = id ?? `tui-input-underline-${++nextInputUnderlineId}`;
  const labelId = `${inputId}-label`;
  const valueAttr = value ? ` value="${escapeHtml(value)}"` : "";
  const labelA11yAttr = showLabel ? `aria-labelledby="${escapeHtml(labelId)}"` : `aria-label="${escapeHtml(label || placeholder)}"`;
  const labelMarkup = showLabel
    ? `<label class="tui-input-underline__label" id="${escapeHtml(labelId)}" for="${escapeHtml(inputId)}" data-slot="label" data-typography-role="body-l">${escapeHtml(label)}</label>`
    : "";
  const trailingMarkup = renderTrailingSelect(trailingSelect, inputId);
  const componentAttrs = attrs(
    "input",
    "Input/White Surface/Default",
    "underline",
    resolvedState,
    ` data-surface="${escapeHtml(surface)}"`
  );
  return [
    `<div class="tui-component tui-input tui-input--underline" ${componentAttrs}>`,
    labelMarkup,
    `<div class="tui-input-underline__editor">`,
    `<input id="${escapeHtml(inputId)}" class="tui-input-underline__input" data-slot="value" data-typography-role="body-l" type="text" placeholder="${escapeHtml(placeholder)}" ${labelA11yAttr}${valueAttr}${disabled ? " disabled" : ""}${state === "error" ? " aria-invalid=\"true\"" : ""} />`,
    trailingMarkup,
    `</div></div>`
  ].join("");
};

const inputTagEntryState = ({
  surface = "white",
  state = "default",
  label = "成员",
  showLabel = false,
  placeholder = "输入姓名、工号或邮箱",
  disabled = false,
  value = "",
  options = [],
  contacts,
  contactMenuTitle = "最近联系人",
  footerItems = DEFAULT_CONTACT_FOOTER_ITEMS,
  trailingSelect = null,
  tags = [],
  id
} = {}) => {
  const resolvedState = disabled ? "disabled" : state;
  const inputId = id ?? `tui-input-tag-entry-${++nextInputTagEntryId}`;
  const labelId = `${inputId}-label`;
  const listboxId = `${inputId}-suggestions`;
  const normalizedOptions = Array.isArray(options)
    ? options.filter((option) => option !== null && option !== undefined && String(typeof option === "string" ? option : option?.name ?? option?.label ?? "").trim())
    : [];
  const resolvedContacts = Array.isArray(contacts)
    ? contacts
    : normalizedOptions.length > 0
      ? normalizedOptions
      : DEFAULT_CONTACT_MENU_ITEMS;
  const selectedTags = Array.isArray(tags) ? tags.map(String) : [];
  const chips = selectedTags.map(renderInputTagChip).join("");
  const optionsMarkup = renderContactMenuContent({
    title: contactMenuTitle,
    contacts: resolvedContacts,
    footerItems,
    itemRole: "option",
    selectable: true,
    optionIdPrefix: `${listboxId}-option`,
    removable: true
  });
  const valueAttr = value ? ` value="${escapeHtml(value)}"` : "";
  const labelA11yAttr = showLabel ? `aria-labelledby="${escapeHtml(labelId)}"` : `aria-label="${escapeHtml(label)}"`;
  const labelMarkup = showLabel
    ? `<label class="tui-input-tag-entry__label" id="${escapeHtml(labelId)}" for="${escapeHtml(inputId)}" data-slot="label" data-typography-role="body-l">${escapeHtml(label)}</label>`
    : "";
  const contactsButtonMarkup = `<span class="tui-input-tag-entry__contacts" data-action="open-contacts">${renderButton({ mode: "icon", variant: "ghost", size: "standard", icon: "navigation/contacts", label: "从通讯录选择", disabled })}</span>`;
  const trailingMarkup = renderTrailingSelect(trailingSelect, inputId);
  const componentAttrs = attrs(
    "input",
    "Input/Tag Entry/Default",
    "tag-entry",
    resolvedState,
    ` data-surface="${escapeHtml(surface)}" data-input-tag-entry`
  );
  return [
    `<div class="tui-component tui-input tui-input--tag-entry" ${componentAttrs} role="group" ${labelA11yAttr}>`,
    labelMarkup,
    `<div class="tui-input-tag-entry__editor">`,
    `<div class="tui-input-tag-entry__tags" data-slot="tags" role="list" aria-label="${escapeHtml(label)}已选">${chips}</div>`,
    `<input id="${escapeHtml(inputId)}" class="tui-input-tag-entry__input" data-slot="value" data-typography-role="body-l" type="text" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="${escapeHtml(listboxId)}" ${labelA11yAttr} autocomplete="off" placeholder="${escapeHtml(placeholder)}"${valueAttr}${disabled ? " disabled" : ""} />`,
    contactsButtonMarkup,
    trailingMarkup,
    `<div id="${escapeHtml(listboxId)}" class="tui-advanced-menu__panel tui-advanced-menu__panel--contact tui-input-tag-entry__menu" role="listbox" aria-label="${escapeHtml(label)}建议" hidden>${optionsMarkup}<div class="tui-input-tag-entry__empty" data-empty-state hidden>无匹配项</div></div>`,
    `</div></div>`
  ].join("");
};

const inputState = ({ surface = "white", state = "default", placeholder = "项目名称", disabled = false, value = "", variant = "default", ...options } = {}) => {
  if (variant === "tag-entry" || variant === "underline-people") {
    return inputTagEntryState({ surface, state, placeholder: options.placeholder ?? placeholder, disabled, value, ...options });
  }
  if (variant === "underline" || variant === "underline-text") {
    return inputUnderlineState({ surface, state, placeholder: options.placeholder ?? placeholder, disabled, value, ...options });
  }
  const resolvedState = disabled ? "disabled" : state;
  // Surface describes the host context; the logical component stays the same.
  const logicalName = "Input/White Surface/Default";
  const valueAttr = value ? ` value="${escapeHtml(value)}"` : "";
  return `<label class="tui-component tui-input" ${attrs("input", logicalName, "default", resolvedState, ` data-surface="${surface}"`)}><input data-slot="value" data-typography-role="body-l" type="text" placeholder="${escapeHtml(placeholder)}" aria-label="${escapeHtml(placeholder)}"${valueAttr}${disabled ? " disabled" : ""}${state === "error" ? " aria-invalid=\"true\"" : ""} /></label>`;
};

const componentId = "input";
const renderer = (options = {}) => inputState(options);
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["inputUnderlineState"] = inputUnderlineState;
__exports["inputTagEntryState"] = inputTagEntryState;
__exports["inputState"] = inputState;
__exports["componentId"] = componentId;
__exports["render"] = render;
},
13:(__exports,__require)=>{
const __imp0 = __require(6); const escapeHtml = __imp0["escapeHtml"];
const __imp1 = __require(9); const icon = __imp1["icon"];

const renderInputTagChip = (label) => `<span class="tui-component tui-chip tui-input-tag-entry__chip" data-component="chips" data-logical-component="Chips/Default" data-variant="text-only-closable" data-state="default" data-framework="html" data-tag-value="${escapeHtml(label)}"><span class="tui-chip__leading" data-slot="leading"></span><span class="tui-chip__label" data-slot="label" data-typography-role="body-m">${escapeHtml(label)}</span><button class="tui-chip__close" data-slot="close" data-remove-tag type="button" aria-label="移除 ${escapeHtml(label)}">${icon("action/close", "", { size: 16 })}</button></span>`;

__exports["renderInputTagChip"] = renderInputTagChip;
},
14:(__exports,__require)=>{
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(11); const attrs = __imp1["attrs"];
const __imp2 = __require(6); const escapeHtml = __imp2["escapeHtml"];
const __imp3 = __require(9); const icon = __imp3["icon"];
const __imp4 = __require(15); const menu = __imp4["menu"];

const menuItems = ["进行中", "已完成", "已归档"];

const selectState = ({ id = "select", label = "状态", showLabel = true, value, items, options, size = "standard", open = false, disabled = false, surface = "white" } = {}) => {
  const resolvedSize = size === "small" ? "small" : "standard";
  const resolvedItems = Array.isArray(items) && items.length ? items : Array.isArray(options) && options.length ? options : menuItems;
  const firstLabel = typeof resolvedItems[0] === "string" ? resolvedItems[0] : resolvedItems[0]?.label;
  const resolvedValue = value ?? firstLabel ?? "进行中";
  const optionRole = resolvedSize === "small" ? "body-m" : "body-l";
  const labelMarkup = showLabel && label ? `<span data-slot="label" data-typography-role="body-m">${escapeHtml(label)}</span>` : "";
  const orderedItems = [
    resolvedItems.find((item) => (typeof item === "string" ? item : item?.label) === resolvedValue) ?? resolvedValue,
    ...resolvedItems.filter((item) => (typeof item === "string" ? item : item?.label) !== resolvedValue)
  ];
  const menuPanel = `<div class="tui-select__menu tui-advanced-menu__panel" role="listbox" hidden>${menu(orderedItems, { selectedValue: resolvedValue, itemRole: "option", typographyRole: optionRole, selectable: true })}</div>`;
  return `<div class="tui-component tui-select" ${attrs(id, `${id === "combobox" ? "Combobox" : "Select"}/Default`, "default", disabled ? "disabled" : "default", ` data-surface="${surface}" data-size="${resolvedSize}"`)}>${labelMarkup}<button class="tui-select__trigger" type="button" role="${id === "combobox" ? "combobox" : "button"}" aria-haspopup="listbox" aria-expanded="${open}"${disabled ? " disabled" : ""}><span data-slot="value" data-typography-role="body-m">${escapeHtml(resolvedValue)}</span>${icon("navigation/chevron-down", "", { size: 16 })}</button>${menuPanel}</div>`;
};

const componentId = "select";
const renderer = (options = {}) => selectState(options);
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["menuItems"] = menuItems;
__exports["selectState"] = selectState;
__exports["componentId"] = componentId;
__exports["render"] = render;
},
15:(__exports,__require)=>{
const __imp0 = __require(16); const icon = __imp0["icon"];
const __imp1 = __require(6); const escapeHtml = __imp1["escapeHtml"];
const __imp2 = __require(17); const avatarState = __imp2["avatarState"];

const DEFAULT_CONTACT_MENU_ITEMS = [
  { name: "林娜", initials: "L", employeeId: "00124812", department: "终端设计部", email: "linna@company.com", external: false },
  { name: "王昊", initials: "W", employeeId: "00239105", department: "基础平台部", email: "wanghao@company.com", external: false },
  { name: "陈佳", initials: "C", employeeId: "00315208", department: "云服务研发部", email: "chenjia@company.com", external: false },
  { name: "周明", initials: "Z", employeeId: "EXT-0819", department: "外部合作方", email: "zhouming@partner.example", external: true }
];

const DEFAULT_CONTACT_FOOTER_ITEMS = [
  { label: "从通讯录选择", icon: "navigation/contacts" }
];

const normalizeContactItem = (item) => {
  if (typeof item === "string") {
    const label = item.trim();
    const matched = DEFAULT_CONTACT_MENU_ITEMS.find((entry) => entry.name === label);
    if (matched) return matched;
    return {
      name: label,
      initials: (Array.from(label)[0] || "联").toUpperCase(),
      employeeId: "",
      department: "",
      email: "",
      external: false
    };
  }
  const name = String(item?.name ?? item?.label ?? "").trim();
  const email = String(item?.email ?? "").trim();
  const initials = item?.initials ? String(item.initials).toUpperCase() : undefined;
  return {
    name,
    initials,
    employeeId: String(item?.employeeId ?? "").trim(),
    department: String(item?.department ?? "").trim(),
    email,
    external: Boolean(item?.external || item?.type === "external" || item?.tone === "green" || item?.tone === "success")
  };
};

const renderContactMenuContent = ({
  title = "最近联系人",
  showTitle = true,
  contacts = DEFAULT_CONTACT_MENU_ITEMS,
  footerItems = DEFAULT_CONTACT_FOOTER_ITEMS,
  itemRole = "option",
  selectable = true,
  selectedValue = "",
  optionIdPrefix = "",
  removable = false
} = {}) => {
  const normalizedContacts = (Array.isArray(contacts) ? contacts : [])
    .map(normalizeContactItem)
    .filter((entry) => entry.name);
  const titleMarkup = showTitle && title
    ? `<div class="tui-advanced-menu__section-title" data-contact-section-title data-typography-role="body-s">${escapeHtml(title)}</div>`
    : "";
  const contactItemsMarkup = normalizedContacts.map((entry, index) => {
    const isSelected = String(entry.name) === String(selectedValue);
    const primaryText = entry.employeeId ? `${entry.name} ${entry.employeeId}` : entry.name;
    const searchText = [entry.name, entry.employeeId, entry.department, entry.email].filter(Boolean).join(" ");
    const idAttr = optionIdPrefix ? ` id="${escapeHtml(optionIdPrefix)}-${index + 1}"` : "";
    const selectAttrs = selectable ? ` data-value="${escapeHtml(entry.name)}"` : "";
    const departmentMarkup = entry.department
      ? `<span class="tui-advanced-menu__contact-secondary tui-advanced-menu__contact-department" data-typography-role="body-s">${escapeHtml(entry.department)}</span>`
      : "";
    const emailMarkup = entry.email
      ? `<span class="tui-advanced-menu__contact-secondary tui-advanced-menu__contact-email" data-typography-role="body-s">${escapeHtml(entry.email)}</span>`
      : "";
    const avatarTone = entry.external ? "green" : "brand";
    const buttonMarkup = `<button${idAttr} type="button" role="${escapeHtml(itemRole)}" class="tui-advanced-menu__item tui-advanced-menu__item--contact" aria-selected="${isSelected}" data-option-value="${escapeHtml(entry.name)}" data-search-text="${escapeHtml(searchText)}"${selectAttrs}>${avatarState({ initials: entry.initials, name: entry.name, email: entry.email, size: 40, tone: avatarTone })}<span class="tui-advanced-menu__contact-copy"><span class="tui-advanced-menu__contact-primary" data-typography-role="subtitle-m">${escapeHtml(primaryText)}</span>${departmentMarkup}${emailMarkup}</span></button>`;
    if (!removable) return buttonMarkup;
    return `<div class="tui-advanced-menu__contact-row" data-contact-row data-option-value="${escapeHtml(entry.name)}">${buttonMarkup}<button type="button" class="tui-advanced-menu__contact-remove" data-remove-recent-contact data-contact-value="${escapeHtml(entry.name)}" aria-label="删除最近联系人 ${escapeHtml(entry.name)}">${icon("action/close", 16)}</button></div>`;
  }).join("");
  const resolvedFooterItems = Array.isArray(footerItems) ? footerItems : [];
  const footerMarkup = resolvedFooterItems.length
    ? `<div class="tui-advanced-menu__contact-footer" data-contact-footer><div class="tui-advanced-menu__divider" data-contact-divider role="separator"></div>${menu(resolvedFooterItems, { itemRole: "menuitem", selectable: false })}</div>`
    : "";
  return `${titleMarkup}<div class="tui-advanced-menu__contact-list" data-contact-list>${contactItemsMarkup}</div>${footerMarkup}`;
};

const menu = (items, { scopeOptions = false, selectedValue = "", itemRole = "menuitem", typographyRole = "body-l", selectable = false } = {}) => items.map((item) => {
  const entry = typeof item === "string" ? { label: item } : item;
  const isSelected = String(entry.label) === String(selectedValue);
  const leading = entry.icon
    ? `<span class="tui-advanced-menu__item-leading" data-slot="leading">${icon(entry.icon, 20)}</span>`
    : "";
  const trailing = entry.hasSubmenu
    ? `<span class="tui-advanced-menu__item-trailing" data-slot="trailing">${icon("navigation/chevron-right", 16)}</span>`
    : "";
  const submenu = entry.hasSubmenu && Array.isArray(entry.submenu)
    ? `<div class="tui-advanced-menu__submenu" role="menu" aria-label="${escapeHtml(entry.label)}" hidden>${menu(entry.submenu, { scopeOptions, selectedValue, itemRole, typographyRole, selectable })}</div>`
    : "";
  const scopeOption = scopeOptions ? ` data-scope-option="${escapeHtml(entry.label)}" aria-selected="${isSelected}"` : "";
  const selectAttrs = selectable ? ` data-value="${escapeHtml(entry.label)}" aria-selected="${isSelected}"` : "";
  return `<div class="tui-advanced-menu__item-wrap${entry.hasSubmenu ? " has-submenu" : ""}"><button type="button" role="${escapeHtml(itemRole)}" class="tui-advanced-menu__item${entry.hasSubmenu ? " has-submenu" : ""}" data-typography-role="${escapeHtml(typographyRole)}"${entry.hasSubmenu ? " aria-haspopup=\"menu\" aria-expanded=\"false\"" : ""}${scopeOption}${selectAttrs}>${leading}<span data-slot="label">${escapeHtml(entry.label)}</span>${trailing}</button>${submenu}</div>`;
}).join("");

__exports["DEFAULT_CONTACT_MENU_ITEMS"] = DEFAULT_CONTACT_MENU_ITEMS;
__exports["DEFAULT_CONTACT_FOOTER_ITEMS"] = DEFAULT_CONTACT_FOOTER_ITEMS;
__exports["renderContactMenuContent"] = renderContactMenuContent;
__exports["menu"] = menu;
},
16:(__exports,__require)=>{
const __imp0 = __require(10); const iconMarkup = __imp0["iconMarkup"];

const icon = (name, size = 20, kind = "auto") => iconMarkup(name, { size, kind });

__exports["icon"] = icon;
},
17:(__exports,__require)=>{
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(11); const attrs = __imp1["attrs"];
const __imp2 = __require(6); const escapeHtml = __imp2["escapeHtml"];

const getAvatarInitial = (name, email = "") => {
  const trimmedName = String(name ?? "").trim();
  const firstNameChar = trimmedName ? Array.from(trimmedName)[0] : "";
  if (/^[A-Za-z]$/.test(firstNameChar)) return firstNameChar.toUpperCase();
  const trimmedEmail = String(email ?? "").trim();
  const firstEmailChar = trimmedEmail ? Array.from(trimmedEmail)[0] : "";
  if (/^[A-Za-z]$/.test(firstEmailChar)) return firstEmailChar.toUpperCase();
  return firstNameChar ? firstNameChar.toUpperCase() : "H";
};

const avatarState = ({ initials, name = "HarmonyOS", email = "", size = 40, tone = "brand" } = {}) => {
  const resolvedSize = Number(size) === 32 ? 32 : 40;
  const resolvedTone = tone === "green" || tone === "success"
    ? "green"
    : tone === "neutral" || tone === "gray"
      ? "neutral"
      : "brand";
  const typographyRole = resolvedSize === 40 ? "title-s" : "body-s";
  const resolvedInitials = initials ?? getAvatarInitial(name, email);
  return `<div class="tui-component tui-avatar" ${attrs("avatar", `Avatar/${resolvedSize}/Fallback`, `size-${resolvedSize}`, "default", ` data-size="${resolvedSize}" data-tone="${resolvedTone}"`)} aria-label="${escapeHtml(name)}" data-typography-role="${typographyRole}">${escapeHtml(resolvedInitials)}</div>`;
};

const componentId = "avatar";
const renderer = (options = {}) => avatarState(options);
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["avatarState"] = avatarState;
__exports["componentId"] = componentId;
__exports["render"] = render;
},
18:(__exports,__require)=>{
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(6); const escapeHtml = __imp1["escapeHtml"];
const __imp2 = __require(19); const dropdownMenu = __imp2["dropdownMenu"];
const __imp3 = __require(11); const attrs = __imp3["attrs"];
const __imp4 = __require(9); const icon = __imp4["icon"];

const searchSupportedStates = new Set(["default", "focus", "typing", "filled", "hover-left", "hover-right", "pressed-left", "pressed-right", "disabled"]);

const searchState = ({ surface = "white", state = "default", placeholder = "搜索项目", disabled = false, value = "", advancedSearch = false, advancedSearchLabel = "高级", scope, defaultScope, scopeOptions = [], scopeLabel = "搜索范围" } = {}) => {
  const requestedState = searchSupportedStates.has(state) ? state : "default";
  const isDisabled = disabled || requestedState === "disabled";
  const resolvedState = isDisabled ? "disabled" : requestedState !== "default" ? requestedState : value ? "filled" : "default";
  const valueAttr = value ? ` value="${escapeHtml(value)}"` : "";
  const options = Array.isArray(scopeOptions) ? scopeOptions.filter(Boolean) : [];
  const scoped = options.length > 0;
  const selectedScope = scope ?? defaultScope ?? options[0] ?? "";
  const scopeSelector = scoped ? dropdownMenu({ label: scopeLabel, value: selectedScope, items: options, className: "tui-search__scope", slotName: "scope-selector", ariaLabel: scopeLabel, disabled: isDisabled, hideLabel: true, compact: true, scopeOptions: true }) : "";
  const variant = scoped ? advancedSearch ? "scoped-advanced-search" : "scoped-search" : advancedSearch ? "advanced-search" : "default";
  const logicalName = scoped ? "Search/Scoped/Default" : "Search/White Surface/Default";
  return `<div class="tui-component tui-search" role="search" ${attrs("search", logicalName, variant, resolvedState, ` data-surface="${surface}"`)}>${scopeSelector}<span class="tui-search__input-region" data-search-input-region><span data-slot="leading">${icon("field/search", "", { size: 16 })}</span><input data-slot="value" data-typography-role="body-l" type="search" placeholder="${escapeHtml(placeholder)}" aria-label="${escapeHtml(placeholder)}"${valueAttr}${isDisabled ? " disabled" : ""} /><button class="tui-icon-button" data-slot="clear" type="button" aria-label="清除"${isDisabled ? " disabled" : ""}${value ? "" : " hidden"}>${icon("action/close", "", { size: 16 })}</button>${advancedSearch ? `<button class="tui-component tui-button tui-button--ghost tui-search__advanced" data-component="button" data-logical-component="Button/Ghost/Default" data-variant="ghost" data-state="${resolvedState}" data-framework="html" data-mode="text" data-size="small" data-slot="advanced-search" type="button" aria-label="${escapeHtml(advancedSearchLabel)}" aria-haspopup="dialog"${isDisabled ? " disabled" : ""}><span data-slot="label" data-typography-role="body-m">${escapeHtml(advancedSearchLabel)}</span></button>` : ""}</span></div>`;
};

const componentId = "search";
const renderer = (options = {}) => searchState(options);
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["searchSupportedStates"] = searchSupportedStates;
__exports["searchState"] = searchState;
__exports["componentId"] = componentId;
__exports["render"] = render;
},
19:(__exports,__require)=>{
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(11); const attrs = __imp1["attrs"];
const __imp2 = __require(6); const escapeHtml = __imp2["escapeHtml"];
const __imp3 = __require(15); const menu = __imp3["menu"]; const renderContactMenuContent = __imp3["renderContactMenuContent"];
const __imp4 = __require(20); const menuComponent = __imp4["menuComponent"];

const renderDropdownMenuPanel = ({
  items = ["新建", "导入", "导出"],
  selectedValue = "",
  className = "",
  variant = "default",
  title,
  showTitle = true,
  contacts,
  footerItems
} = {}) => {
  const isContact = variant === "contact" || variant === "contacts";
  const classes = [
    "tui-component",
    "tui-advanced-menu__panel",
    "is-static-panel",
    isContact ? "tui-advanced-menu__panel--contact" : "",
    className
  ].filter(Boolean).join(" ");
  const content = isContact
    ? renderContactMenuContent({
        title,
        showTitle,
        contacts,
        footerItems,
        itemRole: "menuitem",
        selectable: false,
        selectedValue
      })
    : menu(items, { selectedValue });
  return `<div class="${escapeHtml(classes)}" ${attrs("dropdown-menu", "Dropdown Menu/Default", "default", "open")} role="menu">${content}</div>`;
};

const dropdownMenu = ({ label = "操作菜单", value = "新建、导入、导出", items = ["新建", "导入", "导出"], panelOnly = false, variant = "default", ...options } = {}) =>
  panelOnly
    ? renderDropdownMenuPanel({
        items,
        selectedValue: options.selectedValue ?? "",
        className: options.className ?? "",
        variant,
        title: options.title,
        showTitle: options.showTitle ?? true,
        contacts: options.contacts,
        footerItems: options.footerItems
      })
    : menuComponent("dropdown-menu", "Dropdown Menu/Default", label, value, items, options);

const componentId = "dropdown-menu";
const renderer = dropdownMenu;
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["renderDropdownMenuPanel"] = renderDropdownMenuPanel;
__exports["dropdownMenu"] = dropdownMenu;
__exports["componentId"] = componentId;
__exports["render"] = render;
},
20:(__exports,__require)=>{
const __imp0 = __require(6); const escapeHtml = __imp0["escapeHtml"];
const __imp1 = __require(11); const attrs = __imp1["attrs"];
const __imp2 = __require(16); const icon = __imp2["icon"];
const __imp3 = __require(15); const menu = __imp3["menu"];

const menuComponent = (id, logicalName, label, value, items, { className = "", slotName, ariaLabel, disabled = false, hideLabel = false, compact = false, scopeOptions = false } = {}) => `<div class="tui-component tui-advanced-menu${className ? ` ${escapeHtml(className)}` : ""}${compact ? " is-compact" : ""}" ${attrs(id, logicalName, "default", "default", `${slotName ? ` data-slot="${escapeHtml(slotName)}"` : ""}`)}><span class="tui-advanced-menu__label" data-typography-role="body-m"${hideLabel ? " hidden" : ""}>${escapeHtml(label)}</span><button class="tui-advanced-menu__trigger" type="button" aria-label="${escapeHtml(ariaLabel ?? label)}" aria-haspopup="menu" aria-expanded="false"${disabled ? " disabled" : ""}><span data-slot="value" data-typography-role="body-l">${escapeHtml(value)}</span>${icon("navigation/chevron-down", 16)}</button><div class="tui-advanced-menu__panel" role="menu" hidden>${menu(items, { scopeOptions, selectedValue: value })}</div></div>`;

__exports["menuComponent"] = menuComponent;
},
21:(__exports,__require)=>{
__exports["sidebarInstanceCount"] = sidebarInstanceCount;
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(22); const slot = __imp1["slot"];
const __imp2 = __require(9); const icon = __imp2["icon"];
const __imp3 = __require(6); const escapeHtml = __imp3["escapeHtml"];
const __imp4 = __require(11); const attrs = __imp4["attrs"];
const __imp5 = __require(23); const disclosureState = __imp5["disclosureState"];

// Item identity belongs to the interactive row; list/group containers are layout only.
const sidebarItemState = (item = {}) => {
  const collapsed = Boolean(item.collapsed);
  const showIcon = item.showIcon !== false;
  const selected = item.selected === true || item.state === "selected";
  const disabled = item.disabled === true || item.state === "disabled";
  const state = disabled ? "disabled" : selected ? "selected" : ["hover", "pressed", "focus"].includes(item.state) ? item.state : "default";
  const children = Array.isArray(item.children) ? item.children : Array.isArray(item.subItems) ? item.subItems : [];
  const labelText = item.label ?? "";
  const leadingMarkup = !collapsed && !showIcon
    ? ""
    : item.leading !== undefined
      ? `<span data-slot="leading">${slot(item.leading)}</span>`
      : `<span data-slot="leading">${icon(item.icon ?? "navigation/grid")}</span>`;
  const trailingMarkup = item.trailing !== undefined ? `<span data-slot="trailing">${slot(item.trailing)}</span>` : item.count !== undefined ? `<span class="tui-sidebar-item__count" data-slot="trailing" data-typography-role="body-m">${escapeHtml(item.count)}</span>` : "";
  const collapsedAttrs = collapsed
    ? ` aria-label="${escapeHtml(labelText)}" title="${escapeHtml(labelText)}"${children.length ? ' data-sidebar-collapsed-trigger="true" aria-haspopup="menu" aria-expanded="false"' : ""}`
    : "";
  const variantName = collapsed ? "collapsed" : !showIcon ? "no-icon" : selected ? "selected" : "default";
  const iconAttr = !collapsed && !showIcon ? ' data-show-icon="false"' : "";
  const buttonMarkup = `<button class="tui-component tui-sidebar-item" ${attrs("sidebar", !collapsed && !showIcon ? "Sidebar Item/No Icon" : "Sidebar Item/Default", variantName, state, iconAttr)} type="button"${selected ? ' aria-current="page"' : ""}${disabled ? " disabled" : ""}${collapsedAttrs}>${leadingMarkup}<span data-slot="label" data-typography-role="body-l">${escapeHtml(labelText)}</span>${trailingMarkup}</button>`;
  if (!collapsed || children.length === 0) return buttonMarkup;
  const submenuItems = children.map((child) => {
    const childLabel = typeof child === "string" ? child : child?.label ?? "";
    const childSelected = typeof child === "object" && child?.selected ? ' aria-selected="true"' : ' aria-selected="false"';
    return `<button type="button" role="menuitem" class="tui-advanced-menu__item" data-sidebar-submenu-item${childSelected}><span data-slot="label">${escapeHtml(childLabel)}</span></button>`;
  }).join("");
  return `<div class="tui-sidebar-item-wrap" data-sidebar-collapsed-item>${buttonMarkup}<div class="tui-advanced-menu__panel tui-sidebar-item__submenu" role="menu" hidden>${submenuItems}</div></div>`;
};
const sidebarItemsMarkup = (items = [], collapsed = false, showIcon = true) => items.map(item => sidebarItemState({ ...item, collapsed: item.collapsed ?? collapsed, showIcon: item.showIcon ?? showIcon })).join("");
const sidebarNavMarkup = ({ items = [], ariaLabel = "主导航", collapsed = false, showIcon = true } = {}) => `<nav class="tui-sidebar" data-sidebar-layout="items" data-collapsed="${collapsed}" data-show-icon="${showIcon}" aria-label="${escapeHtml(ariaLabel)}">${sidebarItemsMarkup(items, collapsed, showIcon)}</nav>`;

function sidebarInstanceCount(options = {}) {
  if (!Object.hasOwn(options, "items") && !Object.hasOwn(options, "groups") && Object.hasOwn(options, "label")) return 1;
  const groups = Array.isArray(options.groups) ? options.groups.filter(group => group && Array.isArray(group.items)) : [];
  return groups.length ? groups.reduce((sum, group) => sum + group.items.length, 0) : (options.items ?? [{}, {}]).length;
}

const sidebarListState = ({ items = [{ label: "项目", icon: "navigation/grid", count: 24, selected: true }, { label: "最近访问", icon: "navigation/recent" }], groups = [], ariaLabel = "主导航", collapsed = false, showIcon = true } = {}) => {
  const resolvedGroups = Array.isArray(groups) ? groups.filter((group) => group && Array.isArray(group.items)) : [];
  if (resolvedGroups.length <= 1) return sidebarNavMarkup({ items: resolvedGroups[0]?.items ?? items, ariaLabel: resolvedGroups[0]?.ariaLabel ?? ariaLabel, collapsed, showIcon });
  return `<nav class="tui-sidebar-groups" data-sidebar-layout="groups" aria-label="${escapeHtml(ariaLabel)}">${resolvedGroups.map((group, index) => {
    const expanded = group.expanded !== false;
    const heading = group.label ?? group.title ?? `导航组 ${index + 1}`;
    const contentId = group.contentId ?? `sidebar-group-content-${index + 1}`;
    return disclosureState("collapsible", {
      title: heading,
      expanded,
      disabled: Boolean(group.disabled),
      state: group.state ?? "default",
      contentId,
      content: sidebarNavMarkup({ items: group.items, ariaLabel: group.ariaLabel ?? heading, collapsed, showIcon: group.showIcon ?? showIcon })
    });
  }).join("")}</nav>`;
};

const sidebarState = (options = {}) => !Object.hasOwn(options, "items") && !Object.hasOwn(options, "groups") && Object.hasOwn(options, "label") ? sidebarItemState(options) : sidebarListState(options);

const componentId = "sidebar";
const renderer = (options = {}) => sidebarState(options);
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["sidebarItemState"] = sidebarItemState;
__exports["sidebarItemsMarkup"] = sidebarItemsMarkup;
__exports["sidebarNavMarkup"] = sidebarNavMarkup;
__exports["sidebarState"] = sidebarState;
__exports["componentId"] = componentId;
__exports["render"] = render;
},
22:(__exports,__require)=>{

const slot = (value, fallback = "") => value === undefined || value === null ? fallback : String(value);

__exports["slot"] = slot;
},
23:(__exports,__require)=>{
const __imp0 = __require(9); const icon = __imp0["icon"];
const __imp1 = __require(6); const escapeHtml = __imp1["escapeHtml"];
const __imp2 = __require(22); const slot = __imp2["slot"];
const __imp3 = __require(11); const attrs = __imp3["attrs"];

const disclosureState = (id, { title = "更多信息", detail = "点击展开查看详情", content, expanded = false, disabled = false, state = "default", filled = false, surfaceStyle, variant: rawVariant, contentId = `${id}-content` } = {}) => {
  const isAccordion = id === "accordion";
  const isFilled = isAccordion && (Boolean(filled) || surfaceStyle === "filled" || rawVariant === "filled");
  const triggerContent = isAccordion
    ? `${icon("navigation/chevron-right", "", { size: 20 })}<span data-slot="label" data-typography-role="body-m">${escapeHtml(title)}</span>`
    : `<span data-slot="label" data-typography-role="body-m">${escapeHtml(title)}</span>${icon("navigation/chevron-down", "", { size: 20 })}`;
  const isExpanded = Boolean(expanded) || state === "open";
  const isDisabled = Boolean(disabled) || state === "disabled";
  const resolvedState = isDisabled ? "disabled" : isExpanded ? "open" : ["hover", "pressed", "focus"].includes(state) ? state : "default";
  const contentMarkup = content === undefined ? escapeHtml(detail) : slot(content);
  const variant = isFilled ? "filled" : isExpanded ? "open" : "default";
  const surfaceAttr = isFilled ? ' data-surface-style="filled"' : "";
  return `<div class="tui-disclosure" data-disclosure-component="${id}"${surfaceAttr}><button class="tui-component tui-disclosure__trigger" ${attrs(id, `${isAccordion ? "Accordion" : "Collapsible"}/Default`, variant, resolvedState, surfaceAttr)} type="button"${isDisabled ? " disabled" : ""} aria-expanded="${isExpanded}" aria-controls="${escapeHtml(contentId)}" data-typography-role="body-m">${triggerContent}</button><div class="tui-disclosure__content" id="${escapeHtml(contentId)}" data-slot="content"${isExpanded ? "" : " hidden"} data-typography-role="body-l">${contentMarkup}</div></div>`;
};

__exports["disclosureState"] = disclosureState;
},
24:(__exports,__require)=>{
__exports["renderPrimaryNavigationBar"] = renderPrimaryNavigationBar;
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(6); const escapeHtml = __imp1["escapeHtml"];
const __imp2 = __require(11); const attrs = __imp2["attrs"];
const __imp3 = __require(9); const icon = __imp3["icon"];

const primaryNavigationIconAliases = Object.freeze({
  "primary-level/overview": "navigation/grid",
  "primary-level/calendar": "field/calendar",
  "primary-level/contacts": "navigation/contacts",
  "primary-level/mail": "navigation/mail-unread",
  "primary-level/settings": "action/settings"
});

const resolvePrimaryNavigationIcon = (name) => primaryNavigationIconAliases[name] ?? name;

const primaryNavigationItemState = ({ label = "项目", ariaLabel = label, iconName, icon: semanticIcon = "navigation/grid", selected = false, disabled = false, state = "default", className = "" } = {}) => {
  const resolvedState = disabled ? "disabled" : selected ? "selected" : state;
  const iconAlias = resolvePrimaryNavigationIcon(iconName ?? semanticIcon);
  return `<button class="tui-component tui-primary-navigation-item${className ? ` ${escapeHtml(className)}` : ""}" type="button" ${attrs("primary-navigation-item", "Primary Navigation Item/Level 1", selected ? "selected" : "default", resolvedState, ` data-placement="primary-navigation-shell" data-mode="icon-only"`)} aria-label="${escapeHtml(ariaLabel)}" aria-pressed="${selected}"${disabled ? " disabled" : ""}><span data-slot="icon">${icon(iconAlias, "", { size: 24 })}</span></button>`;
};

const PRIMARY_NAVIGATION_DEFAULT_ITEMS = Object.freeze([
  { label: "工作台", iconName: "navigation/grid" },
  { label: "项目", iconName: "field/calendar", selected: true },
  { label: "消息", iconName: "navigation/mail-unread" },
  { label: "设置", iconName: "action/settings" }
]);

function renderPrimaryNavigationBar({ items, count, ariaLabel = "一级导航", orientation = "horizontal", className = "" } = {}) {
  const source = Array.isArray(items) && items.length ? items : PRIMARY_NAVIGATION_DEFAULT_ITEMS;
  const rawCount = Number.isFinite(count) ? Math.round(count) : source.length;
  const clampedCount = Math.max(1, Math.min(4, rawCount));
  const isSingle = clampedCount === 1;
  const resolvedOrientation = orientation === "vertical" ? "vertical" : "horizontal";
  const resolvedItems = source.slice(0, clampedCount).map((item, idx, list) => {
    if (isSingle) return { ...item, selected: false, state: item.disabled ? "disabled" : "default" };
    const hasSelected = list.some((entry) => entry.selected);
    return { ...item, selected: hasSelected ? Boolean(item.selected) : idx === 0 };
  });
  const classes = ["tui-primary-navigation-items", className].filter(Boolean).join(" ");
  const itemsMarkup = resolvedItems.map((item) => primaryNavigationItemState(item)).join("");
  return `<nav class="${escapeHtml(classes)}" data-count="${clampedCount}" data-orientation="${resolvedOrientation}"${isSingle ? ' data-action-mode="open-window"' : ""} aria-label="${escapeHtml(ariaLabel)}">${itemsMarkup}</nav>`;
}

const componentId = "primary-navigation-item";
const renderer = (options = {}) => primaryNavigationItemState(options);
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["primaryNavigationIconAliases"] = primaryNavigationIconAliases;
__exports["resolvePrimaryNavigationIcon"] = resolvePrimaryNavigationIcon;
__exports["primaryNavigationItemState"] = primaryNavigationItemState;
__exports["PRIMARY_NAVIGATION_DEFAULT_ITEMS"] = PRIMARY_NAVIGATION_DEFAULT_ITEMS;
__exports["componentId"] = componentId;
__exports["render"] = render;
},
25:(__exports,__require)=>{
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(26); const itemState = __imp1["itemState"];

const listCardState = (options = {}) => {
  const { items, ...singleOptions } = options;
  if (Array.isArray(items)) {
    return `<div class="tui-component tui-list-card-group" data-component="list-card" data-logical-component="List Item/White Surface/Default" data-variant="collection" data-state="default" data-framework="html" role="list">${items.map((item, index) => itemState({
      title: "HarmonyOS 组件规范",
      description: "刚刚更新 · 12 位成员",
      trailingText: "进行中",
      selected: index === 0,
      ...item,
      id: `list-card-${index + 1}`,
      logicalName: "List Item/White Surface/Default",
    })).join("")}</div>`;
  }
  return itemState({
    title: "HarmonyOS 组件规范",
    description: "刚刚更新 · 12 位成员",
    trailingText: "进行中",
    selected: true,
    ...singleOptions,
    id: "list-card",
    logicalName: "List Item/White Surface/Default"
  });
};

const componentId = "list-card";
const renderer = (options = {}) => listCardState(options);
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["listCardState"] = listCardState;
__exports["componentId"] = componentId;
__exports["render"] = render;
},
26:(__exports,__require)=>{
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(9); const icon = __imp1["icon"];
const __imp2 = __require(27); const checkboxIndicator = __imp2["checkboxIndicator"];
const __imp3 = __require(6); const escapeHtml = __imp3["escapeHtml"];
const __imp4 = __require(22); const slot = __imp4["slot"];
const __imp5 = __require(11); const attrs = __imp5["attrs"];

const itemTrailing = (type = "text-arrow", value = "详情") => {
  if (type === "icon") return `<span class="tui-item__trailing tui-item__trailing--icon" data-slot="trailing">${icon("action/more", "", { size: 20 })}</span>`;
  if (type === "radio") return `<label class="tui-item__trailing tui-choice" data-slot="trailing"><input type="radio" checked aria-label="已选中"/><span class="tui-radio__indicator" aria-hidden="true"></span></label>`;
  if (type === "checkbox") return `<label class="tui-item__trailing tui-choice tui-checkbox" data-slot="trailing"><input type="checkbox" checked aria-label="已选中"/>${checkboxIndicator()}</label>`;
  if (type === "switch") return `<label class="tui-item__trailing tui-choice tui-switch" data-slot="trailing"><input type="checkbox" role="switch" checked aria-label="已开启"/><span class="tui-switch__track" aria-hidden="true"></span></label>`;
  if (type === "notification-arrow") return `<span class="tui-item__trailing tui-item__trailing--notification-arrow" data-slot="trailing"><span class="tui-item__notification-dot" aria-label="有新事件"></span>${icon("navigation/chevron-right", "", { size: 20 })}</span>`;
  return `<span class="tui-item__trailing tui-item__trailing--text-arrow" data-slot="trailing" data-typography-role="body-m"><span>${escapeHtml(value)}</span>${icon("navigation/chevron-right", "", { size: 20 })}</span>`;
};

const itemState = ({ title = "HarmonyOS 组件规范", description = "", supporting = "", lines = description ? supporting ? 3 : 2 : 1, leadingIcon = "navigation/grid", trailing = "text-arrow", trailingText = "详情", id = "list-card", logicalName = "List Item/White Surface/Default", leading, titleSlot, descriptionSlot, supportingSlot, content, trailingSlot, actions, selected = false, disabled = false } = {}) => {
  const state = disabled ? "disabled" : selected ? "selected" : "default";
  const leadingMarkup = slot(leading, `<span class="tui-item__leading" data-slot="leading">${icon(leadingIcon, "", { size: 24 })}</span>`);
  const titleMarkup = slot(titleSlot, escapeHtml(title));
  const descriptionMarkup = slot(descriptionSlot, description ? escapeHtml(description) : "");
  const supportingMarkup = slot(supportingSlot, supporting ? escapeHtml(supporting) : "");
  const contentMarkup = slot(content, `<span data-slot="title" data-typography-role="body-l">${titleMarkup}</span>${descriptionMarkup ? `<span data-slot="description" data-typography-role="body-m">${descriptionMarkup}</span>` : ""}${supportingMarkup ? `<span data-slot="supporting" data-typography-role="body-s">${supportingMarkup}</span>` : ""}`);
  const trailingMarkup = trailingSlot !== undefined
    ? slot(trailingSlot)
    : (typeof trailing === "string" && /<[^>]+>/.test(trailing) ? trailing : itemTrailing(trailing, trailingText));
  return `<div class="tui-component ${id === "list-card" ? "tui-list-card" : "tui-item"}" role="button" tabindex="${disabled ? "-1" : "0"}" ${attrs(id, logicalName, `line-${lines}`, state, ` data-lines="${lines}"`)}${selected ? " aria-selected=\"true\"" : ""}${disabled ? " aria-disabled=\"true\"" : ""}>${leadingMarkup}<span class="tui-item__content" data-slot="content">${contentMarkup}</span>${trailingMarkup}${actions ? `<span class="tui-item__actions" data-slot="actions">${slot(actions)}</span>` : ""}</div>`;
};

const componentId = "item";
const renderer = (options = {}) => itemState({ id: "item", logicalName: "List Item/White Surface/Default", ...options });
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["itemTrailing"] = itemTrailing;
__exports["itemState"] = itemState;
__exports["componentId"] = componentId;
__exports["render"] = render;
},
27:(__exports,__require)=>{
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(9); const icon = __imp1["icon"];
const __imp2 = __require(11); const attrs = __imp2["attrs"];
const __imp3 = __require(6); const escapeHtml = __imp3["escapeHtml"];

const checkboxIndicator = () => `<span class="tui-checkbox__indicator" aria-hidden="true">${icon("choice/check", "tui-checkbox__icon", { size: 16 })}</span>`;

const checkboxState = ({ checked = true, disabled = false, label = "同步到云端", description = "保存后自动同步", name, value, ariaLabel, checkedColor } = {}) => {
  const styleAttr = checkedColor ? ` style="--tui-checkbox-checked-bg: ${escapeHtml(checkedColor)};"` : "";
  return `<label class="tui-component tui-choice tui-checkbox" ${attrs("checkbox", "Checkbox/Default", "default", disabled ? "disabled" : checked ? "selected" : "default")}${ariaLabel ? ` aria-label="${escapeHtml(ariaLabel)}"` : ""}${styleAttr}><input type="checkbox"${checked ? " checked" : ""}${disabled ? " disabled" : ""}${name ? ` name="${escapeHtml(name)}"` : ""}${value ? ` value="${escapeHtml(value)}"` : ""}/>${checkboxIndicator()}${label ? `<span data-slot="label" data-typography-role="body-m">${escapeHtml(label)}</span>` : ""}${description ? `<span data-slot="description" data-typography-role="body-m">${escapeHtml(description)}</span>` : ""}</label>`;
};

const componentId = "checkbox";
const renderer = (options = {}) => checkboxState(options);
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["checkboxIndicator"] = checkboxIndicator;
__exports["checkboxState"] = checkboxState;
__exports["componentId"] = componentId;
__exports["render"] = render;
},
28:(__exports,__require)=>{
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(29); const resolveTitlebarSegment = __imp1["resolveTitlebarSegment"];
const __imp2 = __require(6); const escapeHtml = __imp2["escapeHtml"];
const __imp3 = __require(7); const renderButton = __imp3["renderButton"];
const __imp4 = __require(11); const attrs = __imp4["attrs"];
const __imp5 = __require(9); const icon = __imp5["icon"];
const __imp6 = __require(18); const searchState = __imp6["searchState"];
const __imp7 = __require(14); const selectState = __imp7["selectState"];
const __imp8 = __require(30); const titlebarActionType = __imp8["titlebarActionType"]; const isTitlebarOverflowTrigger = __imp8["isTitlebarOverflowTrigger"]; const normalizeTitlebarActions = __imp8["normalizeTitlebarActions"]; const renderTitlebarActionOverflow = __imp8["renderTitlebarActionOverflow"];

__exports["titlebarActionType"] = titlebarActionType; __exports["isTitlebarOverflowTrigger"] = isTitlebarOverflowTrigger; __exports["normalizeTitlebarActions"] = normalizeTitlebarActions;

const defaultTitlebarLogoSrc = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24'%3E%3Crect width='24' height='24' rx='4' fill='%230A59F7'/%3E%3Ctext x='12' y='17' text-anchor='middle' font-family='Arial,sans-serif' font-size='14' font-weight='700' fill='white'%3ET%3C/text%3E%3C/svg%3E";

const titlebarState = (options = {}) => {
  let { label = "项目空间", paneTitle, size = "large", state = "default", disabled = false, layout, paneRole, mainContentLeading, leadingSelect = null, trailingMeta = "", mainDetailActions = [], secondaryPaneContent, actionOverflow = {}, showLogo, logoSrc = defaultTitlebarLogoSrc, logoAlt = "", showWindowControls } = resolveTitlebarSegment(options);
  // Pattern region names are public API; preserve the legacy styling role.
  if (paneRole === "main-detail" || paneRole === "main-content") paneRole = "final-pane";
  const controlIconSize = 24;
  const paneActions = ["two-column", "three-column"].includes(layout) && paneRole === "final-pane" && ["medium", "large", "xlarge"].includes(size) && mainDetailActions.length
    ? renderTitlebarActionOverflow({ actions: mainDetailActions, actionOverflow, disabled })
    : "";
  const contentLeadingType = mainContentLeading?.buttonType ?? "icon";
  const contentLeadingSlot = paneRole === "final-pane" && layout === "two-column" && mainContentLeading ? `<div class="tui-titlebar__pane-leading" data-slot="main-content-leading" data-action-scope="main-content-pane-global"><button class="tui-component tui-button${contentLeadingType === "icon" ? " tui-button--icon" : ""} tui-titlebar__pane-leading-action" type="button" ${attrs("button", contentLeadingType === "icon" ? "Icon Button/Ghost/Default" : "Icon Text Button/Ghost/Default", "ghost", disabled || mainContentLeading.disabled ? "disabled" : "default", ` data-mode="${contentLeadingType === "icon" ? "icon" : "icon-text"}" data-size="standard" data-slot="main-content-leading-action" data-action="${escapeHtml(mainContentLeading.id)}" data-button-type="${escapeHtml(contentLeadingType)}" aria-label="${escapeHtml(mainContentLeading.label)}"`)}${disabled || mainContentLeading.disabled ? " disabled" : ""}><span data-slot="icon">${icon(mainContentLeading.icon, "", { size: 24 })}</span>${contentLeadingType === "icon-text-ghost" ? `<span data-slot="label" data-typography-role="body-l">${escapeHtml(mainContentLeading.label)}</span>` : ""}</button></div>` : "";
  const paneTitleTypographyRole = size === "small" ? "subtitle-m" : "title-s";
  const paneTitleSlot = paneRole === "final-pane" && (layout === "two-column" || layout === "standalone") ? `<strong class="tui-titlebar__pane-title" data-slot="main-content-title" data-action-scope="main-content-pane-global" data-typography-role="${paneTitleTypographyRole}">${escapeHtml(paneTitle ?? "项目内容")}</strong>` : "";
  const secondaryContentSlot = paneRole === "secondary-pane"
    ? secondaryPaneContent
      ? `<div class="tui-titlebar__secondary-content" data-slot="secondary-pane-content" data-component-slot="registered-component">${searchState(secondaryPaneContent.props ?? {})}</div>`
      : paneTitle
        ? `<strong class="tui-titlebar__pane-title" data-slot="secondary-pane-title" data-typography-role="title-s">${escapeHtml(paneTitle)}</strong>`
        : ""
    : "";
  const logoSlot = showLogo ? `<span class="tui-titlebar__logo-slot" data-slot="logo"><img class="tui-titlebar__logo" src="${escapeHtml(logoSrc ?? defaultTitlebarLogoSrc)}" alt="${escapeHtml(logoAlt)}" aria-hidden="${logoAlt ? "false" : "true"}" /></span>` : "";
  const hasLeadingSelect = size === "small" && layout === "standalone" && paneRole === "global" && Boolean(leadingSelect);
  const leadingSelectMarkup = hasLeadingSelect
    ? `<span class="tui-titlebar__leading-select" data-slot="leading-select">${selectState({ size: "small", surface: "gray", label: "", showLabel: false, ...(typeof leadingSelect === "object" ? leadingSelect : {}) })}</span><span class="tui-titlebar__leading-divider" aria-hidden="true"></span>`
    : "";
  const trailingMetaMarkup = size === "small" && layout === "standalone" && paneRole === "global" && trailingMeta
    ? `<span class="tui-titlebar__trailing-meta" data-slot="trailing-meta" data-typography-role="body-m">${escapeHtml(trailingMeta)}</span>`
    : "";
  const brand = paneRole === "global" || paneRole === "primary-navigation"
    ? (hasLeadingSelect || trailingMetaMarkup
      ? `<span class="tui-titlebar__brand tui-titlebar__brand--with-select" data-slot="leading">${hasLeadingSelect ? leadingSelectMarkup : logoSlot}<span data-slot="label" data-typography-role="subtitle-m">${escapeHtml(label)}</span>${trailingMetaMarkup}</span>`
      : `<span class="tui-titlebar__brand" data-slot="leading">${logoSlot}<span data-slot="label" data-typography-role="subtitle-m">${escapeHtml(label)}</span></span>`)
    : "";
  const windowActions = showWindowControls ? `<div class="tui-titlebar__actions" data-slot="actions" data-component="titlebar-controls" data-logical-component="Titlebar Controls/Normal" data-size="medium">${[
    ["maximize", "最大化"],
    ["minimize", "最小化"],
    ["close", "关闭"]
  ].map(([action, text]) => renderButton({ label: text, variant: "ghost", size: "standard", mode: "icon", logicalName: "Icon Button/Ghost/Default", icon: `window/${action}`, iconSize: controlIconSize, disabled, className: "tui-titlebar__action", extraAttrs: ` data-slot="titlebar-action" data-action="${action}" data-button-type="icon"` })).join("")}</div>` : "";
  return `<header class="tui-component tui-titlebar" ${attrs("titlebar", "Titlebar/Default", size, disabled ? "disabled" : state)} data-size="${escapeHtml(size)}" data-layout="${escapeHtml(layout)}" data-pane-role="${escapeHtml(paneRole)}">${brand}${paneRole !== "global" && paneRole !== "primary-navigation" ? logoSlot : ""}${secondaryContentSlot}${contentLeadingSlot}${paneTitleSlot}${paneActions}${windowActions}</header>`;
};

const componentId = "titlebar";
const renderer = (options = {}) => titlebarState(options);
const render = (options) => renderMarkup(componentId, options, renderer);
const renderTitlebarSegment = (preset, options = {}) => render({ ...options, preset });
__exports.default = render;

__exports["defaultTitlebarLogoSrc"] = defaultTitlebarLogoSrc;
__exports["titlebarState"] = titlebarState;
__exports["componentId"] = componentId;
__exports["render"] = render;
__exports["renderTitlebarSegment"] = renderTitlebarSegment;
},
29:(__exports,__require)=>{
__exports["resolveTitlebarSegment"] = resolveTitlebarSegment;
__exports["createTitlebarSegments"] = createTitlebarSegments;
__exports["createTitlebarPreviewScenes"] = createTitlebarPreviewScenes;
const TITLEBAR_SEGMENT_PRESETS = Object.freeze({
  standalone: { layout: 'standalone', segmentRole: 'global' },
  brand: { layout: 'two-column', segmentRole: 'primary-navigation' },
  middle: { layout: 'three-column', segmentRole: 'secondary-pane' },
  'two-column-end': { layout: 'two-column', segmentRole: 'final-pane' },
  'three-column-end': { layout: 'three-column', segmentRole: 'final-pane' }
});

/** The Pattern owns segment order/width; this contract owns segment content. */
function resolveTitlebarSegment(options = {}) {
  if ('paneRole' in options) throw new Error('Titlebar paneRole is removed; use segmentRole');
  let presetConfig = null;
  if (options.preset !== undefined) {
    presetConfig = TITLEBAR_SEGMENT_PRESETS[options.preset];
    if (!presetConfig) throw new Error(`Unknown Titlebar preset: ${options.preset}`);
  }
  const layout = options.layout ?? presetConfig?.layout ?? 'standalone';
  const size = options.size ?? 'large';
  const segmentRole = options.segmentRole ?? presetConfig?.segmentRole ?? 'global';
  const paneRole = ['main-detail', 'main-content'].includes(segmentRole) ? 'final-pane' : segmentRole === 'secondary-list' ? 'secondary-pane' : segmentRole;
  if (!['global', 'primary-navigation', 'secondary-pane', 'final-pane'].includes(paneRole)) throw new Error(`Unknown Titlebar segment role: ${segmentRole}`);
  if (!['standalone', 'two-column', 'three-column'].includes(layout)) throw new Error(`Unknown Titlebar layout: ${layout}`);
  if (size === 'small' && layout !== 'standalone') throw new Error('Titlebar_S only supports standalone layout; two-column and three-column layouts require a larger Titlebar size');
  const slots = options.slots ?? {};
  if (!slots || typeof slots !== 'object' || Array.isArray(slots)) throw new Error('Titlebar slots must be an object');
  const isFirstLevel = ['global', 'primary-navigation'].includes(paneRole);
  const supported = isFirstLevel ? ['logo', 'label', ...(paneRole === 'global' ? ['leading-select', 'trailing-meta', 'actions'] : [])] : paneRole === 'secondary-pane' ? ['logo', 'secondary-pane-content', 'secondary-pane-title'] : paneRole === 'final-pane' ? ['logo', ...(layout === 'two-column' ? ['main-content-leading', 'main-content-title', 'main-detail-actions'] : layout === 'three-column' ? ['main-detail-actions'] : []), 'actions'] : [];
  for (const key of Object.keys(slots)) if (!supported.includes(key)) throw new Error(`Titlebar slot ${key} is not available in ${layout}/${segmentRole}`);
  for (const key of ['label', 'main-content-title', 'secondary-pane-title']) if (key in slots && typeof slots[key] !== 'string') throw new Error(`Titlebar slot ${key} requires text`);
  if ('main-content-leading' in slots) {
    const action = slots['main-content-leading'];
    if (!action || typeof action !== 'object' || typeof action.id !== 'string' || !action.id || typeof action.label !== 'string' || !action.label || typeof action.icon !== 'string' || !action.icon) throw new Error('Titlebar main-content-leading requires { id, label, icon, buttonType? }');
    if (action.buttonType !== undefined && !['icon', 'icon-text-ghost'].includes(action.buttonType)) throw new Error('Titlebar main-content-leading buttonType must be icon or icon-text-ghost');
  }
  if ('logo' in slots && (!slots.logo || typeof slots.logo !== 'object' || Array.isArray(slots.logo) || typeof slots.logo.src !== 'string')) throw new Error('Titlebar logo requires { src, alt? }');
  if ('main-detail-actions' in slots && !Array.isArray(slots['main-detail-actions'])) throw new Error('Titlebar main-detail-actions requires an action array');
  if ('main-detail-actions' in slots) {
    const ids = new Set();
    for (const action of slots['main-detail-actions']) {
      if (!action || typeof action.id !== 'string' || !action.id || typeof action.label !== 'string' || !action.label) throw new Error('Titlebar action requires a stable id and label');
      if (ids.has(action.id)) throw new Error(`Duplicate Titlebar action id: ${action.id}`);
      ids.add(action.id);
    }
  }
  if ('secondary-pane-content' in slots) {
    const content = slots['secondary-pane-content'];
    if (!content || typeof content !== 'object' || Array.isArray(content) || content.component !== 'search') throw new Error('Titlebar secondary-pane-content currently supports the registered Search component only');
    if (content.props !== undefined && (!content.props || typeof content.props !== 'object' || Array.isArray(content.props))) throw new Error('Titlebar secondary-pane-content props must be an object');
  }
  if ('actions' in slots && typeof slots.actions !== 'boolean') throw new Error('Titlebar actions requires a boolean; window buttons remain component-owned');
  const showWindowControls = slots.actions ?? options.showWindowControls ?? ['global', 'final-pane'].includes(paneRole);
  if (typeof showWindowControls !== 'boolean') throw new Error('showWindowControls requires a boolean');
  if (showWindowControls && !['global', 'final-pane'].includes(paneRole)) throw new Error('Window controls belong to the final Titlebar segment only');
  if (isFirstLevel && options.showLogo === false) throw new Error('First-level Titlebar segments must show the logo');
  const logoSlot = slots.logo;
  const showLogo = options.showLogo ?? (isFirstLevel || Boolean(logoSlot));
  if (typeof showLogo !== 'boolean') throw new Error('showLogo requires a boolean');
  return { ...options, size, layout, paneRole, segmentRole, label: slots.label ?? options.label, paneTitle: slots['main-content-title'] ?? slots['secondary-pane-title'] ?? options.paneTitle,
    mainContentLeading: slots['main-content-leading'] ?? options.mainContentLeading,
    leadingSelect: slots['leading-select'] ?? options.leadingSelect,
    trailingMeta: slots['trailing-meta'] ?? options.trailingMeta,
    showLogo, logoSrc: logoSlot?.src ?? options.logoSrc, logoAlt: logoSlot?.alt ?? options.logoAlt,
    mainDetailActions: slots['main-detail-actions'] ?? options.mainDetailActions,
    secondaryPaneContent: slots['secondary-pane-content'] ?? options.secondaryPaneContent,
    showWindowControls };
}

function createTitlebarSegments(pattern, content = {}) {
  const roles = pattern?.titleLayer?.segments;
  if (!Array.isArray(roles) || roles.length < 2 || new Set(roles).size !== roles.length) throw new Error('Use the resolved Pattern titleLayer.segments');
  for (const key of Object.keys(content)) if (!roles.includes(key)) throw new Error(`Undeclared Pattern title segment: ${key}`);
  return roles.map((region, index) => {
    const configured = content[region] ?? {};
    if (['paneRole', 'segmentRole', 'layout'].some(key => key in configured)) throw new Error('Pattern owns segment placement; supply content only');
    if ((configured.size ?? 'large') === 'small') throw new Error('Pattern title segments cannot use Titlebar_S; small Titlebar only supports standalone layout');
    const role = index === 0 ? 'primary-navigation' : index === roles.length - 1 ? 'final-pane' : 'secondary-pane';
    const { paneRole: _resolvedPaneRole, ...canonicalConfig } = resolveTitlebarSegment({ ...configured, layout: roles.length === 2 ? 'two-column' : 'three-column', segmentRole: role });
    return { ...canonicalConfig, region };
  });
}

/** Gallery-only specimen matrix. These widths are not a page Pattern shell. */
function createTitlebarPreviewScenes() {
  return [['small', 'S · 40px'], ['medium', 'M · 56px'], ['large', 'L · 64px'], ['xlarge', 'XL · 72px']].map(([size, label]) => {
    const brand = layout => ({ size, layout, segmentRole: 'primary-navigation', slots: { label: '项目空间' } });
    const scenes = [
      { layout: 'standalone', columns: 'one', label: '01 单栏布局', description: '品牌 logo · label ｜窗口控制 actions', segments: [{ size, layout: 'standalone', segmentRole: 'global', slots: { label: '项目空间' } }] },
      ...(size === 'small' ? [] : [
        { layout: 'two-column', columns: 'two', label: '02 两栏布局', description: '左：logo · label ｜右：标题栏内容场景二（左侧 --type-title-s 一级文本色标题 + 右侧窗口三键，放大全屏无圆角）', segments: [brand('two-column'), { size, layout: 'two-column', segmentRole: 'main-content', slots: { 'main-content-title': '项目详情' } }] },
        { layout: 'three-column', columns: 'three', label: '03 三栏布局', description: '左：logo · label ｜中：注册组件（左右 space/5，按尺寸垂直居中） ｜右：main-detail-actions · actions', segments: [brand('three-column'), { size, layout: 'three-column', segmentRole: 'secondary-list', slots: { 'secondary-pane-content': { component: 'search', props: { placeholder: '搜索项目' } } } }, { size, layout: 'three-column', segmentRole: 'main-detail', slots: { 'main-detail-actions': [
          { id: 'reply', label: '回复', icon: 'action/reply', buttonType: 'icon-text-ghost' },
          { id: 'save', label: '保存', icon: 'action/save', buttonType: 'icon-text-ghost' },
          { id: 'more', label: '更多操作', icon: 'action/more', buttonType: 'icon' }
        ] } }]
      }]),
      { layout: 'unfocus', columns: 'one', label: '01b 失焦状态', description: '单栏布局的 unfocus 状态；不改变区域位置与宽度', segments: [{ size, layout: 'standalone', segmentRole: 'global', state: 'unfocus', slots: { label: '项目空间' } }] }
    ];
    return { size, label, scenes };
  });
}

},
30:(__exports,__require)=>{
__exports["renderTitlebarActionOverflow"] = renderTitlebarActionOverflow;
const __imp0 = __require(7); const renderButton = __imp0["renderButton"]; const buttonContent = __imp0["buttonContent"];
const __imp1 = __require(11); const attrs = __imp1["attrs"];
const __imp2 = __require(6); const escapeHtml = __imp2["escapeHtml"];
const __imp3 = __require(9); const icon = __imp3["icon"];

const titlebarActionType = (action) => {
  const type = action.buttonType ?? (action.showLabel ? "icon-text-ghost" : "icon");
  if (!["icon", "icon-text-ghost"].includes(type)) {
    throw new Error(`Titlebar main-detail-actions only accepts icon or icon-text-ghost; received ${type}`);
  }
  return type;
};

const isTitlebarOverflowTrigger = (action) => Boolean(action?.overflowTrigger) || action?.id === "more" || action?.icon === "action/more";

const normalizeTitlebarActions = (actions = [], actionOverflow = {}) => {
  const input = Array.isArray(actions) ? actions.filter(Boolean) : [];
  const business = input.filter((action) => !isTitlebarOverflowTrigger(action));
  const firstType = business.length ? titlebarActionType(business[0]) : "icon";
  const normalizedBusiness = business.map((action) => ({
    ...action,
    buttonType: firstType,
    showLabel: firstType === "icon-text-ghost"
  }));
  const suppliedTrigger = input.find(isTitlebarOverflowTrigger);
  const trigger = {
    id: "more",
    label: suppliedTrigger?.label ?? "更多操作",
    icon: suppliedTrigger?.icon ?? "action/more",
    buttonType: "icon",
    overflowTrigger: true,
    ...(suppliedTrigger ?? {})
  };
  trigger.id = "more";
  trigger.buttonType = "icon";
  trigger.overflowTrigger = true;
  return {
    business: normalizedBusiness,
    trigger,
    mode: firstType === "icon-text-ghost" ? "icon-text" : "icon",
    strategy: actionOverflow?.strategy ?? "collapse-to-more",
    fit: actionOverflow?.fit ?? "available-width",
    normalized: business.some((action) => titlebarActionType(action) !== firstType)
  };
};

/**
 * 渲染正式共享 Block「图标组」（titlebar-action-overflow）。
 * 内部复用标准 button 组件（icon 或 icon-text-ghost）及统一 Dropdown Menu 内核的溢出「更多」菜单。
 */
function renderTitlebarActionOverflow({ actions = [], actionOverflow = {}, disabled = false } = {}) {
  const actionModel = normalizeTitlebarActions(actions, actionOverflow);
  const businessButtons = actionModel.business.map((action) => {
    const buttonType = titlebarActionType(action);
    const iconOnly = buttonType === "icon";
    return renderButton({
      label: action.label,
      variant: "ghost",
      mode: iconOnly ? "icon" : "icon-text",
      logicalName: iconOnly ? "Icon Button/Ghost/Default" : "Icon Text Button/Ghost/Default",
      iconName: action.icon ?? "action/more",
      disabled: disabled || action.disabled,
      state: disabled || action.disabled ? "disabled" : "default",
      className: `tui-titlebar__pane-action${iconOnly ? "" : " tui-titlebar__pane-action--text"}`,
      extraAttrs: ` data-slot="main-detail-action" data-action="${escapeHtml(action.id)}" data-button-type="${buttonType}" data-overflow-item="true"`
    });
  }).join("");
  const triggerButton = `<button class="tui-component tui-button tui-button--icon tui-titlebar__pane-action tui-titlebar__overflow-trigger" type="button" ${attrs("button", "Icon Button/Ghost/Default", "ghost", disabled ? "disabled" : "default", ` data-mode="icon" data-size="standard" data-slot="main-detail-action" data-action="more" data-button-type="icon" data-overflow-trigger="true" data-overflow-item="false" aria-label="${escapeHtml(actionModel.trigger.label)}" aria-haspopup="menu" aria-expanded="false"`)}${disabled ? " disabled" : ""}>${buttonContent({ label: actionModel.trigger.label, iconName: actionModel.trigger.icon, mode: "icon", size: "standard" })}</button>`;
  const overflowMenu = `<div class="tui-titlebar__overflow-menu tui-advanced-menu__panel" role="menu" hidden>${actionModel.business.map((action) => `<button class="tui-titlebar__overflow-item tui-advanced-menu__item" type="button" role="menuitem" data-overflow-menu-item="true" data-action="${escapeHtml(action.id)}"${disabled || action.disabled ? " disabled" : ""}>${icon(action.icon ?? "action/more", "", { size: 20 })}<span data-slot="label">${escapeHtml(action.label ?? action.id)}</span></button>`).join("")}</div>`;
  return `<div class="tui-titlebar__pane-actions" data-block="titlebar-action-overflow" data-slot="main-detail-actions" data-action-scope="main-detail-pane-global" data-action-overflow="${escapeHtml(actionModel.strategy)}" data-action-overflow-fit="${escapeHtml(actionModel.fit)}" data-action-mode="${actionModel.mode}"${actionModel.normalized ? ` data-mode-normalized="true"` : ""} aria-label="Main Detail 栏级操作">${businessButtons}${triggerButton}${overflowMenu}</div>`;
}

__exports["titlebarActionType"] = titlebarActionType;
__exports["isTitlebarOverflowTrigger"] = isTitlebarOverflowTrigger;
__exports["normalizeTitlebarActions"] = normalizeTitlebarActions;
},
31:(__exports,__require)=>{
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(11); const attrs = __imp1["attrs"];
const __imp2 = __require(6); const escapeHtml = __imp2["escapeHtml"];

const textareaState = ({ surface = "white", state = "default", label = "项目说明", value = "统一 HarmonyOS PC 客户端中的布局、组件与交互规则。", disabled = false } = {}) => `<label class="tui-component tui-textarea" ${attrs("textarea", "Textarea/Default", "default", disabled ? "disabled" : state, ` data-surface="${surface}"`)}><span data-slot="label" data-typography-role="body-m">${escapeHtml(label)}</span><textarea data-slot="value" data-typography-role="body-l" rows="3" placeholder="请输入内容"${disabled ? " disabled" : ""}${state === "error" ? " aria-invalid=\"true\"" : ""}>${escapeHtml(value)}</textarea><span data-slot="help" data-typography-role="body-s">支持多行输入，最多 500 字</span></label>`;

const componentId = "textarea";
const renderer = (options = {}) => textareaState(options);
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["textareaState"] = textareaState;
__exports["componentId"] = componentId;
__exports["render"] = render;
},
32:(__exports,__require)=>{
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(11); const attrs = __imp1["attrs"];
const __imp2 = __require(6); const escapeHtml = __imp2["escapeHtml"];
const __imp3 = __require(12); const inputState = __imp3["inputState"];

const fieldState = ({ surface = "white", state = "default", label = "项目名称", value = "客户端设计系统", placeholder = "", help = "这是一个必填字段", disabled = false } = {}) => {
  const inputMarkup = inputState({ surface, state, value, placeholder: placeholder || label, disabled });
  const helpMarkup = help ? `<span data-slot="help" data-typography-role="body-s">${escapeHtml(help)}</span>` : "";
  return `<div class="tui-component tui-field" ${attrs("field", "Field/Default", "default", disabled ? "disabled" : state, ` data-surface="${surface}"`)}><span data-slot="label" data-typography-role="body-m">${escapeHtml(label)}</span>${inputMarkup}${helpMarkup}</div>`;
};

const componentId = "field";
const renderer = (options = {}) => fieldState(options);
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["fieldState"] = fieldState;
__exports["componentId"] = componentId;
__exports["render"] = render;
},
33:(__exports,__require)=>{
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(11); const attrs = __imp1["attrs"];
const __imp2 = __require(6); const escapeHtml = __imp2["escapeHtml"];
const __imp3 = __require(12); const inputState = __imp3["inputState"];
const __imp4 = __require(14); const selectState = __imp4["selectState"];

const formFieldState = ({
  surface = "white",
  control = "input",
  required = false,
  error = "",
  value = "客户端设计系统",
  label,
  placeholder = "输入姓名后按 Enter",
  options = [],
  tags = [],
  disabled = false,
  readonly = false,
  layout
} = {}) => {
  const isReadonly = Boolean(readonly) || control === "readonly";
  const resolvedLabel = label !== undefined
    ? label
    : control === "select"
      ? "项目状态"
      : control === "tag-entry"
        ? "参与成员"
        : "项目名称";
  if (isReadonly) {
    return `<section class="tui-component tui-form-field" ${attrs("form-field", "Form Field/Readonly", "readonly", disabled ? "disabled" : "default", ` data-surface="${surface}" data-layout="readonly" data-readonly="true"`)}><span data-slot="label" data-typography-role="body-m">${escapeHtml(resolvedLabel)}</span><span class="tui-form-field__readonly-value" data-slot="value" data-typography-role="body-m">${escapeHtml(value)}</span></section>`;
  }
  const resolvedLayout = layout ?? (control === "tag-entry" ? "inline" : "stacked");
  const resolvedState = disabled ? "disabled" : error ? "error" : "default";
  const input = `<label class="tui-component tui-input" ${attrs("input", "Input/White Surface/Default", "default", resolvedState, ` data-surface="${surface}"`)}><input data-slot="value" data-typography-role="body-l" type="text" value="${escapeHtml(value)}" aria-label="${escapeHtml(resolvedLabel)}"${disabled ? " disabled" : ""}${error ? " aria-invalid=\"true\"" : ""}/></label>`;
  const select = selectState({ label: "", showLabel: false, surface, items: ["进行中", "已完成"], value: "进行中" });
  const tagEntry = inputState({
    surface,
    variant: "tag-entry",
    showLabel: false,
    label: resolvedLabel,
    placeholder,
    options,
    tags,
    disabled,
    state: error ? "error" : "default"
  });
  const controlMarkup = control === "select" ? select : control === "tag-entry" ? tagEntry : input;
  const layoutAttr = resolvedLayout === "inline" ? ` data-layout="inline"` : "";
  const labelRole = resolvedLayout === "inline" ? "body-l" : "subtitle-s";
  return `<section class="tui-component tui-form-field" ${attrs("form-field", "Form Field/Default", control, resolvedState, ` data-surface="${surface}" data-required="${required}"${layoutAttr}`)}><span data-slot="label" data-typography-role="${labelRole}">${required ? '<span class="tui-form-field__required" aria-hidden="true">*</span>' : ""}${escapeHtml(resolvedLabel)}</span><div class="tui-form-field__control" data-slot="control">${controlMarkup}</div>${error ? `<span class="tui-form-field__error" data-slot="error" role="alert" data-typography-role="body-s">${escapeHtml(error)}</span>` : ""}</section>`;
};

const componentId = "form-field";
const renderer = (options = {}) => formFieldState(options);
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["formFieldState"] = formFieldState;
__exports["componentId"] = componentId;
__exports["render"] = render;
},
34:(__exports,__require)=>{
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(11); const attrs = __imp1["attrs"];
const __imp2 = __require(6); const escapeHtml = __imp2["escapeHtml"];
const __imp3 = __require(9); const icon = __imp3["icon"];
const __imp4 = __require(15); const menu = __imp4["menu"];

const comboboxMenuItems = ["思源黑体", "源然雅黑", "鸿蒙黑体", "宋体", "黑体"];

const comboboxState = ({ label = "字体", value = "思源黑体", options = comboboxMenuItems, disabled = false, surface = "white" } = {}) => `<div class="tui-component tui-select tui-combobox" ${attrs("combobox", "Combobox/Default", "default", disabled ? "disabled" : "default", ` data-surface="${surface}"`)}><span data-slot="label" data-typography-role="body-m">${escapeHtml(label)}</span><div class="tui-select__trigger tui-combobox__trigger"><input class="tui-combobox__input" data-slot="value" data-typography-role="body-m" type="text" role="combobox" aria-haspopup="listbox" aria-expanded="false" aria-controls="combobox-options" aria-autocomplete="list" autocomplete="off" data-filter-active="false" value="${escapeHtml(value)}"${disabled ? " disabled" : ""} /><span class="tui-combobox__chevron" aria-hidden="true">${icon("navigation/chevron-down", "", { size: 16 })}</span></div><div id="combobox-options" class="tui-select__menu tui-advanced-menu__panel" role="listbox" aria-label="${escapeHtml(label)}" hidden>${menu(options, { selectedValue: value, itemRole: "option", typographyRole: "body-l", selectable: true })}</div></div>`;

const componentId = "combobox";
const renderer = (options = {}) => comboboxState(options);
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["comboboxMenuItems"] = comboboxMenuItems;
__exports["comboboxState"] = comboboxState;
__exports["componentId"] = componentId;
__exports["render"] = render;
},
35:(__exports,__require)=>{
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(11); const attrs = __imp1["attrs"];
const __imp2 = __require(6); const escapeHtml = __imp2["escapeHtml"];
const __imp3 = __require(9); const icon = __imp3["icon"];

const nativeSelectState = ({ label = "视图", value = "列表视图", disabled = false, surface = "white" } = {}) => `<label class="tui-component tui-native-select" ${attrs("native-select", "Native Select/Default", "default", disabled ? "disabled" : "default", ` data-surface="${surface}"`)}><span data-slot="label" data-typography-role="body-m">${escapeHtml(label)}</span><span class="tui-native-select__control"><select data-slot="value" data-typography-role="body-m"${disabled ? " disabled" : ""}><option${value === "列表视图" ? " selected" : ""}>列表视图</option><option${value === "网格视图" ? " selected" : ""}>网格视图</option><option${value === "紧凑视图" ? " selected" : ""}>紧凑视图</option></select>${icon("navigation/chevron-down", "", { size: 16 })}</span></label>`;

const componentId = "native-select";
const renderer = (options = {}) => nativeSelectState(options);
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["nativeSelectState"] = nativeSelectState;
__exports["componentId"] = componentId;
__exports["render"] = render;
},
36:(__exports,__require)=>{
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(11); const attrs = __imp1["attrs"];
const __imp2 = __require(6); const escapeHtml = __imp2["escapeHtml"];

const radioState = ({ checked = false, disabled = false, label = "邮件", name = "runtime-radio", value = "邮件", ariaLabel } = {}) => `<label class="tui-component tui-choice tui-radio" ${attrs("radio", "Radio/Unselected/Default", checked ? "selected" : "unselected", disabled ? "disabled" : checked ? "selected" : "default")}${ariaLabel ? ` aria-label="${escapeHtml(ariaLabel)}"` : ""}><input type="radio" name="${escapeHtml(name)}" value="${escapeHtml(value)}"${checked ? " checked" : ""}${disabled ? " disabled" : ""}/><span class="tui-radio__indicator" data-slot="control" aria-hidden="true"></span>${label ? `<span data-slot="label" data-typography-role="body-m">${escapeHtml(label)}</span>` : ""}</label>`;

const componentId = "radio";
const renderer = (options = {}) => radioState(options);
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["radioState"] = radioState;
__exports["componentId"] = componentId;
__exports["render"] = render;
},
37:(__exports,__require)=>{
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(11); const attrs = __imp1["attrs"];

const radioGroupState = ({ value = "邮件" } = {}) => `<fieldset class="tui-component tui-choice tui-radio-group" ${attrs("radio-group", "Radio Group/Default", "default", "default")}><legend data-slot="label" data-typography-role="body-m">通知方式</legend><label><input type="radio" name="runtime-radio" value="邮件"${value === "邮件" ? " checked" : ""}/><span class="tui-radio__indicator" aria-hidden="true"></span><span data-typography-role="body-m">邮件</span></label><label><input type="radio" name="runtime-radio" value="站内消息"${value === "站内消息" ? " checked" : ""}/><span class="tui-radio__indicator" aria-hidden="true"></span><span data-typography-role="body-m">站内消息</span></label></fieldset>`;

const componentId = "radio-group";
const renderer = (options = {}) => radioGroupState(options);
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["radioGroupState"] = radioGroupState;
__exports["componentId"] = componentId;
__exports["render"] = render;
},
38:(__exports,__require)=>{
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(11); const attrs = __imp1["attrs"];
const __imp2 = __require(6); const escapeHtml = __imp2["escapeHtml"];

const switchState = ({ checked = true, disabled = false, label = "自动同步", description } = {}) => {
  const resolvedDescription = description !== undefined ? description : (label === "自动同步" ? "已开启" : "");
  return `<label class="tui-component tui-choice tui-switch" ${attrs("switch", "Switch/Default", "default", disabled ? "disabled" : checked ? "selected" : "default")}><input type="checkbox" role="switch"${checked ? " checked" : ""}${disabled ? " disabled" : ""}/><span class="tui-switch__track" aria-hidden="true"></span>${label ? `<span data-slot="label" data-typography-role="body-m">${escapeHtml(label)}</span>` : ""}${resolvedDescription ? `<span data-slot="description" data-typography-role="body-m">${escapeHtml(resolvedDescription)}</span>` : ""}</label>`;
};

const componentId = "switch";
const renderer = (options = {}) => switchState(options);
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["switchState"] = switchState;
__exports["componentId"] = componentId;
__exports["render"] = render;
},
39:(__exports,__require)=>{
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(11); const attrs = __imp1["attrs"];
const __imp2 = __require(6); const escapeHtml = __imp2["escapeHtml"];

const segmentedButtonState = ({ label = "视图模式", options = ["列表", "看板", "时间线"], value = options[0], disabled = false } = {}) => `<div class="tui-component tui-segmented-button" ${attrs("segmented-button", "Segmented Button/Default", "default", disabled ? "disabled" : "default")} role="group" aria-label="${escapeHtml(label)}">${options.map((option) => `<button type="button" class="tui-segmented-button__item${option === value ? " is-selected" : ""}" aria-pressed="${option === value}" data-value="${escapeHtml(option)}" data-slot="option" data-typography-role="body-m"${disabled ? " disabled" : ""}>${escapeHtml(option)}</button>`).join("")}</div>`;

const componentId = "segmented-button";
const renderer = (options = {}) => segmentedButtonState(options);
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["segmentedButtonState"] = segmentedButtonState;
__exports["componentId"] = componentId;
__exports["render"] = render;
},
40:(__exports,__require)=>{
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(11); const attrs = __imp1["attrs"];
const __imp2 = __require(6); const escapeHtml = __imp2["escapeHtml"];
const __imp3 = __require(9); const icon = __imp3["icon"];

const numberSelectorState = ({ label = "数量", value = 1, min = 0, max = 99, step = 1, disabled = false } = {}) => `<label class="tui-component tui-number-selector" ${attrs("number-selector", "Number Selector/Default", "default", disabled ? "disabled" : "default")}><span data-slot="label" data-typography-role="body-m">${escapeHtml(label)}</span><span class="tui-number-selector__control"><input type="number" data-slot="value" data-typography-role="body-l" value="${Number(value)}" min="${Number(min)}" max="${Number(max)}" step="${Number(step)}"${disabled ? " disabled" : ""}/><span class="tui-number-selector__stepper" aria-label="调整${escapeHtml(label)}"><button type="button" class="tui-number-selector__step" data-slot="increment" data-direction="increment" aria-label="增加${escapeHtml(label)}"${disabled ? " disabled" : ""}>${icon("navigation/chevron-up", "", { size: 16 })}</button><button type="button" class="tui-number-selector__step" data-slot="decrement" data-direction="decrement" aria-label="减少${escapeHtml(label)}"${disabled ? " disabled" : ""}>${icon("navigation/chevron-down", "", { size: 16 })}</button></span></span></label>`;

const componentId = "number-selector";
const renderer = (options = {}) => numberSelectorState(options);
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["numberSelectorState"] = numberSelectorState;
__exports["componentId"] = componentId;
__exports["render"] = render;
},
41:(__exports,__require)=>{
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(11); const attrs = __imp1["attrs"];
const __imp2 = __require(6); const escapeHtml = __imp2["escapeHtml"];

const defaultTabs = [
  { id: "overview", label: "概览", content: "工作空间概览" },
  { id: "projects", label: "项目", content: "项目列表" },
  { id: "members", label: "成员", content: "成员管理" }
];

const tabsState = ({
  items,
  tabs,
  label = "项目视图",
  value,
  disabled = false,
  state = "default"
} = {}) => {
  const source = Array.isArray(tabs) && tabs.length ? tabs : Array.isArray(items) && items.length ? items : defaultTabs;
  const list = source.map((tab, idx) => typeof tab === "string" ? { id: `tab-${idx + 1}`, label: tab, content: tab } : tab);
  const active = list.find(t => t.id === value || t.label === value) ?? list[0];
  const buttons = list.map(tab => {
    const selected = tab === active;
    const isDisabled = disabled || Boolean(tab.disabled);
    return `<button type="button" role="tab" aria-selected="${selected ? "true" : "false"}"${selected ? ' class="is-selected"' : ""}${isDisabled ? " disabled" : ""} data-tab="${escapeHtml(tab.id ?? tab.label)}" data-typography-role="body-l">${escapeHtml(tab.label ?? tab.title ?? tab.id)}</button>`;
  }).join("");
  return `<div class="tui-component tui-tabs" ${attrs("tabs", "Tabs/Default", "default", disabled ? "disabled" : state)}><div class="tui-tabs__list" role="tablist" aria-label="${escapeHtml(label)}">${buttons}</div><div class="tui-tabs__panel" role="tabpanel" data-tab-panel="${escapeHtml(active.id ?? active.label)}" data-typography-role="body-l">${escapeHtml(active.content ?? active.label ?? "")}</div></div>`;
};

const componentId = "tabs";
const renderer = (options = {}) => tabsState(options);
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["tabsState"] = tabsState;
__exports["componentId"] = componentId;
__exports["render"] = render;
},
42:(__exports,__require)=>{
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(11); const attrs = __imp1["attrs"];

const subTabsState = ({ size = "default" } = {}) => {
  const resolvedSize = size === "small" ? "small" : "default";
  const prefix = resolvedSize === "small" ? "sub-tab-small" : "sub-tab";
  const panelId = resolvedSize === "small" ? "sub-tabs-small-panel" : "sub-tabs-panel";
  const labelRole = resolvedSize === "small" ? "body-m" : "subtitle-m";
  const idleRole = resolvedSize === "small" ? "body-m" : "body-l";
  return `<div class="tui-component tui-sub-tabs" ${attrs("sub-tabs", "Sub Tabs/Default", resolvedSize, "default", ` data-size="${resolvedSize}"`)}><div class="tui-sub-tabs__list" role="tablist" aria-label="子页签"><button type="button" role="tab" id="${prefix}-overview" aria-controls="${panelId}" aria-selected="true" tabindex="0" class="is-selected" data-tab="overview" data-typography-role="${labelRole}">概览</button><button type="button" role="tab" id="${prefix}-activity" aria-controls="${panelId}" aria-selected="false" tabindex="-1" data-tab="activity" data-typography-role="${idleRole}">活动</button><button type="button" role="tab" id="${prefix}-settings" aria-controls="${panelId}" aria-selected="false" tabindex="-1" data-tab="settings" data-typography-role="${idleRole}">设置</button></div><div class="tui-sub-tabs__panel" id="${panelId}" role="tabpanel" aria-labelledby="${prefix}-overview" data-tab-panel="overview" data-slot="content" data-typography-role="body-l">项目概览</div></div>`;
};

const componentId = "sub-tabs";
const renderer = (options = {}) => subTabsState(options);
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["subTabsState"] = subTabsState;
__exports["componentId"] = componentId;
__exports["render"] = render;
},
43:(__exports,__require)=>{
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(6); const escapeHtml = __imp1["escapeHtml"];
const __imp2 = __require(9); const icon = __imp2["icon"];
const __imp3 = __require(11); const attrs = __imp3["attrs"];

const treeViewNodes = [
  { id: "workspace", label: "工作空间", trailing: "24", children: [{ id: "projects", label: "项目", trailing: "12", children: [{ id: "design-system", label: "设计系统" }, { id: "component-library", label: "组件库" }] }, { id: "members", label: "成员", trailing: "8" }] },
  { id: "archive", label: "归档" }
];

const treeViewItem = (node, depth = 1, expandedIds = new Set(["workspace", "projects", "design-system"]), selectedId = "design-system", disabled = false) => {
  const expanded = expandedIds instanceof Set ? expandedIds.has(node.id) : Boolean(expandedIds);
  const selected = typeof selectedId === "string" ? node.id === selectedId : Boolean(selectedId);
  const hasChildren = Boolean(node.children?.length);
  const childMarkup = hasChildren
    ? `<ul class="tui-tree-view__group" role="group"${expanded ? "" : " hidden"}>${node.children.map((child) => treeViewItem(child, depth + 1, expandedIds, selectedId, disabled)).join("")}</ul>`
    : "";
  const trailingMarkup = node.trailing ? `<span class="tui-tree-view__trailing" data-slot="trailing" data-typography-role="body-m">${escapeHtml(node.trailing)}</span>` : "";
  return `<li class="tui-tree-view__node" data-node-id="${escapeHtml(node.id)}"><button type="button" role="treeitem" class="tui-tree-view__item${selected ? " is-selected" : ""}" data-tree-toggle="${hasChildren ? "true" : "false"}" data-node-id="${escapeHtml(node.id)}" style="--tree-indent:${Math.max(0, depth - 1) * 12}px" aria-level="${depth}" aria-selected="${selected ? "true" : "false"}"${disabled ? " disabled" : ""}${hasChildren ? ` aria-expanded="${expanded ? "true" : "false"}"` : ""}><span class="tui-tree-view__chevron${hasChildren ? " has-children" : ""}${expanded ? " is-expanded" : ""}" aria-hidden="true">${hasChildren ? icon("navigation/chevron-right", "", { size: 20 }) : ""}</span><span class="tui-tree-view__icon" data-slot="leading" aria-hidden="true">${icon(hasChildren ? "navigation/grid" : "object/file", "", { size: 20 })}</span><span class="tui-tree-view__label" data-slot="label" data-typography-role="body-l">${escapeHtml(node.label)}</span>${trailingMarkup}</button>${childMarkup}</li>`;
};

const treeViewState = ({
  nodes = treeViewNodes,
  selectedId,
  defaultSelectedId = "design-system",
  expandedIds,
  defaultExpandedIds = ["workspace", "projects", "design-system"],
  disabled = false,
  ariaLabel = "项目结构"
} = {}) => {
  const list = Array.isArray(nodes) && nodes.length ? nodes : treeViewNodes;
  const activeSelected = selectedId ?? defaultSelectedId;
  const activeExpanded = new Set(Array.isArray(expandedIds) ? expandedIds : defaultExpandedIds);
  return `<nav class="tui-component tui-tree-view" ${attrs("tree-view", "Tree View/Default", "default", disabled ? "disabled" : "default")} aria-label="${escapeHtml(ariaLabel)}" role="tree"><ul class="tui-tree-view__nodes" role="group">${list.map((node) => treeViewItem(node, 1, activeExpanded, activeSelected, disabled)).join("")}</ul></nav>`;
};

const componentId = "tree-view";
const renderer = (options = {}) => treeViewState(options);
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["treeViewNodes"] = treeViewNodes;
__exports["treeViewItem"] = treeViewItem;
__exports["treeViewState"] = treeViewState;
__exports["componentId"] = componentId;
__exports["render"] = render;
},
44:(__exports,__require)=>{
const __imp0 = __require(23); const disclosureState = __imp0["disclosureState"];
const __imp1 = __require(8); const renderMarkup = __imp1["renderMarkup"];

const componentId = "accordion";
const renderer = ({ title, label, detail = "基础信息、成员与通知方式", expanded = false, contentId = "accordion-content", disabled = false, state = "default", ...options } = {}) =>
  disclosureState(componentId, { ...options, title: title ?? label ?? "项目设置", detail, expanded, contentId, disabled, state });
const render = options => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["componentId"] = componentId;
__exports["render"] = render;
},
45:(__exports,__require)=>{
const __imp0 = __require(23); const disclosureState = __imp0["disclosureState"];
const __imp1 = __require(8); const renderMarkup = __imp1["renderMarkup"];

const componentId = "collapsible";
const renderer = ({ title, label, detail = "点击展开查看详情", expanded = false, contentId = "collapsible-content", disabled = false, state = "default", ...options } = {}) =>
  disclosureState(componentId, { ...options, title: title ?? label ?? "更多信息", detail, expanded, contentId, disabled, state });
const render = options => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["componentId"] = componentId;
__exports["render"] = render;
},
46:(__exports,__require)=>{
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(6); const escapeHtml = __imp1["escapeHtml"];
const __imp2 = __require(11); const attrs = __imp2["attrs"];

const badgeState = ({ label = "进行中", tone = "info" } = {}) => `<span class="tui-component tui-badge tui-badge--${escapeHtml(tone)}" ${attrs("badge", "Badge/Default", tone, "default")} data-typography-role="body-s">${escapeHtml(label)}</span>`;

const componentId = "badge";
const renderer = (options = {}) => badgeState(options);
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["badgeState"] = badgeState;
__exports["componentId"] = componentId;
__exports["render"] = render;
},
47:(__exports,__require)=>{
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(6); const escapeHtml = __imp1["escapeHtml"];
const __imp2 = __require(11); const attrs = __imp2["attrs"];

const STATUS_TAG_DEFAULT_LABELS = {
  success: "在线",
  warning: "待处理",
  danger: "异常",
  info: "同步中",
  neutral: "未知"
};

const statusTagState = ({ label, tone = "success", className = "" } = {}) => {
  const resolvedTone = Object.prototype.hasOwnProperty.call(STATUS_TAG_DEFAULT_LABELS, tone) ? tone : "neutral";
  const resolvedLabel = label ?? STATUS_TAG_DEFAULT_LABELS[resolvedTone];
  const extraClass = className ? ` ${escapeHtml(className)}` : "";
  return `<span class="tui-component tui-status-tag tui-status-tag--${resolvedTone}${extraClass}" ${attrs("status-tag", "Status Tag/Default", resolvedTone, "default")} data-tone="${resolvedTone}" data-typography-role="body-m"><span class="tui-status-tag__dot" aria-hidden="true"></span><span class="tui-status-tag__label" data-slot="label">${escapeHtml(resolvedLabel)}</span></span>`;
};

const componentId = "status-tag";
const renderer = (options = {}) => statusTagState(options);
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["statusTagState"] = statusTagState;
__exports["componentId"] = componentId;
__exports["render"] = render;
},
48:(__exports,__require)=>{
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(6); const escapeHtml = __imp1["escapeHtml"];
const __imp2 = __require(11); const attrs = __imp2["attrs"];

const tableState = (id = "table", { title = "项目列表", columns = ["名称", "负责人", "状态"], rows = [["客户端设计系统", "赵博海", "进行中"], ["组件规范", "林晓", "已完成"]] } = {}) => {
  if (!Array.isArray(columns) || !columns.length || !Array.isArray(rows) || rows.some((row) => !Array.isArray(row))) throw new Error("Table columns and rows must be arrays");
  const cell = (value, index) => {
    const label = escapeHtml(value);
    const tone = index === 2 ? ({ "进行中": "info", "已完成": "success" }[String(value)] ?? null) : null;
    return `<td data-typography-role="body-l">${tone ? `<span class="tui-badge tui-badge--${tone}" data-typography-role="body-s">${label}</span>` : label}</td>`;
  };
  return `<div class="tui-component tui-table" ${attrs(id, `${id === "data-table" ? "Data Table" : "Table"}/Default`, "default", "default")}><div class="tui-table__heading"><h4 data-slot="title" data-typography-role="title-s">${escapeHtml(title)}</h4><span data-slot="description" data-typography-role="body-m">${rows.length} 个项目</span></div><table><thead><tr>${columns.map((name) => `<th scope="col" data-typography-role="body-m">${escapeHtml(name)}</th>`).join("")}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map(cell).join("")}</tr>`).join("")}</tbody></table></div>`;
};

const componentId = "table";
const renderer = (options = {}) => tableState("table", options);
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["tableState"] = tableState;
__exports["componentId"] = componentId;
__exports["render"] = render;
},
49:(__exports,__require)=>{
const __imp0 = __require(48); const tableState = __imp0["tableState"];
const __imp1 = __require(8); const renderMarkup = __imp1["renderMarkup"];

const componentId = "data-table";
const renderer = (options = {}) => tableState("data-table", options);
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["componentId"] = componentId;
__exports["render"] = render;
},
50:(__exports,__require)=>{
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(11); const attrs = __imp1["attrs"];
const __imp2 = __require(9); const icon = __imp2["icon"];
const __imp3 = __require(6); const escapeHtml = __imp3["escapeHtml"];

const paginationState = ({
  label = "分页",
  value = 1,
  total = 3,
  disabled = false,
  state = "default"
} = {}) => {
  const count = Math.max(1, Math.min(20, Number(total) || 3));
  const current = Math.max(1, Math.min(count, Number(value) || 1));
  const pages = Array.from({ length: count }, (_, i) => i + 1)
    .map(page => `<button type="button" data-page="${page}"${page === current ? ' aria-current="page"' : ""}${disabled ? " disabled" : ""} data-typography-role="body-l">${page}</button>`)
    .join("");
  return `<nav class="tui-component tui-pagination" ${attrs("pagination", "Pagination/Default", "default", disabled ? "disabled" : state)} aria-label="${escapeHtml(label)}"><button class="tui-icon-button" type="button" data-page="prev" aria-label="上一页"${disabled || current <= 1 ? " disabled" : ""}>${icon("navigation/back", "", { size: 20 })}</button>${pages}<button class="tui-icon-button" type="button" data-page="next" aria-label="下一页"${disabled || current >= count ? " disabled" : ""}>${icon("navigation/forward", "", { size: 20 })}</button></nav>`;
};

const componentId = "pagination";
const renderer = (options = {}) => paginationState(options);
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["paginationState"] = paginationState;
__exports["componentId"] = componentId;
__exports["render"] = render;
},
51:(__exports,__require)=>{
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(11); const attrs = __imp1["attrs"];
const __imp2 = __require(9); const icon = __imp2["icon"];
const __imp3 = __require(6); const escapeHtml = __imp3["escapeHtml"];

const defaultBreadcrumbItems = [
  { label: "工作空间", href: "#" },
  { label: "项目", href: "#" },
  { label: "设置" }
];

const breadcrumbState = ({
  items,
  label = "面包屑",
  value,
  disabled = false,
  state = "default"
} = {}) => {
  const list = Array.isArray(items) && items.length
    ? items.map(item => typeof item === "string" ? { label: item } : item)
    : value
      ? [...defaultBreadcrumbItems.slice(0, 2), { label: String(value) }]
      : defaultBreadcrumbItems;
  const separator = `<span class="tui-breadcrumb__separator" aria-hidden="true">${icon("navigation/chevron-right", "", { size: 20 })}</span>`;
  const parts = list.map((item, idx) => {
    const isLast = idx === list.length - 1;
    const text = escapeHtml(item.label ?? item.title ?? "");
    if (isLast) return `<span aria-current="page" data-typography-role="subtitle-m">${text}</span>`;
    return `<a href="${escapeHtml(item.href ?? "#")}" data-typography-role="body-l"${disabled ? ' aria-disabled="true"' : ""}>${text}</a>`;
  });
  return `<nav class="tui-component tui-breadcrumb" ${attrs("breadcrumb", "Breadcrumb/Default", "default", disabled ? "disabled" : state)} aria-label="${escapeHtml(label)}">${parts.join(separator)}</nav>`;
};

const componentId = "breadcrumb";
const renderer = (options = {}) => breadcrumbState(options);
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["breadcrumbState"] = breadcrumbState;
__exports["componentId"] = componentId;
__exports["render"] = render;
},
52:(__exports,__require)=>{
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(11); const attrs = __imp1["attrs"];
const __imp2 = __require(6); const escapeHtml = __imp2["escapeHtml"];

const progressState = ({ value = 68, label = null } = {}) => `<div class="tui-component tui-progress" ${attrs("progress", "Progress/Default", "default", "default")} role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${value}" style="--progress-value:${Math.min(100, Math.max(0, Number(value)))}%">${label ? `<span class="tui-progress__label" data-typography-role="body-s">${escapeHtml(label)} · ${value}%</span>` : ""}<div class="tui-progress__track"><span class="tui-progress__value"></span></div></div>`;

const componentId = "progress";
const renderer = (options = {}) => progressState(options);
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["progressState"] = progressState;
__exports["componentId"] = componentId;
__exports["render"] = render;
},
53:(__exports,__require)=>{
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(11); const attrs = __imp1["attrs"];
const __imp2 = __require(6); const escapeHtml = __imp2["escapeHtml"];

const emptyState = ({ title = "暂无项目", description = "创建项目后会显示在这里。" } = {}) => `<section class="tui-component tui-empty" ${attrs("empty", "Empty/Default", "default", "default")} aria-live="polite"><h4 data-slot="title" data-typography-role="title-s">${escapeHtml(title)}</h4><p data-slot="description" data-typography-role="body-m">${escapeHtml(description)}</p><button class="tui-button tui-empty__action" type="button" data-variant="primary" data-typography-role="body-l">新建项目</button></section>`;

const componentId = "empty";
const renderer = (options = {}) => emptyState(options);
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["emptyState"] = emptyState;
__exports["componentId"] = componentId;
__exports["render"] = render;
},
54:(__exports,__require)=>{
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(11); const attrs = __imp1["attrs"];
const __imp2 = __require(6); const escapeHtml = __imp2["escapeHtml"];

const labelState = ({ text = "邮箱", forId = "project-name" } = {}) => `<label class="tui-component tui-label" ${attrs("label", "Label/Default", "default", "default")} for="${escapeHtml(forId)}" data-typography-role="body-m">${escapeHtml(text)}</label>`;

const componentId = "label";
const renderer = (options = {}) => labelState(options);
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["labelState"] = labelState;
__exports["componentId"] = componentId;
__exports["render"] = render;
},
55:(__exports,__require)=>{
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(11); const attrs = __imp1["attrs"];
const __imp2 = __require(9); const icon = __imp2["icon"];
const __imp3 = __require(6); const escapeHtml = __imp3["escapeHtml"];

const feedbackIcon = (id, tone) => ({ info: "status/info", success: "status/success", warning: "status/warning", danger: "status/danger", neutral: "status/neutral" }[tone] ?? "status/info");

const feedbackRole = (id, tone) => id === "alert" && (tone === "warning" || tone === "danger") ? "alert" : "status";

const feedbackState = (id, tone, title, message, { disabled = false, state = "default" } = {}) => `<div class="tui-component tui-${id} tui-${id}--${escapeHtml(tone)}" ${attrs(id, `${id[0].toUpperCase()}${id.slice(1)}/Default`, tone, disabled ? "disabled" : state)} role="${feedbackRole(id, tone)}"><span class="tui-${id}__icon">${icon(feedbackIcon(id, tone), "", { size: 20 })}</span><span class="tui-${id}__message" data-slot="content" data-typography-role="${id === "toast" ? "body-m" : "subtitle-s"}">${escapeHtml(message ?? title)}</span>${id === "alert" ? `<span class="tui-alert__actions" data-slot="actions"><button class="tui-button tui-button--ghost tui-alert__action" type="button" data-slot="action" data-variant="ghost" data-mode="text" data-size="small" data-button-type="small-ghost" data-typography-role="body-m"${disabled ? " disabled" : ""}>${escapeHtml(title)}</button><button class="tui-icon-button" data-slot="close" type="button" aria-label="关闭"${disabled ? " disabled" : ""}>${icon("action/close", "", { size: 20 })}</button></span>` : `<button class="tui-icon-button" data-slot="close" type="button" aria-label="关闭"${disabled ? " disabled" : ""}>${icon("action/close", "", { size: 20 })}</button>`}</div>`;

const alertState = ({ tone, variant, title = "查看详情", message, detail, disabled = false, state = "default" } = {}) =>
  feedbackState("alert", tone ?? variant ?? "info", title, message ?? detail ?? "系统将在今晚自动完成更新。", { disabled, state });

const componentId = "alert";
const renderer = (options = {}) => alertState(options);
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["feedbackIcon"] = feedbackIcon;
__exports["feedbackRole"] = feedbackRole;
__exports["feedbackState"] = feedbackState;
__exports["alertState"] = alertState;
__exports["componentId"] = componentId;
__exports["render"] = render;
},
56:(__exports,__require)=>{
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(11); const attrs = __imp1["attrs"];
const __imp2 = __require(6); const escapeHtml = __imp2["escapeHtml"];

const tooltipState = ({
  label = "刷新列表",
  value,
  disabled = false,
  state = "default"
} = {}) => `<div class="tui-component tui-tooltip" ${attrs("tooltip", "Tooltip/Default", "default", disabled ? "disabled" : state)}><button class="tui-button tui-button--ghost" type="button" data-variant="ghost" data-typography-role="body-l"${disabled ? " disabled" : ""}>${escapeHtml(label)}</button><span class="tui-tooltip__panel" role="tooltip" data-slot="content" data-typography-role="body-l">${escapeHtml(value ?? label)}</span></div>`;

const componentId = "tooltip";
const renderer = (options = {}) => tooltipState(options);
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["tooltipState"] = tooltipState;
__exports["componentId"] = componentId;
__exports["render"] = render;
},
57:(__exports,__require)=>{
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(6); const escapeHtml = __imp1["escapeHtml"];
const __imp2 = __require(11); const attrs = __imp2["attrs"];
const __imp3 = __require(9); const icon = __imp3["icon"];

const snackbarState = ({ title, message, subtitle = "", action = null, actionLabel = "文本按钮", leftArea, closable = true } = {}) => {
  const resolvedTitle = title ?? message ?? "Title";
  const titleSubtitle = Boolean(subtitle);
  const resolvedLeftArea = titleSubtitle ? "2" : String(leftArea ?? "1");
  const variant = titleSubtitle ? "title-subtitle" : "title-only";
  const actionMarkup = action != null
    ? action
    : actionLabel
      ? `<button class="tui-button tui-button--ghost tui-snackbar__action" type="button" data-variant="ghost" data-size="small" data-typography-role="body-m">${escapeHtml(actionLabel)}</button>`
      : "";
  return `<div class="tui-component tui-snackbar" ${attrs("snackbar", "Snackbar/Default", variant, "default", ` data-left-area="${escapeHtml(resolvedLeftArea)}"`)} role="status"><span class="tui-snackbar__main"><span class="tui-snackbar__leading" data-slot="leading">${icon("status/info", "", { size: 24 })}</span><span class="tui-snackbar__content"><span class="tui-snackbar__title" data-slot="title" data-typography-role="subtitle-s">${escapeHtml(resolvedTitle)}</span>${titleSubtitle ? `<span class="tui-snackbar__subtitle" data-slot="subtitle" data-typography-role="body-s">${escapeHtml(subtitle)}</span>` : ""}</span></span><span class="tui-snackbar__actions">${actionMarkup ? `<span class="tui-snackbar__action-slot" data-slot="action">${actionMarkup}</span>` : ""}${closable ? `<button class="tui-icon-button tui-snackbar__close" data-slot="close" type="button" aria-label="关闭">${icon("action/close", "", { size: 20 })}</button>` : ""}</span></div>`;
};

const componentId = "snackbar";
const renderer = (options = {}) => snackbarState(options);
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["snackbarState"] = snackbarState;
__exports["componentId"] = componentId;
__exports["render"] = render;
},
58:(__exports,__require)=>{
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(11); const attrs = __imp1["attrs"];
const __imp2 = __require(9); const icon = __imp2["icon"];
const __imp3 = __require(6); const escapeHtml = __imp3["escapeHtml"];

const chipsState = ({ label = "操作块", iconName = "action/mark-important", closable = true, disabled = false, state = "default" } = {}) => {
  const resolvedState = disabled ? "disabled" : state;
  const variant = `${iconName ? "with-icon" : "text-only"}${closable ? "-closable" : ""}`;
  return `<span class="tui-component tui-chip" ${attrs("chips", "Chips/Default", variant, resolvedState)}${closable ? "" : " data-close=\"false\""}${disabled ? " aria-disabled=\"true\"" : ""}><span class="tui-chip__leading" data-slot="leading">${iconName ? icon(iconName, "", { size: 16 }) : ""}</span><span class="tui-chip__label" data-slot="label" data-typography-role="body-m">${escapeHtml(label)}</span>${closable ? `<button class="tui-chip__close" data-slot="close" type="button" aria-label="移除 ${escapeHtml(label)}"${disabled ? " disabled" : ""}>${icon("action/close", "", { size: 16 })}</button>` : ""}</span>`;
};

const componentId = "chips";
const renderer = (options = {}) => chipsState(options);
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["chipsState"] = chipsState;
__exports["componentId"] = componentId;
__exports["render"] = render;
},
59:(__exports,__require)=>{
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(60); const overlayLayer = __imp1["overlayLayer"];

const dialog = (options = {}) => {
  const hasCustom = Object.keys(options).some(k => options[k] !== undefined);
  if (!hasCustom) {
    return `<div class="tui-overlay-specimens" data-component="dialog">${overlayLayer({ id: "dialog-single", componentId: "dialog", triggerLabel: "打开单按钮对话弹窗", title: "更新完成", description: "应用已经更新到最新版本。", actions: [{ action: "confirm", variant: "primary", label: "知道了" }] })}${overlayLayer({ id: "dialog-double", componentId: "dialog", triggerLabel: "打开双按钮对话弹窗", title: "确认更新？", description: "更新期间应用需要重新启动。", actions: [{ action: "cancel", variant: "secondary", label: "取消" }, { action: "confirm", variant: "primary", label: "确认" }] })}${overlayLayer({ id: "dialog-triple", componentId: "dialog", triggerLabel: "打开三按钮对话弹窗", title: "保存更改？", description: "你可以先保存草稿，稍后再继续编辑。", actions: [{ action: "confirm", variant: "primary", label: "确认" }, { action: "third", variant: "secondary", label: "保存草稿" }, { action: "cancel", variant: "secondary", label: "取消" }] })}</div>`;
  }
  const {
    id = "dialog-custom",
    title = "确认操作",
    description = "请确认是否继续。",
    variant,
    actionLayout = variant ?? "double",
    confirmLabel = "确认",
    cancelLabel = "取消",
    thirdActionLabel = "保存草稿",
    intent = "primary",
    triggerLabel,
    open = false
  } = options;
  const confirmVariant = intent === "danger" ? "danger" : "primary";
  const actions = actionLayout === "single"
    ? [{ action: "confirm", variant: confirmVariant, label: confirmLabel }]
    : actionLayout === "triple"
      ? [
          { action: "confirm", variant: confirmVariant, label: confirmLabel },
          { action: "third", variant: "secondary", label: thirdActionLabel },
          { action: "cancel", variant: "secondary", label: cancelLabel }
        ]
      : [
          { action: "cancel", variant: "secondary", label: cancelLabel },
          { action: "confirm", variant: confirmVariant, label: confirmLabel }
        ];
  const markup = overlayLayer({
    id,
    componentId: "dialog",
    triggerLabel: triggerLabel ?? title,
    title,
    description,
    actions
  });
  return open ? markup.replace(' hidden>', '>') : markup;
};

const componentId = "dialog";
const renderer = (options = {}) => dialog(options);
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["dialog"] = dialog;
__exports["componentId"] = componentId;
__exports["render"] = render;
},
60:(__exports,__require)=>{
const __imp0 = __require(6); const escapeHtml = __imp0["escapeHtml"];
const __imp1 = __require(61); const openOverlayHandler = __imp1["openOverlayHandler"]; const closeOverlayHandler = __imp1["closeOverlayHandler"]; const escapeOverlayHandler = __imp1["escapeOverlayHandler"];
const __imp2 = __require(11); const attrs = __imp2["attrs"];
const __imp3 = __require(16); const icon = __imp3["icon"];

const overlayLayer = ({ id, componentId = id, triggerLabel, role = "dialog", title, subtitle = "", description, modifier = "", actions, actionSlot = "", titlebarSlot = "", content = "", extra = "" }) => {
  const titleId = `${id}-title`;
  const descriptionId = `${id}-description`;
  const titlebar = titlebarSlot || `<h4 id="${titleId}" data-slot="title" data-typography-role="title-s">${escapeHtml(title)}</h4>${subtitle ? `<p data-slot="subtitle" data-typography-role="body-m">${escapeHtml(subtitle)}</p>` : ""}`;
  const defaultActions = actions.map((action) => `<button class="tui-button" type="button" data-variant="${action.variant}" data-overlay-action="${action.action}" data-typography-role="body-l" onclick="${closeOverlayHandler}">${escapeHtml(action.label)}</button>`).join("");
  return `<div class="tui-overlay-example" data-overlay-example="${id}">
    <button class="tui-button" type="button" data-variant="secondary" data-overlay-trigger="${id}" data-typography-role="body-l" onclick="${openOverlayHandler}">${escapeHtml(triggerLabel)}</button>
    <div class="tui-overlay-layer" id="${id}" data-overlay-id="${id}" hidden${extra}>
      <div class="tui-overlay-backdrop" aria-hidden="true"></div>
      <section class="tui-component tui-dialog ${modifier}" ${attrs(componentId, `${componentId === "alert-dialog" ? "Alert Dialog" : componentId === "semi-modal" ? "Semi-modal" : "Dialog"}/Default`, componentId === "dialog" ? actions.length === 1 ? "single" : actions.length === 3 ? "triple" : "double" : "white", "open")} role="${role}" aria-modal="true" aria-labelledby="${titleId}" aria-describedby="${descriptionId}" tabindex="-1" onkeydown="${escapeOverlayHandler}">
        <header class="tui-dialog__header" data-slot="titlebar">${titlebar}${componentId === "semi-modal" ? `<button class="tui-icon-button tui-dialog__close" type="button" data-overlay-close aria-label="关闭">${icon("action/close", 20)}</button>` : ""}</header>
        <div class="tui-dialog__content"><p id="${descriptionId}" data-slot="description" data-typography-role="body-m">${escapeHtml(description)}</p>${content}</div>
        <footer class="tui-dialog__actions" data-slot="actions" data-action-layout="${actions.length === 1 ? "single" : actions.length === 3 ? "triple" : "double"}">${actionSlot || defaultActions}</footer>
      </section>
    </div>
  </div>`;
};

__exports["overlayLayer"] = overlayLayer;
},
61:(__exports,__require)=>{
const openOverlayHandler = `const l=this.nextElementSibling;l.hidden=false;const d=l.querySelector('.tui-dialog');d.dataset.state='open';d.focus()`;

const closeOverlayHandler = `const e=this.closest('[data-overlay-example]');this.closest('.tui-overlay-layer').hidden=true;e.querySelector('[data-overlay-trigger]').focus()`;

const escapeOverlayHandler = `if(event.key==='Escape'){event.preventDefault();const e=this.closest('[data-overlay-example]');this.closest('.tui-overlay-layer').hidden=true;e.querySelector('[data-overlay-trigger]').focus()}`;

__exports["openOverlayHandler"] = openOverlayHandler;
__exports["closeOverlayHandler"] = closeOverlayHandler;
__exports["escapeOverlayHandler"] = escapeOverlayHandler;
},
62:(__exports,__require)=>{
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(60); const overlayLayer = __imp1["overlayLayer"];

const alertDialog = ({
  id = "alert-dialog",
  title = "删除项目？",
  description = "删除后无法恢复，请确认操作。",
  confirmLabel = "删除",
  cancelLabel = "取消",
  triggerLabel,
  open = false
} = {}) => {
  const markup = overlayLayer({
    id,
    componentId: "alert-dialog",
    triggerLabel: triggerLabel ?? title,
    role: "alertdialog",
    title,
    description,
    modifier: "tui-dialog--alert",
    actions: [
      { action: "cancel", variant: "secondary", label: cancelLabel },
      { action: "confirm", variant: "danger", label: confirmLabel }
    ]
  });
  return open ? markup.replace(' hidden>', '>') : markup;
};

const componentId = "alert-dialog";
const renderer = (options = {}) => alertDialog(options);
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["alertDialog"] = alertDialog;
__exports["componentId"] = componentId;
__exports["render"] = render;
},
63:(__exports,__require)=>{
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(16); const icon = __imp1["icon"];
const __imp2 = __require(11); const attrs = __imp2["attrs"];
const __imp3 = __require(6); const escapeHtml = __imp3["escapeHtml"];
const __imp4 = __require(61); const closeOverlayHandler = __imp4["closeOverlayHandler"]; const escapeOverlayHandler = __imp4["escapeOverlayHandler"];

const semiModal = ({
  id = "semi-modal",
  title = "编辑项目设置",
  description = "非模态为默认状态，可以继续操作背景内容。",
  size = "m",
  surface = "white",
  mode = "non-modal",
  open = false,
  triggerLabel = "打开半模态弹窗",
  confirmLabel = "保存",
  cancelLabel = "取消"
} = {}) => {
  const safeId = escapeHtml(id);
  const safeSize = ["s", "m", "l", "xl"].includes(size) ? size : "m";
  const safeSurface = ["white", "gray"].includes(surface) ? surface : "white";
  const safeMode = mode === "modal" ? "modal" : "non-modal";
  const fields = `<div class="tui-dialog__form"><label class="tui-field"><span data-typography-role="body-m">项目名称</span><span class="tui-input" data-field-control data-surface="${safeSurface}"><input type="text" value="客户端设计系统" data-typography-role="body-l" /></span></label><label class="tui-field"><span data-typography-role="body-m">负责人</span><span class="tui-search" data-field-control data-surface="${safeSurface}">${icon("field/search", 20)}<input type="search" value="赵博海" data-typography-role="body-l" /></span></label></div>`;
  const axisHandler = (axis) => `const l=this.closest('[data-overlay-example]').querySelector('[data-overlay-id=${safeId}]');l.dataset.${axis}=this.value;const d=l.querySelector('.tui-dialog');d.dataset.variant=l.dataset.size+'-'+l.dataset.surface+'-'+l.dataset.mode;d.setAttribute('aria-modal',String(l.dataset.mode==='modal'))`;
  const controls = `<div class="tui-specimen-controls" aria-label="半模态结构维度"><label data-typography-role="body-m">尺寸<select data-semi-axis="size" onchange="${axisHandler("size")}"><option value="s"${safeSize === "s" ? " selected" : ""}>S · 480</option><option value="m"${safeSize === "m" ? " selected" : ""}>M · 640</option><option value="l"${safeSize === "l" ? " selected" : ""}>L · 800</option><option value="xl"${safeSize === "xl" ? " selected" : ""}>XL · 1110</option></select></label><label data-typography-role="body-m">背景<select data-semi-axis="surface" onchange="${axisHandler("surface")}"><option value="white"${safeSurface === "white" ? " selected" : ""}>White</option><option value="gray"${safeSurface === "gray" ? " selected" : ""}>Gray</option></select></label><label data-typography-role="body-m">模式<select data-semi-axis="mode" onchange="${axisHandler("mode")}"><option value="non-modal"${safeMode === "non-modal" ? " selected" : ""}>Non-modal</option><option value="modal"${safeMode === "modal" ? " selected" : ""}>Modal</option></select></label></div>`;
  return `<div class="tui-overlay-example" data-overlay-example="${safeId}">${controls}<button class="tui-button" type="button" data-variant="secondary" data-overlay-trigger="${safeId}" data-typography-role="body-l" onclick="const l=this.nextElementSibling;l.hidden=false;const d=l.querySelector('.tui-dialog');d.dataset.state='open';d.focus()">${escapeHtml(triggerLabel)}</button><div class="tui-overlay-layer" id="${safeId}" data-overlay-id="${safeId}" data-size="${safeSize}" data-surface="${safeSurface}" data-mode="${safeMode}"${open ? "" : " hidden"}><div class="tui-overlay-backdrop" aria-hidden="true"></div><section class="tui-component tui-dialog tui-dialog--semi" ${attrs("semi-modal", "Semi-modal/Default", `${safeSize}-${safeSurface}-${safeMode}`, "open")} role="dialog" aria-modal="${safeMode === "modal"}" aria-labelledby="${safeId}-title" aria-describedby="${safeId}-description" tabindex="-1" onkeydown="${escapeOverlayHandler}"><header class="tui-dialog__header"><h4 id="${safeId}-title" data-typography-role="title-s">${escapeHtml(title)}</h4><button class="tui-icon-button tui-dialog__close" type="button" data-overlay-close aria-label="关闭" onclick="${closeOverlayHandler}">${icon("action/close", 20)}</button></header><div class="tui-dialog__content"><p id="${safeId}-description" data-typography-role="body-m">${escapeHtml(description)}</p>${fields}</div><footer class="tui-dialog__actions" data-action-layout="double"><button class="tui-button" type="button" data-variant="secondary" data-overlay-action="cancel" data-typography-role="body-l" onclick="${closeOverlayHandler}">${escapeHtml(cancelLabel)}</button><button class="tui-button" type="button" data-variant="primary" data-overlay-action="confirm" data-typography-role="body-l" onclick="${closeOverlayHandler}">${escapeHtml(confirmLabel)}</button></footer></section></div></div>`;
};

const componentId = "semi-modal";
const renderer = (options = {}) => semiModal(options);
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["semiModal"] = semiModal;
__exports["componentId"] = componentId;
__exports["render"] = render;
},
64:(__exports,__require)=>{
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(11); const attrs = __imp1["attrs"];
const __imp2 = __require(6); const escapeHtml = __imp2["escapeHtml"];
const __imp3 = __require(15); const menu = __imp3["menu"];
const __imp4 = __require(20); const menuComponent = __imp4["menuComponent"];

const defaultContextItems = [
  { label: "复制", icon: "action/copy" },
  { label: "重命名", icon: "action/rename" },
  { label: "删除", icon: "action/delete" }
];

const renderContextMenuPanel = ({ items = defaultContextItems, selectedValue = "", className = "" } = {}) => {
  const list = Array.isArray(items) && items.length
    ? items.map(item => typeof item === "string" ? { label: item } : item)
    : defaultContextItems;
  const classes = ["tui-component", "tui-advanced-menu__panel", "is-static-panel", className].filter(Boolean).join(" ");
  return `<div class="${escapeHtml(classes)}" ${attrs("context-menu", "Context Menu/Default", "default", "open")} role="menu">${menu(list, { selectedValue })}</div>`;
};

const contextMenu = ({
  label = "更多操作",
  value = "右键或点击打开",
  items,
  disabled = false,
  panelOnly = false,
  ...options
} = {}) => {
  const list = Array.isArray(items) && items.length
    ? items.map(item => typeof item === "string" ? { label: item } : item)
    : defaultContextItems;
  if (panelOnly) {
    return renderContextMenuPanel({ items: list, selectedValue: options.selectedValue ?? "", className: options.className ?? "" });
  }
  return menuComponent("context-menu", "Context Menu/Default", label, value, list, { disabled, ...options });
};

const componentId = "context-menu";
const renderer = (options = {}) => contextMenu(options);
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["renderContextMenuPanel"] = renderContextMenuPanel;
__exports["contextMenu"] = contextMenu;
__exports["componentId"] = componentId;
__exports["render"] = render;
},
65:(__exports,__require)=>{
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(11); const attrs = __imp1["attrs"];
const __imp2 = __require(6); const escapeHtml = __imp2["escapeHtml"];

const popover = ({
  label = "筛选条件",
  value = "状态、负责人、更新时间",
  disabled = false,
  state = "default"
} = {}) => {
  const isOpen = state === "open";
  return `<div class="tui-component tui-advanced-popover" ${attrs("popover", "Popover/Default", "default", disabled ? "disabled" : state)}><button class="tui-button" type="button" data-variant="ghost" data-typography-role="body-l" aria-expanded="${isOpen ? "true" : "false"}"${disabled ? " disabled" : ""}>${escapeHtml(label)}</button><div class="tui-advanced-popover__panel" role="dialog"${isOpen ? "" : " hidden"}><strong data-typography-role="title-s">${escapeHtml(label)}</strong><span data-typography-role="body-m">${escapeHtml(value)}</span></div></div>`;
};

const componentId = "popover";
const renderer = (options = {}) => popover(options);
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["popover"] = popover;
__exports["componentId"] = componentId;
__exports["render"] = render;
},
66:(__exports,__require)=>{
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(11); const attrs = __imp1["attrs"];
const __imp2 = __require(6); const escapeHtml = __imp2["escapeHtml"];

const hoverCard = ({
  label = "组件说明",
  value = "查看组件的详细使用规则",
  disabled = false,
  state = "default"
} = {}) => `<div class="tui-component tui-advanced-hover-card" ${attrs("hover-card", "Hover Card/Default", "default", disabled ? "disabled" : state)}><button class="tui-button" type="button" data-variant="ghost" data-typography-role="body-l"${disabled ? " disabled" : ""}>${escapeHtml(label)}</button><div class="tui-advanced-hover-card__panel" role="tooltip"><strong data-typography-role="title-s">${escapeHtml(label)}</strong><span data-typography-role="body-m">${escapeHtml(value)}</span></div></div>`;

const componentId = "hover-card";
const renderer = (options = {}) => hoverCard(options);
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["hoverCard"] = hoverCard;
__exports["componentId"] = componentId;
__exports["render"] = render;
},
67:(__exports,__require)=>{
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(11); const attrs = __imp1["attrs"];
const __imp2 = __require(6); const escapeHtml = __imp2["escapeHtml"];

const sliderState = ({ variant = "style-1", label = "透明度", value = 84 } = {}) => {
  const style = variant === "style-2" ? "style-2" : "style-1";
  const numericValue = Number(value);
  const normalizedValue = Number.isFinite(numericValue) ? Math.min(100, Math.max(0, numericValue)) : 84;
  return `<label class="tui-component tui-slider tui-slider--${style}" ${attrs("slider", "Slider/Default", style, "default", ` data-slider-style="${style}"`)}><span data-slot="label" data-typography-role="body-m">${escapeHtml(label)}</span><span class="tui-slider__control" style="--tui-slider-value:${normalizedValue}%"><span class="tui-slider__track" aria-hidden="true"><span class="tui-slider__fill"></span><span class="tui-slider__thumb"></span></span><input type="range" min="0" max="100" value="${normalizedValue}" data-typography-role="body-l" aria-label="${escapeHtml(label)}" /></span><output data-typography-role="body-m">${normalizedValue}</output></label>`;
};

const slider = ({ gallery = false, ...options } = {}) => {
  if (!gallery) return sliderState(options);
  return `<div class="tui-slider-gallery" data-runtime-component="slider"><div class="tui-slider-specimen" data-slider-style="style-1"><span class="tui-runtime-surface-label">样式 1 · 4px 背景条 / 16px 圆形把手</span>${sliderState({ ...options, variant: "style-1" })}</div><div class="tui-slider-specimen" data-slider-style="style-2"><span class="tui-runtime-surface-label">样式 2 · 20px 背景条 / 12px 圆形把手</span>${sliderState({ ...options, variant: "style-2" })}</div></div>`;
};

const componentId = "slider";
const renderer = slider;
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["sliderState"] = sliderState;
__exports["slider"] = slider;
__exports["componentId"] = componentId;
__exports["render"] = render;
},
68:(__exports,__require)=>{
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(11); const attrs = __imp1["attrs"];

const colorPickerEyedropper = `<svg class="tui-color-picker__eyedropper-icon" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false" data-icon-manual-fallback="color-picker/eyedropper" data-source="pixso"><path d="M12.7092 5.73192C12.187 5.20968 11.3402 5.20968 10.818 5.73192C10.2958 6.25416 10.2958 7.10088 10.818 7.62312L12.1787 8.98384L3.66864 17.4946C3.0485 18.1147 2.91928 19.0399 3.28102 19.7871L3.19584 19.8586C2.93472 20.1197 2.93472 20.543 3.19584 20.8042C3.45696 21.0653 3.88032 21.0653 4.14144 20.8042L4.21286 20.719C4.96012 21.0807 5.8853 20.9515 6.50544 20.3314L15.0155 11.8206L16.4916 13.2967C17.0138 13.819 17.8606 13.819 18.3828 13.2967C18.905 12.7745 18.905 11.9278 18.3828 11.4055L17.3798 10.4026L20.2166 7.56576C21.2611 6.52128 21.2611 4.82784 20.2166 3.78336C19.1722 2.73888 17.4787 2.73888 16.4342 3.78336L13.5974 6.62016L12.7092 5.73192ZM4.61398 18.4405L13.1241 9.92978L14.0697 10.8754L5.55958 19.3861C5.29846 19.6472 4.8751 19.6472 4.61398 19.3861C4.35286 19.125 4.35286 19.6472 4.61398 18.4405Z" fill="currentColor" /></svg>`;

const colorPickerTrack = (axis, label, value, max) => `<label class="tui-color-picker__field" data-axis="${axis}"><span class="tui-color-picker__field-label" data-typography-role="body-m">${label}</span><span class="tui-color-picker__track-row"><input class="tui-color-picker__track" type="range" min="0" max="${max}" value="${value}" aria-label="${label}" data-color-picker-axis="${axis}" /><output class="tui-color-picker__value" data-color-picker-value data-typography-role="body-s">${value}</output></span></label>`;

const colorPicker = (options = {}) => {
  const disabled = Boolean(options.disabled);
  const hex = String(options.value ?? options.defaultValue ?? "FA2A2F").replace(/^#/, "").toUpperCase().replace(/[^0-9A-F]/g, "").slice(0, 6).padEnd(6, "0");
  const disabledAttr = disabled ? " disabled aria-disabled=\"true\"" : "";
  const favorites = ["E56224", "0000000C", "00000014", "0000001F", "00000029", "00000033", "0000003D", "00000047", "00000052", "0000005C", "00000066", "00000070", "0000007A", "00000085", "0000008F", "00000099", "000000A3"];
  return `<section class="tui-component tui-color-picker" ${attrs("color-picker", "ColorPicker/Tablet", "default", disabled ? "disabled" : "default", ` data-color-value="${hex}"${disabled ? " aria-disabled=\"true\"" : ""}`)} aria-label="颜色编辑器"><h3 class="tui-color-picker__title" data-slot="title" data-typography-role="title-s">Color Editor</h3><div class="tui-color-picker__tabs" role="tablist" aria-label="颜色模式"><button type="button" class="tui-color-picker__tab is-selected" role="tab" aria-selected="true" data-color-picker-tab="color-card"${disabledAttr}>Color card</button><button type="button" class="tui-color-picker__tab" role="tab" aria-selected="false" data-color-picker-tab="slider"${disabledAttr}>Slider</button><button type="button" class="tui-color-picker__tab" role="tab" aria-selected="false" data-color-picker-tab="color-disc"${disabledAttr}>Color disc</button></div><button type="button" class="tui-color-picker__mode" data-color-picker-mode aria-label="颜色模式：HSB"${disabledAttr}><span data-slot="mode" data-typography-role="body-l">HSB</span><span class="tui-color-picker__mode-icon" aria-hidden="true"></span></button><div class="tui-color-picker__controls">${colorPickerTrack("hue", "Hue", 360, 360)}${colorPickerTrack("saturation", "Saturation", 360, 360)}${colorPickerTrack("brightness", "Brightness", 360, 360)}${colorPickerTrack("alpha", "Alpha", 100, 100)}</div><div class="tui-color-picker__divider" role="separator"></div><div class="tui-color-picker__summary"><span class="tui-color-picker__summary-main"><span class="tui-color-picker__swatch" data-slot="preview" aria-label="当前颜色"></span><button type="button" class="tui-color-picker__eyedropper" data-slot="eyedropper" aria-label="吸取颜色"${disabledAttr}>${colorPickerEyedropper}</button></span><label class="tui-color-picker__hex" data-slot="hex"><span data-typography-role="body-s">Hex: #</span><input class="tui-color-picker__hex-input" type="text" value="${hex}" maxlength="6" inputmode="text" aria-label="Hex color" data-color-picker-hex${disabledAttr} /></label></div><div class="tui-color-picker__favorites" data-slot="favorites"><span class="tui-color-picker__favorites-label" data-typography-role="body-s">collect</span><div class="tui-color-picker__favorites-grid">${favorites.map((color, index) => index === 0 ? `<button type="button" class="tui-color-picker__favorite" data-color-value="${color}" aria-label="收藏色 ${color}" style="--tui-color-picker-swatch:var(--color-function-warning-100)"${disabledAttr}></button>` : index === 1 ? `<button type="button" class="tui-color-picker__favorite tui-color-picker__favorite--add" data-color-picker-add aria-label="添加收藏色"${disabledAttr}>+</button>` : `<button type="button" class="tui-color-picker__favorite" data-color-value="${color}" aria-label="收藏色 ${color}"${disabledAttr}></button>`).join("")}</div></div></section>`;
};

const componentId = "color-picker";
const renderer = colorPicker;
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["colorPickerEyedropper"] = colorPickerEyedropper;
__exports["colorPickerTrack"] = colorPickerTrack;
__exports["colorPicker"] = colorPicker;
__exports["componentId"] = componentId;
__exports["render"] = render;
},
69:(__exports,__require)=>{
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(11); const attrs = __imp1["attrs"];

const inputOtp = () => `<fieldset class="tui-component tui-input-otp" ${attrs("input-otp", "Input OTP/Default")}><legend data-typography-role="body-m">验证码</legend><div class="tui-input-otp__cells">${[1, 2, 3, 4, 5, 6].map((n) => `<input class="tui-input-otp__cell" type="text" inputmode="numeric" maxlength="1" aria-label="第 ${n} 位验证码" data-typography-role="body-l" />`).join("")}</div><small data-typography-role="body-s">请输入 6 位验证码</small></fieldset>`;

const componentId = "input-otp";
const renderer = inputOtp;
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["inputOtp"] = inputOtp;
__exports["componentId"] = componentId;
__exports["render"] = render;
},
70:(__exports,__require)=>{
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(11); const attrs = __imp1["attrs"];

const kbd = () => `<kbd class="tui-component tui-kbd" ${attrs("kbd", "Kbd/Default")} data-typography-role="body-m">⌘ K</kbd>`;

const componentId = "kbd";
const renderer = kbd;
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["kbd"] = kbd;
__exports["componentId"] = componentId;
__exports["render"] = render;
},
71:(__exports,__require)=>{
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(11); const attrs = __imp1["attrs"];

const chart = () => `<figure class="tui-component tui-chart" ${attrs("chart", "Chart/Default")}><figcaption data-typography-role="title-s">项目趋势</figcaption><svg class="tui-chart__svg" viewBox="0 0 240 96" role="img" aria-label="项目趋势图" data-svg-role="chart"><path d="M8 78L52 58L96 64L140 32L184 42L232 14" fill="none" stroke="currentColor" stroke-width="1.5" /><path d="M8 80H232" fill="none" stroke="currentColor" stroke-width="1" opacity=".24" /></svg><span data-typography-role="body-s">本周完成度 84%</span></figure>`;

const componentId = "chart";
const renderer = chart;
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["chart"] = chart;
__exports["componentId"] = componentId;
__exports["render"] = render;
},
72:(__exports,__require)=>{
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(11); const attrs = __imp1["attrs"];
const __imp2 = __require(16); const icon = __imp2["icon"];
const __imp3 = __require(73); const calendarWeekMarkup = __imp3["calendarWeekMarkup"]; const calendarDayMarkup = __imp3["calendarDayMarkup"];

const calendar = ({ selectedDay = "7", size = "default", eventDays, className = "" } = {}) => {
  const isSmall = size === "small";
  const titleRole = isSmall ? "body-l" : "title-s";
  const cellRole = isSmall ? "body-s" : "body-l";
  const iconSize = isSmall ? 16 : 20;
  const classes = ["tui-component", "tui-calendar", isSmall ? "tui-calendar--small" : "", className].filter(Boolean).join(" ");
  const sizeAttr = isSmall ? ' data-size="small"' : "";
  return `<section class="${classes}" ${attrs("calendar", isSmall ? "Calendar/Small" : "Calendar/Default", isSmall ? "small" : "default", "default", sizeAttr)}><header><button class="tui-icon-button tui-calendar__prev" type="button" aria-label="上个月">${icon("navigation/chevron-right", iconSize)}</button><strong data-typography-role="${titleRole}">2026 年 08 月</strong><button class="tui-icon-button tui-calendar__next" type="button" aria-label="下个月">${icon("navigation/chevron-right", iconSize)}</button></header>${calendarWeekMarkup("tui-calendar__week", cellRole)}${calendarDayMarkup("tui-calendar__days", selectedDay, cellRole, eventDays)}</section>`;
};

const componentId = "calendar";
const renderer = calendar;
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["calendar"] = calendar;
__exports["componentId"] = componentId;
__exports["render"] = render;
},
73:(__exports,__require)=>{
const calendarDays = [
  "27", "28", "29", "30", "31", "1", "2",
  "3", "4", "5", "6", "7", "8", "9",
  "10", "11", "12", "13", "14", "15", "16",
  "17", "18", "19", "20", "21", "22", "23",
  "24", "25", "26", "27", "28", "29", "30",
  "31", "1", "2", "3", "4", "5", "6"
];

const calendarWeekdays = ["一", "二", "三", "四", "五", "六", "日"];

const calendarWeekMarkup = (className = "tui-calendar__week", typographyRole = "body-l") =>
  `<div class="${className}" data-typography-role="${typographyRole}">${calendarWeekdays.map((day) => `<span data-typography-role="${typographyRole}">${day}</span>`).join("")}</div>`;

const DEFAULT_CALENDAR_EVENT_DAYS = ["3", "7", "12", "18", "24"];

const calendarDayMarkup = (className = "tui-calendar__days", selectedDay = "7", typographyRole = "body-l", eventDays = DEFAULT_CALENDAR_EVENT_DAYS, todayDay = "7") => {
  const events = new Set((Array.isArray(eventDays) ? eventDays : []).map(String));
  return `<div class="${className}" role="grid">${calendarDays.map((day, i) => {
    const inCurrentMonth = i >= 5 && i <= 35;
    const isToday = inCurrentMonth && day === String(todayDay);
    const isSelected = inCurrentMonth && day === String(selectedDay);
    const hasEvent = inCurrentMonth && events.has(day);
    const classes = [
      !inCurrentMonth ? "is-outside" : "",
      isToday ? "is-today" : "",
      isSelected ? "is-selected" : "",
      hasEvent ? "has-event" : ""
    ].filter(Boolean).join(" ");
    const extra = [
      !inCurrentMonth ? ' data-outside-month="true"' : "",
      isToday ? ' data-today="true" aria-current="date"' : "",
      hasEvent ? ' data-has-event="true"' : ""
    ].join("");
    return `<button type="button" role="gridcell" class="${classes}" data-day="${day}"${extra} data-typography-role="${typographyRole}">${day}</button>`;
  }).join("")}</div>`;
};

__exports["calendarDays"] = calendarDays;
__exports["calendarWeekdays"] = calendarWeekdays;
__exports["calendarWeekMarkup"] = calendarWeekMarkup;
__exports["DEFAULT_CALENDAR_EVENT_DAYS"] = DEFAULT_CALENDAR_EVENT_DAYS;
__exports["calendarDayMarkup"] = calendarDayMarkup;
},
74:(__exports,__require)=>{
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(75); const picker = __imp1["picker"];
const __imp2 = __require(72); const calendar = __imp2["calendar"];

const datePicker = ({
  label = "日期",
  value = "2026-08-07"
} = {}) => picker(
  "date-picker",
  "Date Picker/Default",
  label,
  value,
  "field/calendar",
  `${calendar({ className: "tui-calendar--embedded" })}<footer><button type="button" data-action="clear" data-typography-role="body-l">清除</button><button type="button" data-action="today" data-typography-role="body-l">今天</button></footer>`
);

const componentId = "date-picker";
const renderer = (options = {}) => datePicker(options);
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["datePicker"] = datePicker;
__exports["componentId"] = componentId;
__exports["render"] = render;
},
75:(__exports,__require)=>{
const __imp0 = __require(11); const attrs = __imp0["attrs"];
const __imp1 = __require(6); const escapeHtml = __imp1["escapeHtml"];
const __imp2 = __require(16); const icon = __imp2["icon"];

const picker = (id, logicalName, label, value, iconName, panel) => `<div class="tui-component tui-picker" ${attrs(id, logicalName)}><label data-typography-role="body-m">${escapeHtml(label)}</label><button class="tui-picker__trigger" type="button" aria-haspopup="dialog" aria-expanded="false"><span data-slot="value" data-typography-role="body-l">${escapeHtml(value)}</span>${icon(iconName, 20)}</button><div class="tui-picker__panel" role="dialog" hidden>${panel}</div></div>`;

__exports["picker"] = picker;
},
76:(__exports,__require)=>{
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(75); const picker = __imp1["picker"];
const __imp2 = __require(6); const escapeHtml = __imp2["escapeHtml"];

const timePicker = ({
  label = "时间",
  value = "09:30"
} = {}) => {
  const [selectedHour = "09", selectedMinute = "30"] = String(value).split(":");
  const hours = [...new Set(["08", "09", "10", selectedHour])].sort();
  const minutes = [...new Set(["25", "30", "35", selectedMinute])].sort();
  const panel = `<div class="tui-picker__columns"><div><span data-typography-role="body-s">时</span>${hours.map((d) => `<button type="button" data-time-hour="${escapeHtml(d)}" data-typography-role="body-l" class="${d === selectedHour ? "is-selected" : ""}">${escapeHtml(d)}</button>`).join("")}</div><b data-typography-role="body-l">:</b><div><span data-typography-role="body-s">分</span>${minutes.map((d) => `<button type="button" data-time-minute="${escapeHtml(d)}" data-typography-role="body-l" class="${d === selectedMinute ? "is-selected" : ""}">${escapeHtml(d)}</button>`).join("")}</div></div><footer><button type="button" data-action="clear" data-typography-role="body-l">清除</button><button type="button" data-action="confirm" data-typography-role="body-l">确定</button></footer>`;
  return picker("time-picker", "Time Picker/Default", label, value, "field/clock", panel);
};

const componentId = "time-picker";
const renderer = (options = {}) => timePicker(options);
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["timePicker"] = timePicker;
__exports["componentId"] = componentId;
__exports["render"] = render;
},
77:(__exports,__require)=>{
const __imp0 = __require(8); const renderMarkup = __imp0["renderMarkup"];
const __imp1 = __require(16); const icon = __imp1["icon"];
const __imp2 = __require(11); const attrs = __imp2["attrs"];
const __imp3 = __require(6); const escapeHtml = __imp3["escapeHtml"];

const slot = (value, fallback = "") => value === undefined || value === null ? fallback : String(value);

const attachmentActions = ({ disabled = false } = {}) => `<span class="tui-attachment__actions" data-slot="actions"><button class="tui-icon-button tui-attachment__menu-trigger" data-slot="menu-trigger" type="button" aria-label="打开附件操作菜单" aria-haspopup="menu" aria-expanded="false"${disabled ? " disabled" : ""}>${icon("navigation/chevron-down", 20)}</button><div class="tui-button-dropdown__menu tui-attachment__menu tui-advanced-menu__panel" data-slot="menu" role="menu" hidden><button class="tui-button-dropdown__item tui-advanced-menu__item" type="button" role="menuitem" data-action="open" data-typography-role="body-l">打开</button><button class="tui-button-dropdown__item tui-advanced-menu__item" type="button" role="menuitem" data-action="save-as" data-typography-role="body-l">另存为</button><button class="tui-button-dropdown__item tui-advanced-menu__item" type="button" role="menuitem" data-action="copy" data-typography-role="body-l">复制</button></div></span>`;

const attachment = (options = {}) => {
  const { items, ...single } = options;
  if (Array.isArray(items)) {
    return `<div class="tui-component tui-attachment-list" data-component="attachment" data-logical-component="Attachment/Default" data-variant="collection" data-state="default" data-framework="html" role="list">${items.map((item) => attachment(item)).join("")}</div>`;
  }
  const { type = "PDF", name = "项目说明.pdf", meta = "2.4 MB · 已上传", leading, content, actions, disabled = false } = single;
  return `<article class="tui-component tui-attachment" ${attrs("attachment", "Attachment/Default", "default", disabled ? "disabled" : "default")}${disabled ? " aria-disabled=\"true\"" : ""}>${slot(leading, `<span class="tui-attachment__type" data-slot="leading" data-typography-role="body-s">${escapeHtml(type)}</span>`)}${slot(content, `<div data-slot="content"><strong data-slot="title" data-typography-role="subtitle-s">${escapeHtml(name)}</strong><small data-slot="description" data-typography-role="body-s">${escapeHtml(meta)}</small></div>`)}${slot(actions, attachmentActions({ disabled }))}</article>`;
};

const componentId = "attachment";
const renderer = attachment;
const render = (options) => renderMarkup(componentId, options, renderer);
__exports.default = render;

__exports["slot"] = slot;
__exports["attachmentActions"] = attachmentActions;
__exports["attachment"] = attachment;
__exports["componentId"] = componentId;
__exports["render"] = render;
},
78:(__exports,__require)=>{
__exports["renderInputGallery"] = renderInputGallery;
__exports["renderSearchGallery"] = renderSearchGallery;
__exports["renderSidebarGallery"] = renderSidebarGallery;
__exports["renderListCardGallery"] = renderListCardGallery;
__exports["renderRuntimeHtmlComponent"] = renderRuntimeHtmlComponent;
__exports["renderButtonGallery"] = renderButtonGallery;
const __imp0 = __require(21); const sidebarItemState = __imp0["sidebarItemState"]; const sidebarState = __imp0["sidebarState"];
const __imp1 = __require(46); const badgeState = __imp1["badgeState"];
const __imp2 = __require(47); const statusTagState = __imp2["statusTagState"];
const __imp3 = __require(24); const primaryNavigationItemState = __imp3["primaryNavigationItemState"]; const renderPrimaryNavigationBar = __imp3["renderPrimaryNavigationBar"];
const __imp4 = __require(6); const escapeHtml = __imp4["escapeHtml"];
const __imp5 = __require(55); const alertState = __imp5["alertState"];
const __imp6 = __require(57); const snackbarState = __imp6["snackbarState"];
const __imp7 = __require(58); const chipsState = __imp7["chipsState"];
const __imp8 = __require(12); const inputState = __imp8["inputState"];
const __imp9 = __require(18); const searchState = __imp9["searchState"];
const __imp10 = __require(9); const icon = __imp10["icon"];
const __imp11 = __require(11); const attrs = __imp11["attrs"];
const __imp12 = __require(7); const renderSplitDropdown = __imp12["renderSplitDropdown"]; const renderIconTextDropdown = __imp12["renderIconTextDropdown"]; const renderButton = __imp12["renderButton"];
const __imp13 = __require(26); const itemState = __imp13["itemState"];
const __imp14 = __require(29); const createTitlebarPreviewScenes = __imp14["createTitlebarPreviewScenes"];
const __imp15 = __require(28); const titlebarState = __imp15["titlebarState"];
const __imp16 = __require(31); const textareaState = __imp16["textareaState"];
const __imp17 = __require(32); const fieldState = __imp17["fieldState"];
const __imp18 = __require(5); const renderHtmlComponent = __imp18["renderHtmlComponent"]; const resolveHtmlRendererKey = __imp18["resolveHtmlRendererKey"];
const __imp19 = __require(14); const selectState = __imp19["selectState"];
const __imp20 = __require(34); const comboboxState = __imp20["comboboxState"];
const __imp21 = __require(35); const nativeSelectState = __imp21["nativeSelectState"];
const __imp22 = __require(27); const checkboxState = __imp22["checkboxState"];
const __imp23 = __require(36); const radioState = __imp23["radioState"];
const __imp24 = __require(37); const radioGroupState = __imp24["radioGroupState"];
const __imp25 = __require(38); const switchState = __imp25["switchState"];
const __imp26 = __require(40); const numberSelectorState = __imp26["numberSelectorState"];
const __imp27 = __require(41); const tabsState = __imp27["tabsState"];
const __imp28 = __require(42); const subTabsState = __imp28["subTabsState"];
const __imp29 = __require(43); const treeViewState = __imp29["treeViewState"];
const __imp30 = __require(23); const disclosureState = __imp30["disclosureState"];
const __imp31 = __require(17); const avatarState = __imp31["avatarState"];
const __imp32 = __require(48); const tableState = __imp32["tableState"];
const __imp33 = __require(50); const paginationState = __imp33["paginationState"];
const __imp34 = __require(51); const breadcrumbState = __imp34["breadcrumbState"];
const __imp35 = __require(52); const progressState = __imp35["progressState"];
const __imp36 = __require(53); const emptyState = __imp36["emptyState"];
const __imp37 = __require(54); const labelState = __imp37["labelState"];
const __imp38 = __require(56); const tooltipState = __imp38["tooltipState"];

const badgeSpecimens = () => `<div class="tui-badge-group" aria-label="Badge 颜色示例">${badgeState({ label: "进行中", tone: "info" })}${badgeState({ label: "已完成", tone: "success" })}${badgeState({ label: "待处理", tone: "warning" })}${badgeState({ label: "错误", tone: "danger" })}${badgeState({ label: "未开始", tone: "neutral" })}</div>`;

const statusTagSpecimens = () => `<div class="tui-status-tag-group" aria-label="Status Tag 状态示例">${statusTagState({ label: "在线", tone: "success" })}${statusTagState({ label: "待处理", tone: "warning" })}${statusTagState({ label: "异常", tone: "danger" })}${statusTagState({ label: "同步中", tone: "info" })}${statusTagState({ label: "未知", tone: "neutral" })}</div>`;

const renderPrimaryNavigationItemGallery = () => {
  const scenarios = [
    [1, "1 个按钮"],
    [2, "2 个按钮"],
    [3, "3 个按钮"],
    [4, "4 个按钮"]
  ];
  return `<div class="tui-runtime-structural-grid" data-runtime-component="primary-navigation-item" style="display:grid;gap:12px;">${scenarios.map(([count, label]) => `<div class="tui-runtime-structural-cell" data-specimen="count-${count}"><span class="tui-runtime-surface-label">${label}</span><div style="width:240px;padding:8px 12px;border-radius:8px;background:var(--color-sidebar-bg,#f7f8fa);box-sizing:border-box;">${renderPrimaryNavigationBar({ count })}</div></div>`).join("")}</div>`;
};

const alertRuntimeState = ({ specimens = [] } = {}) => `<div class="tui-feedback-specimens" data-runtime-component="alert">${specimens.map((specimen) => `<div class="tui-feedback-specimen" data-specimen="${escapeHtml(specimen.id ?? specimen.variant)}"><span class="tui-runtime-surface-label">${escapeHtml(specimen.label ?? specimen.variant)}</span>${alertState({ tone: specimen.variant, title: specimen.action, message: specimen.message })}</div>`).join("")}</div>`;

const snackbarRuntimeState = ({ specimens = [] } = {}) => `<div class="tui-feedback-specimens" data-runtime-component="snackbar">${(specimens.length ? specimens : [{ id: "title-only", leftArea: "1" }, { id: "title-subtitle", leftArea: "2" }]).map((specimen) => {
  const titleSubtitle = specimen.leftArea === "2" || specimen.variant === "title-subtitle";
  return `<div class="tui-feedback-specimen" data-specimen="${escapeHtml(specimen.id ?? specimen.variant)}"><span class="tui-runtime-surface-label">${titleSubtitle ? "Title + Subtitle" : "Title"}</span>${snackbarState({ title: "Title", subtitle: titleSubtitle ? "Subtitle" : "", actionLabel: "文本按钮", leftArea: specimen.leftArea })}</div>`;
}).join("")}</div>`;

const chipsRuntimeState = () => `<div class="tui-runtime-chips-gallery" data-runtime-component="chips">${chipsState()}</div>`;

const stateLabel = (state) => ({ default: "Default", hover: "Hover", pressed: "Pressed", focus: "Focus", filled: "Filled", disabled: "Disabled", error: "Error" }[state] ?? state);

function renderInputGallery() {
  const states = ["default", "hover", "focus", "filled", "disabled", "error"];
  const context = (surface, label) => `<section class="tui-runtime-state-group" data-surface-context="${surface}"><span data-typography-role="body-m">${label}</span><div class="tui-runtime-state-grid">${states.map((state) => `<div class="tui-runtime-state-cell"><span data-typography-role="body-s">${stateLabel(state)}</span>${inputState({ surface, state, value: state === "filled" ? "客户端设计系统" : "", disabled: state === "disabled" })}</div>`).join("")}</div></section>`;
  return `<div class="tui-runtime-core-gallery tui-runtime-input-gallery" data-component="input-gallery" data-framework="html"><p class="tui-runtime-note">白色内容面使用灰色输入面；灰色内容面使用白色输入面。下面每个控件都是真实 HTML Input 适配器，状态由 data-state 驱动。</p>${context("white", "White content surface")}${context("gray", "Gray content surface")}</div>`;
}

function renderSearchGallery() {
  return `<div class="tui-runtime-core-gallery tui-runtime-search-gallery" data-component="search-gallery" data-framework="html"><p class="tui-runtime-note">Search 与 Input 共享 Surface 规则，输入、清除和 disabled 都由真实 DOM 控件提供。</p><div class="tui-runtime-surface-grid"><div class="tui-runtime-state-cell"><span data-typography-role="body-s">White content surface</span>${searchState({ surface: "white" })}</div><div class="tui-runtime-state-cell"><span data-typography-role="body-s">Gray content surface</span>${searchState({ surface: "gray" })}</div><div class="tui-runtime-state-cell"><span data-typography-role="body-s">Filled</span>${searchState({ surface: "white", state: "filled", value: "搜索项目" })}</div><div class="tui-runtime-state-cell"><span data-typography-role="body-s">Disabled</span>${searchState({ surface: "white", disabled: true })}</div></div></div>`;
}

function renderSidebarGallery() {
  return `<div class="tui-runtime-core-gallery tui-runtime-sidebar-gallery"><p class="tui-runtime-note">每一行独立使用 Sidebar Item 身份，列表与分组只负责布局。</p>${sidebarState({items:[{label:"项目",count:24},{label:"Hover",state:"hover"},{label:"Pressed",state:"pressed"},{label:"Focus",state:"focus"},{label:"已选中",selected:true},{label:"Disabled",disabled:true}]})}${sidebarState({groups:[{label:"分组 A",items:[{label:"收件箱",count:12,selected:true}]},{label:"分组 B",items:[{label:"存档"}]}]})}</div>`;
}

function renderListCardGallery() {
  const card = (title, state) => `<button class="tui-component tui-list-card" type="button" ${attrs("list-card", "List Item/White Surface/Default", state === "selected" ? "selected" : "default", state)} aria-pressed="${state === "selected" ? "true" : "false"}"><span data-slot="leading">${icon("navigation/list")}</span><span class="tui-list-card__content"><span class="tui-list-card__title" data-slot="title" data-typography-role="title-s">${title}</span><span class="tui-list-card__description" data-slot="description" data-typography-role="body-m">刚刚更新 · 12 位成员</span></span><span class="tui-list-card__meta" data-slot="trailing" data-typography-role="body-m">${stateLabel(state)}</span></button>`;
  return `<div class="tui-runtime-core-gallery tui-runtime-list-card-gallery" data-component="list-card-gallery" data-framework="html"><p class="tui-runtime-note">List Card 使用相同的真实 DOM 组件展示 Default、Hover、Pressed、Focus、Selected 和 Disabled。</p><div class="tui-runtime-state-grid tui-runtime-state-grid--single">${["default", "hover", "pressed", "focus", "selected", "disabled"].map((state) => `<div class="tui-runtime-state-cell"><span>${stateLabel(state)}</span>${card(state === "selected" ? "已选中的项目" : "HarmonyOS 组件规范", state)}</div>`).join("")}</div></div>`;
}

function renderRuntimeHtmlComponent(id, options = {}) {
  const specimens = options.specimens ?? [{ id: "default", variant: "default", state: "default" }];
  if (id === "button") {
    const buttonCell = (label, variantId, content, className = "") => `<div class="tui-button-gallery__cell${className ? ` ${className}` : ""}"><span class="tui-button-gallery__label">${escapeHtml(label)}</span><button type="button" class="tui-button-gallery__id" data-copy-variant-id="${escapeHtml(variantId)}" title="点击复制 ID"><code>${escapeHtml(variantId)}</code></button>${content}</div>`;
    const sections = [
      {
        group: "Button/Text",
        title: "文字按钮（不带图标）｜重要 Primary → 次要 Secondary → 次要(黑字) Secondary Neutral → 文本 Ghost → 删除 Danger",
        gridClass: "tui-button-gallery__grid--five",
        cells: [
          buttonCell("重要 · 40px", "primary", renderButton({ label: "确认操作", variant: "primary", size: "standard", mode: "text" })),
          buttonCell("次要 · 40px", "secondary", renderButton({ label: "次要操作", variant: "secondary", size: "standard", mode: "text" })),
          buttonCell("次要(黑字) · 40px", "secondary-neutral", renderButton({ label: "次要操作", variant: "secondary-neutral", size: "standard", mode: "text" })),
          buttonCell("文本 · 40px", "ghost", renderButton({ label: "文本操作", variant: "ghost", size: "standard", mode: "text" })),
          buttonCell("删除 · 40px", "danger", renderButton({ label: "删除项目", variant: "danger", size: "standard", mode: "text" })),
          buttonCell("重要 · 28px", "small-primary", renderButton({ label: "确认操作", variant: "primary", size: "small", mode: "text" })),
          buttonCell("次要 · 28px", "small-secondary", renderButton({ label: "次要操作", variant: "secondary", size: "small", mode: "text" })),
          buttonCell("次要(黑字) · 28px", "small-secondary-neutral", renderButton({ label: "次要操作", variant: "secondary-neutral", size: "small", mode: "text" })),
          buttonCell("文本 · 28px", "small-ghost", renderButton({ label: "文本操作", variant: "ghost", size: "small", mode: "text" })),
          buttonCell("删除 · 28px", "small-danger", renderButton({ label: "删除项目", variant: "danger", size: "small", mode: "text" }))
        ]
      },
      {
        group: "Button/IconText",
        title: "图标文字按钮（带图标）｜重要 Primary → 次要 Secondary → 次要(黑字) Secondary Neutral → 文本 Ghost",
        gridClass: "tui-button-gallery__grid--four",
        cells: [
          buttonCell("重要 · 40px", "icon-text-primary", renderButton({ label: "确认创建", variant: "primary", size: "standard", mode: "icon-text", iconName: "action/add" })),
          buttonCell("次要 · 40px", "icon-text-secondary", renderButton({ label: "新建项目", variant: "secondary", size: "standard", mode: "icon-text", iconName: "action/add" })),
          buttonCell("次要(黑字) · 40px", "icon-text-secondary-neutral", renderButton({ label: "新建项目", variant: "secondary-neutral", size: "standard", mode: "icon-text", iconName: "action/add" })),
          buttonCell("文本 · 40px", "icon-text-ghost", renderButton({ label: "工具栏操作", variant: "ghost", size: "standard", mode: "icon-text", iconName: "action/settings" })),
          buttonCell("重要 · 28px", "small-icon-text-primary", renderButton({ label: "确认创建", variant: "primary", size: "small", mode: "icon-text", iconName: "action/add" })),
          buttonCell("次要 · 28px", "small-icon-text-secondary", renderButton({ label: "新建", variant: "secondary", size: "small", mode: "icon-text", iconName: "action/add" })),
          buttonCell("次要(黑字) · 28px", "small-icon-text-secondary-neutral", renderButton({ label: "新建", variant: "secondary-neutral", size: "small", mode: "icon-text", iconName: "action/add" })),
          buttonCell("文本 · 28px", "small-icon-text-ghost", renderButton({ label: "筛选", variant: "ghost", size: "small", mode: "icon-text", iconName: "action/filter" })),
          buttonCell("次要 · 下拉 · 40px", "icon-text-secondary-dropdown", renderIconTextDropdown({ variant: "secondary", label: "新建项目", iconName: "action/add", menuItems: ["新建文档", "新建表格", "从模板创建"] })),
          buttonCell("次要(黑字) · 下拉 · 40px", "icon-text-secondary-neutral-dropdown", renderIconTextDropdown({ variant: "secondary-neutral", label: "新建项目", iconName: "action/add", menuItems: ["新建文档", "新建表格", "从模板创建"] }))
        ]
      },
      {
        group: "Button/IconOnly",
        title: "纯图标按钮（Icon Only）｜Ghost → Secondary → Secondary（蓝图标）",
        gridClass: "tui-button-gallery__grid--three",
        cells: [
          buttonCell("Ghost · 40×40", "icon-ghost", renderButton({ label: "更多操作", variant: "ghost", size: "standard", mode: "icon", iconName: "action/more" }), "tui-button-gallery__cell--icon"),
          buttonCell("Secondary · 40×40", "icon-secondary", renderButton({ label: "图标操作", variant: "secondary", size: "standard", mode: "icon", iconName: "action/close" }), "tui-button-gallery__cell--icon"),
          buttonCell("Secondary 蓝图标 · 40×40", "icon-secondary-brand", renderButton({ label: "新建", variant: "secondary-brand", size: "standard", mode: "icon", iconName: "action/add" }), "tui-button-gallery__cell--icon"),
          buttonCell("Ghost · 28×28", "small-icon-ghost", renderButton({ label: "更多", variant: "ghost", size: "small", mode: "icon", iconName: "action/more" }), "tui-button-gallery__cell--icon"),
          buttonCell("Secondary · 28×28", "small-icon-secondary", renderButton({ label: "图标操作", variant: "secondary", size: "small", mode: "icon", iconName: "action/close" }), "tui-button-gallery__cell--icon"),
          buttonCell("Secondary 蓝图标 · 28×28", "small-icon-secondary-brand", renderButton({ label: "新建", variant: "secondary-brand", size: "small", mode: "icon", iconName: "action/add" }), "tui-button-gallery__cell--icon")
        ]
      },
      {
        group: "Button/SplitDropdown",
        title: "分裂下拉按钮（Split Dropdown · 40px）",
        gridClass: "tui-button-gallery__grid--two",
        cells: [
          buttonCell("图标 + 文字 · 40px", "split-dropdown", renderSplitDropdown({ iconOnly: false, variant: "ghost", label: "导出文件", iconName: "action/download" })),
          buttonCell("纯图标 · 40px", "split-dropdown-icon", renderSplitDropdown({ iconOnly: true, variant: "ghost", label: "刷新", iconName: "action/refresh", menuItems: ["重新加载", "同步数据", "清理缓存并刷新"] }))
        ]
      }
    ];
    return `<div class="tui-button-gallery" data-runtime-component="button" data-component="button" data-logical-component="Button/Module/Complete" data-framework="html">${sections.map(({ group, title, gridClass, cells }) => `<section class="tui-button-gallery__section" data-logical-group="${group}">${sectionRule(title)}<div class="tui-button-gallery__grid ${gridClass}">${cells.join("")}</div></section>`).join("")}</div>`;
  }
  if (id === "input") {
    const surfaces = ["white", "gray"];
    const filled = surfaces.map((surface) => `<div data-surface-context="${surface}"><span class="tui-runtime-surface-label">${surface === "white" ? "白色内容面 · 灰色输入面" : "灰色内容面 · 白色输入面"}</span>${inputState({ surface, state: "default", placeholder: "项目名称" })}</div>`).join("");
    const underlineText = inputState({
      surface: "gray",
      variant: "underline-text",
      label: "会议主题",
      placeholder: "请输入会议主题",
      trailingSelect: { value: "全部", items: ["全部", "主题", "内容"] }
    });
    const underlinePeople = inputState({
      surface: "gray",
      variant: "underline-people",
      label: "参与成员",
      placeholder: "输入姓名、工号或邮箱",
      tags: []
    });
    return `<div class="tui-runtime-core-gallery"><section><span class="tui-runtime-surface-label">填充输入框（Filled）</span><div class="tui-runtime-surface-pair">${filled}</div></section><section><span class="tui-runtime-surface-label">底线输入框（Underline）</span><div class="tui-runtime-surface-pair"><div data-surface-context="white"><span class="tui-runtime-surface-label">底线文本输入框 · 无下拉（带右侧 28px 白底选择器）</span>${underlineText}</div><div data-surface-context="white"><span class="tui-runtime-surface-label">底线联系人输入框 · 点击即弹「最近联系人」并支持筛选转 Chips</span>${underlinePeople}</div></div></section></div>`;
  }
  if (id === "search") return `<div class="tui-runtime-surface-pair tui-runtime-search-pair"><div data-surface-context="white"><span class="tui-runtime-surface-label">白色内容面 · 灰色搜索面 · Search · Scoped + 高级</span>${searchState({ surface: "white", state: "default", placeholder: "搜索项目", scopeOptions: ["全部", "标题", "内容"], advancedSearch: true })}</div><div data-surface-context="gray"><span class="tui-runtime-surface-label">灰色内容面 · 白色搜索面 · Search · Scoped + 高级</span>${searchState({ surface: "gray", state: "default", placeholder: "搜索项目", scopeOptions: ["全部", "标题", "内容"], advancedSearch: true })}</div></div>`;
  if (id === "primary-navigation-item") return `<div class="tui-runtime-core-gallery tui-runtime-primary-navigation-gallery"><p class="tui-runtime-note">一级导航（Primary Navigation Item）支持 1 / 2 / 3 / 4 个按钮 4 种变体场景，统一用于左侧导航 Block 底部。</p>${renderPrimaryNavigationItemGallery()}</div>`;
  if (id === "sidebar") {
    const expandedSidebar = sidebarState({
      items: [
        { label: "项目", selected: true, count: 24 },
        { label: "最近访问", icon: "navigation/recent" },
        { label: "与我共享", icon: "action/more", children: ["全部共享", "我发起的", "已归档"] }
      ]
    });
    const collapsedSidebar = sidebarState({
      collapsed: true,
      items: [
        { label: "项目", selected: true, count: 24 },
        { label: "最近访问", icon: "navigation/recent" },
        { label: "与我共享", icon: "action/more", children: ["全部共享", "我发起的", "已归档"] }
      ]
    });
    const noIconSidebar = sidebarState({
      showIcon: false,
      items: [
        { label: "电子邮件账号", selected: true },
        { label: "签名档" },
        { label: "自动归档" }
      ]
    });
    return `<div class="tui-runtime-surface-pair"><div><span class="tui-runtime-surface-label">展开态 · Default</span>${expandedSidebar}</div><div><span class="tui-runtime-surface-label">展开态无图标 · No Icon</span>${noIconSidebar}</div><div><span class="tui-runtime-surface-label">折叠态 · Collapsed（40×40 · 含二级菜单悬停/点击）</span>${collapsedSidebar}</div></div>`;
  }
  if (id === "list-card") {
    const listItem = (options) => itemState({ id: "list-card", logicalName: "List Item/White Surface/Default", ...options });
    return `<div class="tui-list-card-group" role="list">${listItem({ title: "项目设置", lines: 1, trailing: "text-arrow", trailingText: "详情" })}${listItem({ title: "成员权限", description: "管理角色和访问范围", lines: 2, trailing: "icon" })}${listItem({ title: "通知方式", description: "邮件通知", supporting: "已同步到云端", lines: 3, trailing: "radio" })}${listItem({ title: "自动同步", lines: 1, trailing: "switch" })}${listItem({ title: "项目归档", lines: 1, trailing: "checkbox" })}${listItem({ title: "更新动态", lines: 1, trailing: "notification-arrow" })}${listItem({ title: "电子邮件账号", lines: 1, trailingSlot: `<span class="tui-item__trailing" data-slot="trailing">${selectState({ size: "standard", surface: "gray", label: "", showLabel: false, value: "zhaobohai@huawei.com", items: ["zhaobohai@huawei.com", "zhaobohai@coremail.cn"] })}</span>` })}</div>`;
  }
  if (id === "titlebar") {
    const scenes = createTitlebarPreviewScenes();
    const defaultSize = scenes.find((entry) => entry.size === "large") ?? scenes[0];
    const defaultScene = defaultSize.scenes.find((entry) => entry.layout === "three-column") ?? defaultSize.scenes[0];
    return `
      <div class="gallery-block-primary-nav-demo" data-titlebar-demo>
        <div class="pattern-toolbar gallery-block-primary-nav-toolbar">
          <div class="pattern-toolbar__controls">
            <div class="pattern-toolbar__group" data-titlebar-size-group>
              <span class="pattern-toolbar__label">尺寸</span>
              ${renderHtmlComponent("segmented-button", { label: "Titlebar 尺寸", options: ["S · 40px", "M · 56px", "L · 64px", "XL · 72px"], value: "L · 64px" })}
            </div>
            <div class="pattern-toolbar__group" data-titlebar-layout-group>
              <span class="pattern-toolbar__label">布局</span>
              ${renderHtmlComponent("segmented-button", { label: "Titlebar 布局", options: ["单栏", "两栏", "三栏"], value: "三栏" })}
            </div>
            <div class="pattern-toolbar__group" data-titlebar-unfocus-group>
              ${renderHtmlComponent("switch", { label: "失焦状态", checked: false })}
            </div>
            <div class="pattern-toolbar__group" data-titlebar-leading-select-group>
              ${renderHtmlComponent("switch", { label: "前置选择器", checked: false, disabled: true })}
            </div>
            <div class="pattern-toolbar__group" data-titlebar-trailing-meta-group>
              ${renderHtmlComponent("switch", { label: "标题后说明", checked: false, disabled: true })}
            </div>
          </div>
        </div>
        <div class="tui-runtime-titlebar-gallery" data-titlebar-stage>
          <span class="tui-runtime-titlebar-scenario-slots" data-titlebar-desc>${escapeHtml(defaultScene.description)}</span>
          <div class="tui-runtime-titlebar-layout-shell tui-runtime-titlebar-layout-shell--${defaultScene.columns}" data-titlebar-host data-window-frame>${defaultScene.segments.map((options) => titlebarState(options)).join("")}</div>
        </div>
      </div>
    `;
  }
  if (id === "textarea") return `<div class="tui-runtime-surface-pair tui-runtime-textarea-pair"><div data-surface-context="white"><span class="tui-runtime-surface-label">白色内容面 · 灰色输入面</span>${textareaState({ surface: "white" })}</div><div data-surface-context="gray"><span class="tui-runtime-surface-label">灰色内容面 · 白色输入面</span>${textareaState({ surface: "gray" })}</div></div>`;
  if (id === "field") return fieldState({ surface: "white" });
  if (id === "calendar") return `<div class="tui-runtime-surface-pair" style="align-items:flex-start;gap:24px;"><div data-surface-context="white"><span class="tui-runtime-surface-label">默认尺寸 · Calendar/Default</span>${renderHtmlComponent("calendar", { size: "default", selectedDay: "7" })}</div><div data-surface-context="white" style="width:220px;"><span class="tui-runtime-surface-label">小尺寸 · Calendar/Small（24×24）</span>${renderHtmlComponent("calendar", { size: "small", selectedDay: "7" })}</div></div>`;
  if (id === "form-field") return `<div class="tui-runtime-form-field-states"><div data-surface-context="white"><span class="tui-runtime-surface-label">默认 · 白色内容面 / 灰色输入面</span>${renderHtmlComponent("form-field", { surface: "white", control: "input" })}</div><div data-surface-context="gray"><span class="tui-runtime-surface-label">默认 · 灰色内容面 / 白色输入面</span>${renderHtmlComponent("form-field", { surface: "gray", control: "input" })}</div><div data-surface-context="white"><span class="tui-runtime-surface-label">必填 · 白色内容面 / 灰色选择面</span>${renderHtmlComponent("form-field", { surface: "white", control: "select", required: true })}</div><div data-surface-context="gray"><span class="tui-runtime-surface-label">必填 · 灰色内容面 / 白色选择面</span>${renderHtmlComponent("form-field", { surface: "gray", control: "select", required: true })}</div><div data-surface-context="white"><span class="tui-runtime-surface-label">错误 · 白色内容面 / 灰色输入面</span>${renderHtmlComponent("form-field", { surface: "white", control: "input", error: "项目名称不能为空", value: "" })}</div><div data-surface-context="gray"><span class="tui-runtime-surface-label">错误 · 灰色内容面 / 白色输入面</span>${renderHtmlComponent("form-field", { surface: "gray", control: "input", error: "项目名称不能为空", value: "" })}</div><div data-surface-context="gray"><span class="tui-runtime-surface-label">横向标题 + 底线标签输入框（Tag Entry · 间距 16px）</span>${renderHtmlComponent("form-field", { surface: "gray", control: "tag-entry", label: "参与成员", placeholder: "输入姓名后按 Enter", options: ["林娜", "王昊", "陈佳", "周明"], tags: ["林娜"] })}</div><div data-surface-context="white"><span class="tui-runtime-surface-label">只读表单 · Readonly（标题二级色 / 文本一级色 / 间距 24px）</span>${renderHtmlComponent("form-field", { surface: "white", control: "readonly", label: "工号", value: "00518231" })}${renderHtmlComponent("form-field", { surface: "white", control: "readonly", label: "部门", value: "陕西代表处" })}</div></div>`;
  if (id === "dropdown-menu") {
    return `
      <div class="gallery-block-primary-nav-demo" data-dropdown-demo>
        <div class="pattern-toolbar gallery-block-primary-nav-toolbar">
          <div class="pattern-toolbar__controls">
            <div class="pattern-toolbar__group" data-dropdown-variant-group>
              <span class="pattern-toolbar__label">样式</span>
              ${renderHtmlComponent("segmented-button", { label: "Dropdown Menu 样式", options: ["常规菜单", "联系人菜单"], value: "常规菜单" })}
            </div>
            <div class="pattern-toolbar__group" data-dropdown-icon-group>
              ${renderHtmlComponent("switch", { label: "前置图标", checked: true })}
            </div>
            <div class="pattern-toolbar__group" data-dropdown-submenu-group>
              ${renderHtmlComponent("switch", { label: "二级菜单", checked: true })}
            </div>
            <div class="pattern-toolbar__group" data-dropdown-title-group hidden>
              ${renderHtmlComponent("switch", { label: "显示标题", checked: true })}
            </div>
          </div>
        </div>
        <div data-dropdown-host>
          ${renderHtmlComponent("dropdown-menu", {
            panelOnly: true,
            items: [
              { label: "新建项目", icon: "action/add" },
              { label: "导入文件", icon: "action/download", hasSubmenu: true, submenu: [{ label: "从本地导入" }, { label: "从云端同步" }] },
              { label: "导出设置", icon: "action/settings" }
            ]
          })}
        </div>
      </div>
    `;
  }
  if (id === "context-menu") {
    return `
      <div class="tui-runtime-core-gallery" data-runtime-component="context-menu">
        <p class="tui-runtime-note">默认带前置图标变体，与 Dropdown Menu 共享同一套面板与菜单项内核。可在下方触发区域右键呼出，或直接查看展开后的菜单面板。</p>
        <div class="tui-runtime-surface-pair">
          <div>
            <span class="tui-runtime-surface-label">展开菜单面板（带前置图标）</span>
            ${renderHtmlComponent("context-menu", { panelOnly: true })}
          </div>
          <div>
            <span class="tui-runtime-surface-label">右键 / 点击呼出</span>
            ${renderHtmlComponent("context-menu", {})}
          </div>
        </div>
      </div>
    `;
  }
  if (id === "select") return `<div class="tui-runtime-surface-pair"><div data-surface-context="white"><span class="tui-runtime-surface-label">标准尺寸 · 白色内容面 / 灰色选择面</span>${selectState({ id: "select", surface: "white" })}</div><div data-surface-context="gray"><span class="tui-runtime-surface-label">标准尺寸 · 灰色内容面 / 白色选择面</span>${selectState({ id: "select", surface: "gray" })}</div><div data-surface-context="white"><span class="tui-runtime-surface-label">小尺寸 · 28px · body-m（白色内容面）</span>${selectState({ id: "select", size: "small", surface: "white" })}</div><div data-surface-context="gray"><span class="tui-runtime-surface-label">小尺寸 · 28px · body-m（灰色内容面）</span>${selectState({ id: "select", size: "small", surface: "gray" })}</div></div>`;
  if (id === "combobox") return comboboxState();
  if (id === "native-select") return nativeSelectState();
  if (id === "checkbox") return checkboxState();
  if (id === "radio") return `<div class="tui-runtime-structural-grid" data-runtime-component="radio">${radioState({ checked: false, label: "未选中", value: "unselected" })}${radioState({ checked: true, label: "已选中", value: "selected" })}</div>`;
  if (id === "radio-group") return radioGroupState();
  if (id === "switch") return `<div class="tui-runtime-structural-grid" data-runtime-component="switch">${switchState({ label: "默认关闭", description: "未开启", checked: false })}${switchState({ label: "默认开启", description: "已开启", checked: true })}${switchState({ label: "禁用关闭", description: "不可切换", checked: false, disabled: true })}${switchState({ label: "禁用开启", description: "不可切换", checked: true, disabled: true })}</div>`;
  if (id === "segmented-button") return renderHtmlComponent(id, options);
  if (id === "number-selector") return numberSelectorState();
  if (id === "tabs") return tabsState();
  if (id === "sub-tabs") return `<div class="tui-runtime-sub-tabs-sizes"><div><span class="tui-runtime-surface-label">默认尺寸</span>${subTabsState()}</div><div><span class="tui-runtime-surface-label">小尺寸 · 28px</span>${subTabsState({ size: "small" })}</div></div>`;
  if (id === "tree-view") return treeViewState();
  if (id === "accordion") {
    return `<div class="tui-disclosure-group" data-runtime-component="accordion"><div><span class="tui-runtime-surface-label">无背景 · Default</span>${renderHtmlComponent("accordion", { title: "项目设置", detail: "基础信息、成员与通知方式", contentId: "accordion-default-preview" })}</div><div><span class="tui-runtime-surface-label">带背景 · Filled（--color-neutral-dark-05）</span>${renderHtmlComponent("accordion", { title: "今天（2）", detail: "包含 2 项待处理记录", filled: true, contentId: "accordion-filled-preview" })}</div></div>`;
  }
  if (id === "collapsible") return renderHtmlComponent("collapsible", options);
  if (id === "avatar") return `<div class="tui-runtime-avatar-pair"><div><span class="tui-runtime-surface-label">32 × 32 · 蓝色（内部）</span>${avatarState({ name: "林娜", email: "linna@company.com", size: 32, tone: "brand" })}</div><div><span class="tui-runtime-surface-label">40 × 40 · 蓝色（内部）</span>${avatarState({ name: "林娜", email: "linna@company.com", size: 40, tone: "brand" })}</div><div><span class="tui-runtime-surface-label">32 × 32 · 绿色（外部）</span>${avatarState({ name: "周明", email: "zhouming@partner.example", size: 32, tone: "green" })}</div><div><span class="tui-runtime-surface-label">40 × 40 · 绿色（外部）</span>${avatarState({ name: "David", email: "david@partner.example", size: 40, tone: "green" })}</div><div><span class="tui-runtime-surface-label">32 × 32 · 灰色（中性）</span>${avatarState({ name: "alice@company.com", size: 32, tone: "neutral" })}</div><div><span class="tui-runtime-surface-label">40 × 40 · 灰色（中性）</span>${avatarState({ name: "alice@company.com", size: 40, tone: "neutral" })}</div></div>`;
  if (id === "badge") return badgeSpecimens();
  if (id === "status-tag") return statusTagSpecimens();
  if (id === "table") return tableState("table");
  if (id === "data-table") return tableState("data-table");
  if (id === "pagination") return paginationState();
  if (id === "breadcrumb") return breadcrumbState();
  if (id === "progress") return progressState();
  if (id === "empty") return emptyState();
  if (id === "label") return labelState();
  if (id === "alert") return alertRuntimeState({ specimens });
  if (id === "tooltip") return tooltipState();
  if (id === "snackbar") return snackbarRuntimeState({ specimens });
  if (id === "chips") return chipsRuntimeState({ specimens });
  if (id === "slider") return renderHtmlComponent("slider", { ...options, gallery: true });
  return resolveHtmlRendererKey(id) ? renderHtmlComponent(id, options) : `<p class="tui-runtime-framework-missing">HTML 适配器缺失：${escapeHtml(id)}</p>`;
}

const galleryCell = (name, content, className = "") => `<div class="tui-button-gallery__cell${className ? ` ${className}` : ""}"><span class="tui-button-gallery__label">${escapeHtml(name)}</span>${content}</div>`;

const sectionRule = (title) => `<div class="tui-button-gallery__rule"><span>${escapeHtml(title)}</span></div>`;

function renderButtonGallery() {
  const variants = [
    ["Primary", "primary", "确认操作"],
    ["Secondary", "secondary", "次要操作"],
    ["Ghost", "ghost", "文本操作"],
    ["Danger", "danger", "删除项目"]
  ];
  const sized = ["standard", "small"].map((size) => {
    const title = size === "standard" ? "Standard · 40px" : "Small · 28px";
    const cells = [false, true].flatMap((disabled) => variants.map(([name, variant, label]) => galleryCell(`${name}${disabled ? " · Disabled" : ""}`, renderButton({ label, variant, size, disabled }))));
    return `<section class="tui-button-gallery__section" data-logical-group="Button/Size/${size === "standard" ? "Standard" : "Small"}">${sectionRule(title)}<div class="tui-button-gallery__grid tui-button-gallery__grid--four">${cells.join("")}</div></section>`;
  }).join("");

  const iconTextDefault = [
    ["Primary", "primary", "action/add", "新建项目"],
    ["Secondary", "secondary", "action/download", "导出文件"],
    ["Ghost", "ghost", "action/settings", "更多设置"]
  ].map(([name, variant, iconName, label]) => galleryCell(name, renderButton({ label, variant, mode: "icon-text", iconName }))).join("");
  const iconTextDisabled = [
    ["Primary · Disabled", "primary", "action/add", "新建项目"],
    ["Secondary · Disabled", "secondary", "action/download", "导出文件"],
    ["Ghost · Disabled", "ghost", "action/settings", "更多设置"]
  ].map(([name, variant, iconName, label]) => galleryCell(name, renderButton({ label, variant, mode: "icon-text", iconName, disabled: true }))).join("");

  const iconButtons = [
    ["Ghost · Default", "ghost", "action/more", false],
    ["Secondary · Explicit", "secondary", "action/close", false],
    ["Ghost · Disabled", "ghost", "action/more", true],
    ["Secondary · Disabled", "secondary", "action/close", true]
  ].map(([name, variant, iconName, disabled]) => galleryCell(name, renderButton({ label: name, variant, mode: "icon", iconName, disabled }), "tui-button-gallery__cell--icon")).join("");

  const splitDefault = [
    galleryCell("Icon + Text · Independent actions", renderSplitDropdown()),
    galleryCell("Icon · Independent actions", renderSplitDropdown({ label: "刷新", iconName: "action/refresh", iconOnly: true, menuItems: ["重新加载", "同步数据", "清理缓存并刷新"] }))
  ].join("");
  const splitDisabled = [
    galleryCell("Icon + Text · Disabled", renderSplitDropdown({ disabled: true })),
    galleryCell("Icon · Disabled", renderSplitDropdown({ label: "刷新", iconName: "action/refresh", iconOnly: true, disabled: true, menuItems: ["重新加载", "同步数据", "清理缓存并刷新"] }))
  ].join("");

  return `<div class="tui-button-gallery" data-component="button" data-logical-component="Button/Module/Complete" data-framework="html">${sized}<section class="tui-button-gallery__section" data-logical-group="Button/Icon Text/Default">${sectionRule("Icon + Text · 40px · Icon 20px")}<div class="tui-button-gallery__grid tui-button-gallery__grid--three">${iconTextDefault}</div><div class="tui-button-gallery__grid tui-button-gallery__grid--three">${iconTextDisabled}</div></section><section class="tui-button-gallery__section" data-logical-group="Button/Icon/Default">${sectionRule("Icon Button · 图标按钮 · Default = Ghost · 40×40px · Icon 20px")}<div class="tui-button-gallery__grid tui-button-gallery__grid--four">${iconButtons}</div></section><section class="tui-button-gallery__section" data-logical-group="Button/Split Dropdown/Default">${sectionRule("Split Dropdown Button · 分裂式下拉按钮 · Ghost · 40px")}<div class="tui-button-gallery__grid tui-button-gallery__grid--two">${splitDefault}</div><div class="tui-button-gallery__grid tui-button-gallery__grid--two">${splitDisabled}</div></section></div>`;
}

__exports["badgeSpecimens"] = badgeSpecimens;
__exports["statusTagSpecimens"] = statusTagSpecimens;
__exports["renderPrimaryNavigationItemGallery"] = renderPrimaryNavigationItemGallery;
__exports["alertRuntimeState"] = alertRuntimeState;
__exports["snackbarRuntimeState"] = snackbarRuntimeState;
__exports["chipsRuntimeState"] = chipsRuntimeState;
__exports["stateLabel"] = stateLabel;
__exports["galleryCell"] = galleryCell;
__exports["sectionRule"] = sectionRule;
},
79:(__exports,__require)=>{
__exports["toggleDisclosure"] = toggleDisclosure;
// The trigger owns identity and state; the surrounding scope only relates content.
function toggleDisclosure(trigger) {
  if (!trigger?.matches('button.tui-disclosure__trigger[data-component="accordion"], button.tui-disclosure__trigger[data-component="collapsible"]') || trigger.disabled) return false;
  const content = trigger.closest('.tui-disclosure')?.querySelector(':scope > .tui-disclosure__content');
  if (!content || content.id !== trigger.getAttribute('aria-controls')) return false;
  const open = trigger.getAttribute('aria-expanded') !== 'true';
  trigger.setAttribute('aria-expanded', String(open));
  trigger.dataset.state = open ? 'open' : 'default';
  trigger.dataset.variant = open ? 'open' : 'default';
  content.hidden = !open;
  return true;
}

},
80:(__exports,__require)=>{
__exports["selectSidebarItem"] = selectSidebarItem;
function selectSidebarItem(target) {
  if (!target?.matches?.('button.tui-sidebar-item[data-component="sidebar"]') || target.disabled) return false;
  const scope = target.closest('.tui-sidebar-groups') ?? target.closest('.tui-sidebar');
  for (const item of scope?.querySelectorAll('.tui-sidebar-item') ?? [target]) {
    const selected = item === target;
    if (item.disabled) continue;
    item.dataset.state = selected ? 'selected' : 'default';
    if (item.dataset.variant !== 'collapsed') item.dataset.variant = selected ? 'selected' : 'default';
    if (selected) item.setAttribute('aria-current', 'page'); else item.removeAttribute('aria-current');
  }
  return true;
}

},
81:(__exports,__require)=>{
__exports["bindTitlebarOverflow"] = bindTitlebarOverflow;
/**
 * Shared browser behavior for Titlebar main-detail action groups.
 *
 * The renderer emits every business action plus a fixed More trigger. This
 * adapter measures the available titlebar width and moves trailing actions
 * into the hidden menu instead of clipping them or silently hiding labels.
 */
function bindTitlebarOverflow(root, { onAction = () => {} } = {}) {
  if (!root?.querySelectorAll) return () => {};

  const groups = [...root.querySelectorAll('[data-action-overflow="collapse-to-more"]')];
  if (!groups.length) return () => {};

  const state = groups.map((group) => {
    const trigger = group.querySelector(':scope > [data-overflow-trigger="true"]');
    const menu = group.querySelector(':scope > .tui-titlebar__overflow-menu');
    const items = [...group.querySelectorAll(':scope > [data-overflow-item="true"]')];
    const menuItems = [...(menu?.querySelectorAll('[data-overflow-menu-item="true"]') ?? [])];
    const menuByAction = new Map(menuItems.map((item) => [item.dataset.action, item]));

    const close = () => {
      if (!menu) return;
      menu.hidden = true;
      trigger?.setAttribute("aria-expanded", "false");
    };

    const update = () => {
      if (!trigger || !menu) return;
      // Restore all actions before measuring. `hidden` is deliberately used so
      // the browser measures the same boxes that are actually painted.
      items.forEach((item) => { item.hidden = false; item.removeAttribute("data-overflow-hidden"); });
      menuItems.forEach((item) => { item.hidden = true; });
      trigger.hidden = true;
      close();

      const fits = () => group.scrollWidth <= group.clientWidth + 1;
      if (!fits()) {
        trigger.hidden = false;
        // Preserve the leading action order. The last business action is the
        // first one collapsed, keeping More visible only while overflowed.
        for (let index = items.length - 1; index >= 0 && !fits(); index -= 1) {
          const item = items[index];
          item.hidden = true;
          item.dataset.overflowHidden = "true";
          const menuItem = menuByAction.get(item.dataset.action);
          if (menuItem) menuItem.hidden = false;
        }
      }

      const hiddenCount = items.filter((item) => item.hidden).length;
      group.dataset.overflowed = hiddenCount ? "true" : "false";
      trigger.toggleAttribute("data-overflow-empty", hiddenCount === 0);
      trigger.hidden = hiddenCount === 0;
    };

    const onClick = (event) => {
      const target = event.target.closest?.("button");
      if (!target || !group.contains(target)) return;
      if (target === trigger) {
        event.preventDefault();
        event.stopPropagation();
        const visibleMenuItems = menuItems.filter((item) => !item.hidden);
        if (!visibleMenuItems.length) {
          close();
          return;
        }
        const open = menu.hidden === true;
        // Only expose actions that were actually collapsed.
        menu.hidden = !open;
        if (open) {
          // Default: align dropdown left edge with the More trigger's left edge.
          // Fallback: if right viewport space is insufficient, align right edges.
          menu.style.insetInlineStart = `${trigger.offsetLeft}px`;
          menu.style.insetInlineEnd = "auto";
          menu.dataset.align = "start";
          const win = root.ownerDocument?.defaultView;
          if (win && typeof menu.getBoundingClientRect === "function") {
            const rect = menu.getBoundingClientRect();
            if (rect.right > win.innerWidth - 8) {
              const alignedLeft = trigger.offsetLeft + trigger.offsetWidth - rect.width;
              menu.style.insetInlineStart = `${Math.max(0, alignedLeft)}px`;
              menu.style.insetInlineEnd = "auto";
              menu.dataset.align = "end";
            }
          }
        }
        trigger.setAttribute("aria-expanded", String(open));
        if (open) visibleMenuItems[0]?.focus();
        return;
      }
      if (target.matches('[data-overflow-menu-item="true"]')) {
        event.preventDefault();
        event.stopPropagation();
        close();
        onAction(target.dataset.action ?? "more", target);
      }
    };

    group.addEventListener("click", onClick);
    update();
    return { group, update, close, onClick };
  });

  const schedule = () => {
    const win = root.ownerDocument?.defaultView;
    if (win?.requestAnimationFrame) win.requestAnimationFrame(() => state.forEach((entry) => entry.update()));
    else state.forEach((entry) => entry.update());
  };
  const resizeObserver = typeof ResizeObserver === "function" ? new ResizeObserver(schedule) : null;
  state.forEach((entry) => {
    resizeObserver?.observe(entry.group);
    // The available action width is determined by the final titlebar segment
    // after reserving the fixed window-control area. Observe that segment as
    // well, so actions are rebalanced before they can paint over controls.
    const titlebar = entry.group.closest('.tui-titlebar');
    if (titlebar) resizeObserver?.observe(titlebar);
  });
  const win = root.ownerDocument?.defaultView;
  win?.addEventListener("resize", schedule);
  schedule();

  const onOutsideClick = (event) => {
    state.forEach((entry) => {
      if (!entry.group.contains(event.target)) entry.close();
    });
  };
  root.ownerDocument?.addEventListener("click", onOutsideClick);

  return () => {
    state.forEach((entry) => {
      entry.group.removeEventListener("click", entry.onClick);
      entry.close();
    });
    resizeObserver?.disconnect();
    win?.removeEventListener("resize", schedule);
    root.ownerDocument?.removeEventListener("click", onOutsideClick);
  };
}

},
82:(__exports,__require)=>{
__exports["bindInputTagEntry"] = bindInputTagEntry;
const __imp0 = __require(13); const renderInputTagChip = __imp0["renderInputTagChip"];

function bindInputTagEntry(root = document) {
  if (!root?.addEventListener) return () => {};
  const ownerDocument = root.ownerDocument ?? (root.nodeType === 9 ? root : globalThis.document);
  const getEntry = (target) => target?.closest?.("[data-input-tag-entry]");
  const getInput = (entry) => entry?.querySelector(".tui-input-tag-entry__input");
  const getOptions = (entry) => [...(entry?.querySelectorAll('.tui-input-tag-entry__menu [role="option"]') ?? [])].filter((option) => !option.hidden);
  const getSelectedTags = (entry) => [...(entry?.querySelectorAll("[data-tag-value]") ?? [])].map((tag) => tag.dataset.tagValue ?? "");
  const emitTags = (entry) => entry.dispatchEvent(new CustomEvent("inputtagchange", { bubbles: true, detail: { tags: getSelectedTags(entry) } }));

  const clearActive = (entry) => {
    entry.__tuiInputTagActiveIndex = -1;
    entry.querySelectorAll('.tui-input-tag-entry__menu [role="option"]').forEach((option) => option.setAttribute("aria-selected", "false"));
    getInput(entry)?.removeAttribute("aria-activedescendant");
  };
  const refreshOptions = (entry) => {
    const input = getInput(entry);
    const query = String(input?.value ?? "").trim().toLocaleLowerCase();
    const selected = new Set(getSelectedTags(entry).map((tag) => tag.toLocaleLowerCase()));
    let visibleCount = 0;
    entry.querySelectorAll('.tui-input-tag-entry__menu [role="option"]').forEach((option) => {
      const value = option.dataset.optionValue ?? option.textContent.trim();
      const searchText = (option.dataset.searchText || value).toLocaleLowerCase();
      const visible = !selected.has(value.toLocaleLowerCase()) && (!query || searchText.includes(query));
      option.hidden = !visible;
      const row = option.closest("[data-contact-row]");
      if (row) row.hidden = !visible;
      if (visible) visibleCount += 1;
    });
    const empty = entry.querySelector("[data-empty-state]");
    if (empty) empty.hidden = visibleCount > 0;
    const sectionTitle = entry.querySelector("[data-contact-section-title]");
    if (sectionTitle) sectionTitle.hidden = Boolean(query) || visibleCount === 0;
    clearActive(entry);
    return getOptions(entry);
  };
  const setOpen = (entry, open) => {
    const input = getInput(entry);
    const menu = entry.querySelector(".tui-input-tag-entry__menu");
    if (!input || !menu) return;
    if (open) refreshOptions(entry);
    menu.hidden = !open;
    input.setAttribute("aria-expanded", String(open));
    entry.dataset.menuOpen = String(open);
    if (!open) clearActive(entry);
  };
  const setActive = (entry, index) => {
    const options = getOptions(entry);
    if (options.length === 0) return clearActive(entry);
    const normalizedIndex = (index + options.length) % options.length;
    clearActive(entry);
    entry.__tuiInputTagActiveIndex = normalizedIndex;
    options[normalizedIndex].setAttribute("aria-selected", "true");
    getInput(entry)?.setAttribute("aria-activedescendant", options[normalizedIndex].id);
  };
  const selectOption = (entry, option) => {
    const value = option.dataset.optionValue ?? option.textContent.trim();
    if (!value || getSelectedTags(entry).some((tag) => tag.toLocaleLowerCase() === value.toLocaleLowerCase())) return;
    const tags = entry.querySelector('[data-slot="tags"]');
    if (!tags) return;
    tags.insertAdjacentHTML("beforeend", renderInputTagChip(value));
    const input = getInput(entry);
    if (input) {
      input.value = "";
      input.dispatchEvent(new Event("input", { bubbles: true }));
      entry.__tuiInputTagSuppressFocusOpen = true;
      input.focus();
      entry.__tuiInputTagSuppressFocusOpen = false;
    }
    setOpen(entry, false);
    emitTags(entry);
  };

  const onPointerDown = (event) => {
    const option = event.target.closest?.('.tui-input-tag-entry__menu [role="option"]');
    if (option && !option.hidden) {
      // Commit on pointer down so focus never leaves the input before the
      // option can be chosen; keyboard activation remains handled on Enter.
      event.preventDefault();
      const entry = getEntry(option);
      if (entry && root.contains(entry)) selectOption(entry, option);
      return;
    }
    if (event.target.closest?.("[data-remove-tag]")) event.preventDefault();
    if (event.target.closest?.("[data-remove-recent-contact]")) event.preventDefault();
    if (event.target.closest?.("[data-action=\"open-contacts\"]")) event.preventDefault();
  };
  const onClick = (event) => {
    const entry = getEntry(event.target);
    if (!entry || !root.contains(entry)) return;
    const removeContactButton = event.target.closest?.("[data-remove-recent-contact]");
    if (removeContactButton) {
      event.preventDefault();
      event.stopPropagation();
      const value = removeContactButton.dataset.contactValue ?? "";
      removeContactButton.closest("[data-contact-row]")?.remove();
      refreshOptions(entry);
      getInput(entry)?.focus();
      entry.dispatchEvent(new CustomEvent("recentcontactremove", { bubbles: true, detail: { value } }));
      return;
    }
    const option = event.target.closest?.('.tui-input-tag-entry__menu [role="option"]');
    if (option && !option.hidden) {
      event.preventDefault();
      selectOption(entry, option);
      return;
    }
    const removeButton = event.target.closest?.("[data-remove-tag]");
    if (removeButton) {
      event.preventDefault();
      removeButton.closest("[data-tag-value]")?.remove();
      refreshOptions(entry);
      getInput(entry)?.focus();
      emitTags(entry);
      return;
    }
    if (event.target.closest?.("[data-action=\"open-contacts\"]")) {
      event.preventDefault();
      getInput(entry)?.focus();
      setOpen(entry, true);
      return;
    }
    if (event.target.matches?.(".tui-input-tag-entry__input") && !event.target.disabled) {
      setOpen(entry, true);
    }
  };
  const onFocusIn = (event) => {
    const input = event.target;
    if (!input?.matches?.(".tui-input-tag-entry__input") || input.disabled) return;
    const entry = getEntry(input);
    if (!entry || !root.contains(entry) || entry.__tuiInputTagSuppressFocusOpen) return;
    setOpen(entry, true);
  };
  const onInput = (event) => {
    if (!event.target.matches?.(".tui-input-tag-entry__input")) return;
    const entry = getEntry(event.target);
    if (!entry) return;
    if (String(event.target.value ?? "").trim()) {
      setOpen(entry, true);
    } else if (entry.dataset.menuOpen === "true") {
      refreshOptions(entry);
    }
  };
  const onKeyDown = (event) => {
    const input = event.target;
    if (!input.matches?.(".tui-input-tag-entry__input")) return;
    const entry = getEntry(input);
    if (!entry) return;
    const open = entry.dataset.menuOpen === "true";
    if (event.key === "Enter") {
      event.preventDefault();
      if (!open) {
        setOpen(entry, true);
        return;
      }
      const active = getOptions(entry)[entry.__tuiInputTagActiveIndex ?? -1];
      if (active) selectOption(entry, active);
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        setOpen(entry, true);
        const options = getOptions(entry);
        setActive(entry, event.key === "ArrowDown" ? 0 : options.length - 1);
        return;
      }
      const options = getOptions(entry);
      const currentIndex = entry.__tuiInputTagActiveIndex ?? -1;
      setActive(entry, event.key === "ArrowDown" ? currentIndex + 1 : currentIndex < 0 ? options.length - 1 : currentIndex - 1);
      return;
    }
    if (event.key === "Escape" && open) {
      event.preventDefault();
      setOpen(entry, false);
    }
  };
  const onFocusOut = (event) => {
    const entry = getEntry(event.target);
    if (entry && root.contains(entry) && !entry.contains(event.relatedTarget)) setOpen(entry, false);
  };
  const onDocumentPointerDown = (event) => {
    for (const entry of root.querySelectorAll("[data-input-tag-entry]")) {
      if (!entry.contains(event.target)) setOpen(entry, false);
    }
  };

  root.addEventListener("pointerdown", onPointerDown);
  // Handle option/removal clicks before the gallery's delegated menu handler
  // can close the shared select menu and make the clicked option hidden.
  root.addEventListener("click", onClick, true);
  root.addEventListener("focusin", onFocusIn);
  root.addEventListener("input", onInput);
  root.addEventListener("keydown", onKeyDown);
  root.addEventListener("focusout", onFocusOut);
  ownerDocument?.addEventListener("pointerdown", onDocumentPointerDown);
  return () => {
    root.removeEventListener("pointerdown", onPointerDown);
    root.removeEventListener("click", onClick, true);
    root.removeEventListener("focusin", onFocusIn);
    root.removeEventListener("input", onInput);
    root.removeEventListener("keydown", onKeyDown);
    root.removeEventListener("focusout", onFocusOut);
    ownerDocument?.removeEventListener("pointerdown", onDocumentPointerDown);
  };
}

},
83:(__exports,__require)=>{
const __imp0 = __require(80); const selectSidebarItem = __imp0["selectSidebarItem"];
const __imp1 = __require(79); const toggleDisclosure = __imp1["toggleDisclosure"];
const __imp2 = __require(82); const bindInputTagEntry = __imp2["bindInputTagEntry"];
const __imp3 = __require(81); const bindTitlebarOverflow = __imp3["bindTitlebarOverflow"];

const alignDropdownPanel = (menu, trigger) => {
  if (!menu || menu.hidden) return;
  menu.style.left = "0";
  menu.style.right = "auto";
  menu.style.insetInlineStart = "0";
  menu.style.insetInlineEnd = "auto";
  menu.dataset.align = "start";
  const view = menu.ownerDocument?.defaultView ?? globalThis.window;
  if (!view || typeof menu.getBoundingClientRect !== "function") return;
  const rect = menu.getBoundingClientRect();
  if (rect.right > view.innerWidth - 8) {
    menu.style.left = "auto";
    menu.style.right = "0";
    menu.style.insetInlineStart = "auto";
    menu.style.insetInlineEnd = "0";
    menu.dataset.align = "end";
  }
};

const syncMenu = (trigger, menu, open) => {
  trigger?.setAttribute("aria-expanded", String(open));
  if (menu) {
    menu.hidden = !open;
    if (open) alignDropdownPanel(menu, trigger);
  }
};

const hsbToHex = (h, s, b) => {
  const hue = ((Number(h) % 360) + 360) % 360;
  const sat = Math.max(0, Math.min(1, Number(s) / 360));
  const val = Math.max(0, Math.min(1, Number(b) / 360));
  const c = val * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = val - c;
  let r = 0; let g = 0; let bl = 0;
  if (hue < 60) [r, g, bl] = [c, x, 0];
  else if (hue < 120) [r, g, bl] = [x, c, 0];
  else if (hue < 180) [r, g, bl] = [0, c, x];
  else if (hue < 240) [r, g, bl] = [0, x, c];
  else if (hue < 300) [r, g, bl] = [x, 0, c];
  else [r, g, bl] = [c, 0, x];
  const toHex = (n) => Math.round((n + m) * 255).toString(16).toUpperCase().padStart(2, "0");
  return `${toHex(r)}${toHex(g)}${toHex(bl)}`;
};

const parseCalendarYm = (calendar) => {
  if (calendar?.dataset?.year && calendar?.dataset?.month) {
    return { year: Number(calendar.dataset.year), month: Number(calendar.dataset.month) };
  }
  const heading = calendar?.querySelector("header strong")?.textContent ?? "";
  const match = heading.match(/(\d{4})\s*年\s*(\d{1,2})\s*月/);
  if (match) return { year: Number(match[1]), month: Number(match[2]) };
  return { year: 2026, month: 8 };
};

const renderCalendarMonthDays = (calendar, year, month) => {
  const daysGrid = calendar?.querySelector(".tui-calendar__days");
  const heading = calendar?.querySelector("header strong");
  if (!daysGrid) return;
  calendar.dataset.year = String(year);
  calendar.dataset.month = String(month);
  if (heading) heading.textContent = `${year} 年 ${String(month).padStart(2, "0")} 月`;

  const firstWeekday = (new Date(year, month - 1, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month, 0).getDate();
  const daysInPrevMonth = new Date(year, month - 1, 0).getDate();
  const totalCells = Math.ceil((firstWeekday + daysInMonth) / 7) * 7;
  const cellRole = calendar.dataset.size === "small" ? "body-s" : "body-l";
  const now = new Date();
  const isCurrentMonth = now.getFullYear() === year && now.getMonth() + 1 === month;
  const todayDate = now.getDate();

  const doc = calendar.ownerDocument ?? document;
  const fragment = doc.createDocumentFragment();
  for (let i = 0; i < totalCells; i += 1) {
    const btn = doc.createElement("button");
    btn.type = "button";
    btn.setAttribute("role", "gridcell");
    btn.setAttribute("data-typography-role", cellRole);
    let dayNum;
    if (i < firstWeekday) {
      dayNum = daysInPrevMonth - firstWeekday + i + 1;
      btn.classList.add("is-outside");
      btn.dataset.outsideMonth = "true";
      btn.disabled = true;
    } else if (i >= firstWeekday + daysInMonth) {
      dayNum = i - firstWeekday - daysInMonth + 1;
      btn.classList.add("is-outside");
      btn.dataset.outsideMonth = "true";
      btn.disabled = true;
    } else {
      dayNum = i - firstWeekday + 1;
      btn.dataset.day = String(dayNum);
      if (isCurrentMonth && dayNum === todayDate) {
        btn.classList.add("is-today");
        btn.dataset.today = "true";
        btn.setAttribute("aria-current", "date");
      }
    }
    btn.textContent = String(dayNum);
    fragment.appendChild(btn);
  }
  daysGrid.replaceChildren(fragment);
};

const legacyTabsText = {
  projects: "项目列表",
  members: "成员列表",
  overview: "工作空间概览"
};

const legacySubTabsText = {
  activity: "项目活动",
  settings: "项目设置",
  overview: "项目概览"
};

const bindComponentInteractions = (root, options = {}) => {
  if (!root?.addEventListener) return () => {};
  const {
    onStatus = () => {},
    runtimeComponents = []
  } = typeof options === "function" ? { onStatus: options } : options;
  const ownerDocument = root.ownerDocument ?? (root.nodeType === 9 ? root : globalThis.document);
  const componentTitle = (id, fallback) => {
    const found = runtimeComponents.find((item) => item.id === id);
    return found?.logicalName?.split("/")[0] ?? fallback;
  };
  const escapeSelector = (val) => (globalThis.CSS?.escape ? globalThis.CSS.escape(String(val)) : String(val).replace(/["\\]/g, "\\$&"));

  root.dataset.interactionsBound = "true";
  const overlayTriggers = new Map();

  const closeOverlay = (layer, reason = "关闭") => {
    if (!layer) return;
    layer.hidden = true;
    const dialog = layer.querySelector(".tui-dialog");
    const componentId = dialog?.dataset.component ?? "dialog";
    if (dialog) dialog.dataset.state = "closed";
    overlayTriggers.get(layer)?.focus();
    overlayTriggers.delete(layer);
    onStatus(`${componentId === "alert-dialog" ? "Alert Dialog" : componentId === "semi-modal" ? "Semi-modal" : "Dialog"} · ${reason}`);
  };

  const closeMenus = () => {
    root.querySelectorAll(".tui-button-dropdown__menu, .tui-select__menu, .tui-generated__menu, .tui-generated__panel, .tui-advanced-menu__panel, .tui-advanced-menu__submenu, .tui-advanced-popover__panel, .tui-picker__panel, .tui-attachment__menu, .tui-titlebar__overflow-menu, .tui-block-collapsible-nav-rail__menu, .tui-sidebar-item__submenu").forEach((menu) => {
      menu.hidden = true;
      menu.classList.remove("is-open");
      const trigger = menu.previousElementSibling;
      const controls = trigger?.matches("button, input") ? [trigger] : [...(trigger?.querySelectorAll?.("button[aria-expanded], input[aria-expanded]") ?? [])];
      controls.forEach((control) => control.setAttribute("aria-expanded", "false"));
    });
    root.querySelectorAll('.tui-advanced-popover[data-state="open"], .tui-picker[data-state="open"]').forEach((el) => {
      el.dataset.state = "default";
    });
  };

  const closeAdvancedSubmenus = (component, except = null) => {
    component?.querySelectorAll(".tui-advanced-menu__submenu").forEach((submenu) => {
      if (submenu === except) return;
      submenu.hidden = true;
      submenu.classList.remove("is-open");
      submenu.previousElementSibling?.setAttribute("aria-expanded", "false");
    });
  };

  const openOverlay = (trigger) => {
    const layer = (trigger.closest("[data-production-preview]") || root).querySelector(`[data-overlay-id="${escapeSelector(trigger.dataset.overlayTrigger)}"]`);
    if (!layer) return;
    overlayTriggers.set(layer, trigger);
    layer.hidden = false;
    const dialog = layer.querySelector(".tui-dialog");
    if (dialog) dialog.dataset.state = "open";
    queueMicrotask(() => dialog?.focus());
    onStatus(`${dialog?.dataset.component === "alert-dialog" ? "Alert Dialog" : dialog?.dataset.component === "semi-modal" ? "Semi-modal" : "Dialog"} · 已打开`);
  };

  const syncTabsPanel = (component, target, isSubTab = false) => {
    if (!component) return;
    const tabKey = target.dataset.tab;
    const panelId = target.getAttribute("aria-controls");
    const panels = [...component.querySelectorAll('[role="tabpanel"]')];
    if (panels.length > 1) {
      let matched = panelId ? panels.find((p) => p.id === panelId) : null;
      if (!matched && tabKey) matched = panels.find((p) => p.dataset.tabPanel === tabKey);
      if (!matched) {
        const tabs = [...component.querySelectorAll('[role="tab"]')];
        matched = panels[tabs.indexOf(target)] ?? panels[0];
      }
      panels.forEach((p) => { p.hidden = p !== matched; });
      if (matched) {
        if (target.id) matched.setAttribute("aria-labelledby", target.id);
        if (tabKey) matched.dataset.tabPanel = tabKey;
      }
      return;
    }
    const panel = (panelId ? component.querySelector(`#${escapeSelector(panelId)}`) : null) ?? panels[0];
    if (!panel) return;
    if (tabKey) panel.dataset.tabPanel = tabKey;
    if (target.id) panel.setAttribute("aria-labelledby", target.id);
    if (target.dataset.panelContent !== undefined) {
      panel.textContent = target.dataset.panelContent;
    } else if (isSubTab && tabKey && Object.hasOwn(legacySubTabsText, tabKey)) {
      panel.textContent = legacySubTabsText[tabKey];
    } else if (!isSubTab && tabKey && Object.hasOwn(legacyTabsText, tabKey)) {
      panel.textContent = legacyTabsText[tabKey];
    } else {
      panel.textContent = target.textContent.trim();
    }
  };

  const onClick = (event) => {
    const collapseToggle = event.target.closest?.("[data-nav-collapse-toggle]");
    if (collapseToggle && root.contains(collapseToggle)) {
      const navBlock = collapseToggle.closest("[data-block=\"primary-navigation-sidebar\"]");
      if (navBlock) {
        const nextCollapsed = navBlock.dataset.collapsed !== "true";
        navBlock.dataset.collapsed = String(nextCollapsed);
        const label = nextCollapsed ? "展开左侧导航" : "收起左侧导航";
        collapseToggle.setAttribute("aria-label", label);
        collapseToggle.setAttribute("title", label);
        collapseToggle.setAttribute("aria-expanded", String(!nextCollapsed));
        const primaryBar = navBlock.querySelector(".tui-primary-navigation-items");
        if (primaryBar) primaryBar.dataset.orientation = nextCollapsed ? "vertical" : "horizontal";
        const actionBtn = navBlock.querySelector(".tui-block-primary-nav__action .tui-button");
        if (actionBtn) {
          actionBtn.dataset.variant = nextCollapsed ? "secondary-brand" : "secondary";
          actionBtn.dataset.mode = nextCollapsed ? "icon" : "icon-text";
          actionBtn.classList.toggle("tui-button--icon", nextCollapsed);
        }
        closeMenus();
        navBlock.dispatchEvent(new CustomEvent("primarynavcollapsechange", { bubbles: true, detail: { collapsed: nextCollapsed } }));
        onStatus(`左侧导航 · ${nextCollapsed ? "已收起（64px）" : "已展开"}`);
      }
      return;
    }
    const navGroupAvatarTrigger = event.target.closest?.("[data-nav-group-avatar-trigger]");
    if (navGroupAvatarTrigger && root.contains(navGroupAvatarTrigger)) {
      event.stopPropagation();
      const switcher = navGroupAvatarTrigger.closest(".tui-block-collapsible-nav-rail__switcher");
      const menu = switcher?.querySelector("[data-nav-group-menu]");
      if (menu) {
        const open = menu.hidden;
        closeMenus();
        menu.hidden = !open;
        navGroupAvatarTrigger.setAttribute("aria-expanded", String(open));
      }
      return;
    }
    const navGroupOption = event.target.closest?.("[data-nav-group-option]");
    if (navGroupOption && root.contains(navGroupOption)) {
      const rail = navGroupOption.closest("[data-nav-group-rail]");
      const index = Number(navGroupOption.dataset.navGroupOption);
      const label = navGroupOption.dataset.groupLabel ?? "";
      if (rail && Number.isFinite(index)) {
        rail.dataset.activeGroup = String(index);
        rail.querySelectorAll("[data-nav-group-option]").forEach((opt) => {
          const selected = opt === navGroupOption;
          opt.setAttribute("aria-checked", String(selected));
          opt.setAttribute("aria-selected", String(selected));
        });
        rail.querySelectorAll("[data-nav-group-items]").forEach((groupItems) => {
          groupItems.hidden = Number(groupItems.dataset.navGroupItems) !== index;
        });
        const avatarBtn = rail.querySelector("[data-nav-group-avatar-trigger]");
        const avatarNode = avatarBtn?.querySelector(".tui-avatar");
        if (avatarBtn && label) {
          avatarBtn.setAttribute("aria-label", `切换导航分组：${label}`);
          avatarBtn.setAttribute("title", label);
        }
        if (avatarNode && label) {
          const initial = Array.from(label.trim())[0]?.toUpperCase() || "G";
          avatarNode.textContent = initial;
          avatarNode.setAttribute("aria-label", label);
        }
        closeMenus();
        onStatus(`已切换分组 · ${label}`);
      }
      return;
    }
    const sidebarCollapsedTrigger = event.target.closest?.("[data-sidebar-collapsed-trigger]");
    if (sidebarCollapsedTrigger && root.contains(sidebarCollapsedTrigger)) {
      event.stopPropagation();
      const wrap = sidebarCollapsedTrigger.closest("[data-sidebar-collapsed-item]");
      const submenu = wrap?.querySelector(".tui-sidebar-item__submenu");
      if (submenu) {
        const open = submenu.hidden;
        closeMenus();
        submenu.hidden = !open;
        sidebarCollapsedTrigger.setAttribute("aria-expanded", String(open));
      }
      return;
    }
    const sidebarSubmenuItem = event.target.closest?.("[data-sidebar-submenu-item]");
    if (sidebarSubmenuItem && root.contains(sidebarSubmenuItem)) {
      const submenu = sidebarSubmenuItem.closest(".tui-sidebar-item__submenu");
      submenu?.querySelectorAll("[data-sidebar-submenu-item]").forEach((opt) => {
        opt.setAttribute("aria-selected", String(opt === sidebarSubmenuItem));
      });
      closeMenus();
      onStatus(`导航 · ${sidebarSubmenuItem.textContent.trim()}`);
      return;
    }
    const isAdvancedMenuInteraction = event.target.closest?.(".tui-advanced-menu__trigger, .tui-advanced-menu__item");
    const isInputTagEntryInteraction = event.target.closest?.("[data-input-tag-entry]");
    if (isInputTagEntryInteraction && !event.target.closest?.(".tui-select")) return;
    if (root.contains(event.target) && !event.target.closest(".tui-attachment__actions") && !isAdvancedMenuInteraction) closeMenus();

    const tableRow = event.target.closest?.(".tui-table tbody tr");
    if (tableRow && root.contains(tableRow) && !event.target.closest("button, a, input, select, textarea")) {
      const table = tableRow.closest(".tui-table");
      if (table?.dataset.state !== "disabled" && tableRow.getAttribute("aria-disabled") !== "true") {
        const nextSelected = !(tableRow.classList.contains("is-selected") || tableRow.getAttribute("aria-selected") === "true");
        tableRow.classList.toggle("is-selected", nextSelected);
        tableRow.setAttribute("aria-selected", String(nextSelected));
        onStatus(`Table · ${nextSelected ? "已选中行" : "取消选中行"}`);
      }
      return;
    }

    const target = event.target.closest("button, input, textarea, select, a, [role=button], .tui-combobox__trigger");
    if (!target || !root.contains(target) || target.disabled) return;
    const owner = target.closest("[data-component-card]");
    const id = owner?.dataset.componentCard;

    if (target.matches("[data-overlay-trigger]")) {
      openOverlay(target);
      return;
    }
    if (target.matches("[data-overlay-close], [data-overlay-action]")) {
      const action = target.dataset.overlayAction;
      closeOverlay(target.closest(".tui-overlay-layer"), action === "confirm" ? target.textContent.trim() : action === "cancel" ? "取消" : "关闭");
      return;
    }
    if (target.matches(".tui-split-button__trigger, .tui-button-dropdown__trigger")) {
      event.stopPropagation();
      const menu = target.closest(".tui-button-dropdown, .tui-split-button")?.querySelector(":scope > .tui-button-dropdown__menu");
      if (menu) {
        const open = menu.hidden;
        closeMenus();
        syncMenu(target, menu, open);
        onStatus(`${componentTitle(id, "Button")} · ${open ? "打开" : "收起"}`);
      }
      return;
    }
    if (target.matches(".tui-button-dropdown__item") && !target.closest(".tui-attachment__menu")) {
      const rootButton = target.closest(".tui-button-dropdown")?.querySelector("[data-slot=label]");
      if (rootButton) rootButton.textContent = target.textContent;
      closeMenus();
      onStatus(`已选择 ${target.textContent.trim()}`);
      return;
    }
    if (target.matches(".tui-attachment__menu-trigger")) {
      const component = target.closest(".tui-attachment");
      const menu = component?.querySelector(":scope > .tui-attachment__actions > .tui-attachment__menu");
      if (menu) {
        const open = menu.hidden;
        closeMenus();
        menu.hidden = !open;
        menu.classList.toggle("is-open", open);
        target.setAttribute("aria-expanded", String(open));
        if (open) {
          alignDropdownPanel(menu, target);
          menu.querySelector('[role="menuitem"]')?.focus();
        }
        onStatus(`Attachment · ${open ? "打开操作菜单" : "收起操作菜单"}`);
      }
      return;
    }
    if (target.matches('.tui-attachment__menu [role="menuitem"]')) {
      const action = target.dataset.action;
      const actionLabels = { open: "已打开", "save-as": "已另存为", copy: "已复制", preview: "已预览", download: "已下载" };
      closeMenus();
      onStatus(`Attachment · ${actionLabels[action] ?? target.textContent.trim()}`);
      return;
    }
    if (target.matches(".tui-titlebar__action, .tui-titlebar__pane-action, .tui-titlebar__pane-leading-action")) {
      if (target.dataset.action === "maximize") {
        const frame = target.closest("[data-window-frame], .tui-semi-modal__panel, .tui-dialog__panel, [role=\"dialog\"]");
        if (frame) {
          const next = frame.dataset.windowMaximized !== "true";
          frame.dataset.windowMaximized = String(next);
          target.setAttribute("aria-pressed", String(next));
          target.setAttribute("aria-label", next ? "还原" : "最大化");
          target.setAttribute("title", next ? "还原" : "最大化");
          onStatus(`Titlebar · ${next ? "已全屏最大化（无圆角）" : "已还原窗口"}`);
          return;
        }
      }
      const scope = target.matches(".tui-titlebar__pane-leading-action") ? "Main Content · " : target.matches(".tui-titlebar__pane-action") ? "Main Detail · " : "";
      onStatus(`Titlebar · ${scope}${target.dataset.action ?? "action"}`);
      return;
    }
    if (target.matches(".tui-primary-navigation-item")) {
      const container = target.closest(".tui-primary-navigation-items");
      const allItems = container ? [...container.querySelectorAll(".tui-primary-navigation-item")] : [target];
      const isSingleAction = container?.dataset.count === "1" || container?.dataset.actionMode === "open-window" || allItems.length === 1;
      if (isSingleAction) {
        if (!target.disabled) {
          target.dataset.state = "default";
          target.dataset.variant = "default";
          target.setAttribute("aria-pressed", "false");
          target.dispatchEvent(new CustomEvent("tui:primary-nav-open-window", {
            bubbles: true,
            detail: { label: target.getAttribute("aria-label") ?? "" }
          }));
          onStatus(`Primary Navigation Item · 打开新窗口（${target.getAttribute("aria-label") ?? ""}）`);
        }
        return;
      }
      allItems.forEach((item) => {
        if (!item.disabled) {
          const selected = item === target;
          item.dataset.state = selected ? "selected" : "default";
          item.dataset.variant = selected ? "selected" : "default";
          item.setAttribute("aria-pressed", String(selected));
        }
      });
      onStatus(`Primary Navigation Item · ${target.getAttribute("aria-label") ?? "已选择"}`);
      return;
    }
    if (target.matches('.tui-search [data-slot="clear"]')) {
      const search = target.closest(".tui-search");
      const input = search?.querySelector("input");
      if (input) {
        input.value = "";
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.focus();
      }
      target.hidden = true;
      onStatus("Search · 已清空");
      return;
    }
    if (target.matches('.tui-search [data-slot="advanced-search"]')) {
      onStatus("Search · 高级");
      return;
    }
    if (target.matches(".tui-snackbar .tui-snackbar__close")) {
      target.closest(".tui-snackbar")?.remove();
      onStatus("Snackbar · 已关闭");
      return;
    }
    if (target.matches(".tui-alert .tui-icon-button, .tui-toast .tui-icon-button")) {
      target.closest(".tui-alert, .tui-toast")?.remove();
      onStatus(`${id === "toast" ? "Toast" : "Alert"} · 已关闭`);
      return;
    }
    if (target.matches(".tui-chip__close")) {
      const chip = target.closest(".tui-chip");
      if (chip && chip.getAttribute("aria-disabled") !== "true" && chip.dataset.state !== "disabled") {
        const label = chip.querySelector(".tui-chip__label")?.textContent.trim() ?? "标签";
        chip.remove();
        onStatus(`Chips · 已移除 ${label}`);
      }
      return;
    }
    if (target.matches('.tui-chip[role="button"], .tui-chip[aria-pressed]')) {
      if (target.getAttribute("aria-disabled") !== "true" && target.dataset.state !== "disabled") {
        const selected = target.getAttribute("aria-pressed") !== "true" && target.dataset.state !== "selected";
        target.setAttribute("aria-pressed", String(selected));
        target.dataset.state = selected ? "selected" : "default";
        onStatus(`Chips · ${selected ? "选中" : "取消选中"}`);
      }
      return;
    }
    if (target.matches(".tui-combobox__input, .tui-combobox__trigger")) {
      const component = target.closest(".tui-combobox");
      const menu = component?.querySelector(":scope > .tui-select__menu");
      const input = component?.querySelector(".tui-combobox__input");
      if (menu && input) {
        const open = menu.hidden;
        closeMenus();
        menu.hidden = false;
        input.dataset.filterActive = "false";
        menu.querySelectorAll('[role="option"]').forEach((option) => { option.hidden = false; });
        input.setAttribute("aria-expanded", "true");
        if (target.matches(".tui-combobox__trigger")) input.focus();
        onStatus(`Combobox · ${open ? "打开" : "聚焦"}`);
      }
      return;
    }
    if (target.matches(".tui-select__trigger")) {
      const component = target.closest(".tui-select");
      const menu = component?.querySelector(":scope > .tui-select__menu");
      if (menu) {
        const open = menu.hidden;
        closeMenus();
        menu.hidden = !open;
        target.setAttribute("aria-expanded", String(open));
        if (open) menu.querySelector('[role="option"]')?.focus();
        onStatus(`${componentTitle(id, "选择控件")} · ${open ? "打开" : "收起"}`);
      }
      return;
    }
    if (target.matches('.tui-select__menu [role="option"]')) {
      const component = target.closest(".tui-select");
      const valueControl = component?.querySelector('[data-slot="value"]');
      if (valueControl instanceof HTMLInputElement) valueControl.value = target.textContent.trim();
      else valueControl?.replaceChildren(ownerDocument.createTextNode(target.textContent.trim()));
      if (valueControl instanceof HTMLInputElement) valueControl.dataset.filterActive = "false";
      component?.querySelectorAll('[role="option"]').forEach((option) => option.setAttribute("aria-selected", String(option === target)));
      closeMenus();
      onStatus(`已选择 ${target.textContent.trim()}`);
      return;
    }
    if (target.matches(".tui-disclosure__trigger")) {
      if (!toggleDisclosure(target)) return;
      const open = target.getAttribute("aria-expanded") === "true";
      onStatus(`${componentTitle(id, "披露组件")} · ${open ? "展开" : "收起"}`);
      return;
    }
    if (target.matches('.tui-tabs__list [role="tab"]')) {
      const component = target.closest(".tui-tabs");
      const tablist = target.closest('[role="tablist"]');
      tablist?.querySelectorAll('[role="tab"]').forEach((tab) => {
        const selected = tab === target;
        tab.classList.toggle("is-selected", selected);
        tab.setAttribute("aria-selected", String(selected));
      });
      syncTabsPanel(component, target, false);
      onStatus(`Tabs · ${target.textContent.trim()}`);
      return;
    }
    if (target.matches('.tui-sub-tabs__list [role="tab"]')) {
      const component = target.closest(".tui-sub-tabs");
      const isSmall = component?.dataset.size === "small";
      const tablist = target.closest('[role="tablist"]');
      tablist?.querySelectorAll('[role="tab"]').forEach((tab) => {
        const selected = tab === target;
        tab.classList.toggle("is-selected", selected);
        tab.setAttribute("aria-selected", String(selected));
        tab.setAttribute("tabindex", selected ? "0" : "-1");
        tab.setAttribute("data-typography-role", isSmall ? "body-m" : selected ? "subtitle-m" : "body-l");
      });
      syncTabsPanel(component, target, true);
      onStatus(`Sub Tabs · ${target.textContent.trim()}`);
      return;
    }
    if (target.matches(".tui-tree-view__item")) {
      const tree = target.closest(".tui-tree-view");
      const hasChildren = target.dataset.treeToggle === "true";
      if (hasChildren) {
        const open = target.getAttribute("aria-expanded") !== "true";
        target.setAttribute("aria-expanded", String(open));
        target.querySelector(".tui-tree-view__chevron")?.classList.toggle("is-expanded", open);
        const group = target.closest(".tui-tree-view__node")?.querySelector(":scope > .tui-tree-view__group");
        if (group) group.hidden = !open;
      }
      tree?.querySelectorAll('.tui-tree-view__item[aria-selected="true"]').forEach((item) => {
        item.setAttribute("aria-selected", "false");
        item.classList.remove("is-selected");
      });
      target.setAttribute("aria-selected", "true");
      target.classList.add("is-selected");
      onStatus(`Tree View · ${target.querySelector(".tui-tree-view__label")?.textContent.trim() ?? "已选择"}`);
      return;
    }
    if (target.matches(".tui-advanced-menu__trigger")) {
      const component = target.closest(".tui-advanced-menu, .tui-advanced-menubar");
      const panel = component?.querySelector(":scope > .tui-advanced-menu__panel");
      if (panel) {
        const open = panel.hidden;
        closeMenus();
        panel.hidden = !open;
        panel.classList.toggle("is-open", open);
        target.setAttribute("aria-expanded", String(open));
        onStatus(`${componentTitle(id, "菜单")} · ${open ? "打开" : "收起"}`);
      }
      return;
    }
    if (target.matches(".tui-advanced-menu__item.has-submenu")) {
      const component = target.closest(".tui-advanced-menubar");
      const submenu = target.parentElement?.querySelector(":scope > .tui-advanced-menu__submenu");
      if (component && submenu) {
        closeAdvancedSubmenus(component, submenu);
        submenu.hidden = false;
        submenu.classList.add("is-open");
        target.setAttribute("aria-expanded", "true");
        submenu.querySelector('[role="menuitem"]')?.focus();
        onStatus("Menubar · 打开子菜单");
        return;
      }
    }
    if (target.matches(".tui-search [data-scope-option]")) {
      const scope = target.closest(".tui-search__scope");
      const value = target.dataset.scopeOption ?? target.textContent.trim();
      scope?.querySelector('[data-slot="value"]')?.replaceChildren(ownerDocument.createTextNode(value));
      scope?.querySelectorAll("[data-scope-option]").forEach((option) => option.setAttribute("aria-selected", String(option === target)));
      scope?.classList.add("is-selected");
      closeMenus();
      onStatus(`Search · 范围：${value}`);
      return;
    }
    if (target.matches(".tui-advanced-menu__item")) {
      const component = target.closest(".tui-advanced-menu, .tui-advanced-menubar");
      component?.querySelector('[data-slot="value"]')?.replaceChildren(ownerDocument.createTextNode(target.textContent.trim()));
      closeMenus();
      onStatus(`已选择 ${target.textContent.trim()}`);
      return;
    }
    if (target.matches(".tui-advanced-popover > .tui-button")) {
      const component = target.closest(".tui-advanced-popover");
      const panel = component?.querySelector(":scope > .tui-advanced-popover__panel");
      if (panel) {
        const open = panel.hidden;
        closeMenus();
        panel.hidden = !open;
        target.setAttribute("aria-expanded", String(open));
        if (component) component.dataset.state = open ? "open" : "default";
        onStatus(`Popover · ${open ? "打开" : "收起"}`);
      }
      return;
    }
    if (target.matches(".tui-picker__trigger")) {
      const component = target.closest(".tui-picker");
      const panel = component?.querySelector(":scope > .tui-picker__panel");
      if (panel) {
        const open = panel.hidden;
        closeMenus();
        panel.hidden = !open;
        target.setAttribute("aria-expanded", String(open));
        if (component) component.dataset.state = open ? "open" : "default";
        onStatus(`${componentTitle(id, "选择器")} · ${open ? "打开" : "收起"}`);
      }
      return;
    }
    if (target.matches(".tui-calendar__prev, .tui-calendar__next")) {
      const calendar = target.closest(".tui-calendar");
      if (calendar) {
        const { year, month } = parseCalendarYm(calendar);
        const delta = target.matches(".tui-calendar__prev") ? -1 : 1;
        const date = new Date(year, month - 1 + delta, 1);
        renderCalendarMonthDays(calendar, date.getFullYear(), date.getMonth() + 1);
        onStatus(`Calendar · ${date.getFullYear()} 年 ${String(date.getMonth() + 1).padStart(2, "0")} 月`);
      }
      return;
    }
    if (target.matches(".tui-calendar__days button[data-day], .tui-picker__calendar button[data-day], .tui-picker__columns button[data-time-hour], .tui-picker__columns button[data-time-minute]")) {
      target.closest(".tui-calendar__days, .tui-picker__calendar, .tui-picker__columns")?.querySelectorAll("button").forEach((button) => button.classList.remove("is-selected"));
      target.classList.add("is-selected");
      const picker = target.closest(".tui-picker");
      const value = picker?.querySelector('[data-slot="value"]');
      if (value) {
        if (target.dataset.day) {
          const cal = target.closest(".tui-calendar");
          const { year, month } = cal ? parseCalendarYm(cal) : { year: 2026, month: 8 };
          value.textContent = `${year}-${String(month).padStart(2, "0")}-${target.dataset.day.padStart(2, "0")}`;
        }
        if (target.dataset.timeHour) value.textContent = `${target.dataset.timeHour}:${value.textContent.split(":")[1] ?? "30"}`;
        if (target.dataset.timeMinute) value.textContent = `${value.textContent.split(":")[0] ?? "09"}:${target.dataset.timeMinute}`;
        if (picker?.dataset) picker.dataset.state = "selected";
      }
      onStatus(`${componentTitle(id, "选择器")} · 已选择`);
      return;
    }
    if (target.matches(".tui-color-picker__tab")) {
      const picker = target.closest(".tui-color-picker");
      picker?.querySelectorAll(".tui-color-picker__tab").forEach((tab) => {
        const selected = tab === target;
        tab.classList.toggle("is-selected", selected);
        tab.setAttribute("aria-selected", String(selected));
      });
      if (picker) picker.dataset.activeTab = target.dataset.colorPickerTab ?? "color-card";
      onStatus(`ColorPicker · ${target.textContent.trim()}`);
      return;
    }
    if (target.matches(".tui-color-picker__favorite--add")) {
      const picker = target.closest(".tui-color-picker");
      const grid = picker?.querySelector(".tui-color-picker__favorites-grid");
      if (picker && grid) {
        const hex = String(picker.dataset.colorValue ?? picker.querySelector("[data-color-picker-hex]")?.value ?? "FA2A2F")
          .replace(/^#/, "").toUpperCase().replace(/[^0-9A-F]/g, "").slice(0, 6).padEnd(6, "0");
        const existing = [...grid.querySelectorAll(".tui-color-picker__favorite:not(.tui-color-picker__favorite--add)")].find((btn) => btn.dataset.colorValue?.toUpperCase() === hex);
        if (!existing) {
          const btn = ownerDocument.createElement("button");
          btn.type = "button";
          btn.className = "tui-color-picker__favorite";
          btn.dataset.colorValue = hex;
          btn.setAttribute("aria-label", `收藏色 ${hex}`);
          btn.style.setProperty("--tui-color-picker-swatch", `#${hex}`);
          btn.style.background = `#${hex}`;
          target.insertAdjacentElement("afterend", btn);
        }
        onStatus(`ColorPicker · 已收藏 #${hex}`);
      }
      return;
    }
    if (target.matches(".tui-color-picker__favorite:not(.tui-color-picker__favorite--add)")) {
      const picker = target.closest(".tui-color-picker");
      const hex = String(target.dataset.colorValue ?? "").replace(/^#/, "").toUpperCase().replace(/[^0-9A-F]/g, "").slice(0, 6);
      const normalized = hex.padEnd(6, "0");
      const input = picker?.querySelector("[data-color-picker-hex]");
      if (input) input.value = normalized;
      if (picker) {
        picker.dataset.colorValue = normalized;
        picker.style.setProperty("--tui-color-picker-color", `#${normalized}`);
      }
      onStatus(`ColorPicker · #${normalized}`);
      return;
    }
    if (target.matches(".tui-color-picker__eyedropper")) {
      onStatus("ColorPicker · 吸取颜色");
      return;
    }
    if (target.matches(".tui-dialog__form input")) {
      onStatus(`${componentTitle(id, "表单")} · 已编辑`);
      return;
    }
    if (target.matches(".tui-checkbox input, .tui-switch input, .tui-radio input, .tui-radio-group input")) {
      const choiceOwner = target.closest(".tui-checkbox, .tui-switch, .tui-radio, .tui-radio-group");
      if (choiceOwner && target.type !== "radio") choiceOwner.dataset.state = target.checked ? "selected" : "default";
      onStatus(`${componentTitle(id, "选择控件")} · ${target.checked ? "选中" : "取消"}`);
      return;
    }
    if (target.matches(".tui-generated__control")) {
      const component = target.closest(".tui-generated--menu, .tui-generated--picker");
      const panel = component?.querySelector(":scope > .tui-generated__menu, :scope > .tui-generated__panel");
      if (panel) {
        const open = panel.hidden;
        closeMenus();
        panel.hidden = !open;
        panel.classList.toggle("is-open", open);
        target.setAttribute("aria-expanded", String(open));
        onStatus(`${componentTitle(id, "组件")} · ${open ? "打开" : "收起"}`);
      }
      return;
    }
    if (target.matches(".tui-generated__disclosure")) {
      const content = target.parentElement?.querySelector(":scope > .tui-generated__disclosure-content");
      const open = target.getAttribute("aria-expanded") !== "true";
      target.setAttribute("aria-expanded", String(open));
      target.dataset.state = open ? "open" : "default";
      target.dataset.variant = open ? "open" : "default";
      if (content) content.hidden = !open;
      onStatus(`${componentTitle(id, "披露组件")} · ${open ? "展开" : "收起"}`);
      return;
    }
    if (target.matches(".tui-generated__tab")) {
      const tablist = target.closest('[role="tablist"]');
      tablist?.querySelectorAll('[role="tab"]').forEach((tab) => {
        const selected = tab === target;
        tab.classList.toggle("is-selected", selected);
        tab.setAttribute("aria-selected", String(selected));
      });
      onStatus(`Tabs · ${target.textContent.trim()}`);
      return;
    }
    if (target.matches('.tui-generated__menu [role="menuitem"]')) {
      const component = target.closest(".tui-generated--menu");
      const value = component?.querySelector('[data-slot="value"]');
      if (value) value.textContent = target.textContent.trim();
      closeMenus();
      onStatus(`已选择 ${target.textContent.trim()}`);
      return;
    }
    if (target.matches(".tui-segmented-button__item")) {
      const component = target.closest(".tui-segmented-button");
      component?.querySelectorAll(".tui-segmented-button__item").forEach((item) => {
        const selected = item === target;
        item.classList.toggle("is-selected", selected);
        item.setAttribute("aria-pressed", String(selected));
      });
      onStatus(`Segmented Button · ${target.textContent.trim()}`);
      return;
    }
    if (target.matches(".tui-number-selector__step")) {
      const component = target.closest(".tui-number-selector");
      const input = component?.querySelector('input[type="number"]');
      if (input) {
        const step = Number(input.step || 1);
        const min = Number.isFinite(Number(input.min)) ? Number(input.min) : -Infinity;
        const max = Number.isFinite(Number(input.max)) ? Number(input.max) : Infinity;
        const next = Math.min(max, Math.max(min, Number(input.value || 0) + (target.dataset.direction === "increment" ? step : -step)));
        input.value = String(next);
        input.dispatchEvent(new Event("input", { bubbles: true }));
      }
      return;
    }
    if (target.matches(".tui-sidebar-item")) {
      selectSidebarItem(target);
      onStatus(`Sidebar · ${target.textContent.trim()}`);
    } else if (target.matches(".tui-list-card")) {
      target.closest(".tui-list-card-group")?.querySelectorAll(".tui-list-card").forEach((item) => {
        const selected = item === target;
        item.dataset.state = selected ? "selected" : "default";
        item.setAttribute("aria-pressed", String(selected));
      });
      onStatus(`List Card · ${target.querySelector('[data-slot="title"]')?.textContent.trim() ?? "已选择"}`);
    } else if (target.matches(".tui-pagination button")) {
      const pagination = target.closest(".tui-pagination");
      const pages = [...(pagination?.querySelectorAll("button[data-page]") ?? [])];
      const numericPages = pages.filter((button) => !["prev", "next"].includes(button.dataset.page));
      const maxPage = numericPages.length ? Math.max(...numericPages.map((b) => Number(b.dataset.page) || 1)) : 1;
      const current = Number(pagination?.querySelector('[aria-current="page"]')?.dataset.page ?? 1);
      const raw = target.dataset.page;
      const next = raw === "prev" ? Math.max(1, current - 1) : raw === "next" ? Math.min(maxPage, current + 1) : Number(raw);
      pages.forEach((button) => button.removeAttribute("aria-current"));
      pagination?.querySelector(`button[data-page="${next}"]`)?.setAttribute("aria-current", "page");
      const prevBtn = pagination?.querySelector('button[data-page="prev"]');
      const nextBtn = pagination?.querySelector('button[data-page="next"]');
      if (prevBtn) prevBtn.disabled = next <= 1;
      if (nextBtn) nextBtn.disabled = next >= maxPage;
      onStatus(`Pagination · 第 ${next} 页`);
    } else if (target.matches(".tui-breadcrumb a")) {
      event.preventDefault();
      onStatus(`Breadcrumb · ${target.textContent.trim()}`);
    } else if (target.matches(".tui-button")) {
      onStatus(`${componentTitle(id, "组件")} · 已触发`);
    }
  };

  const onContextMenu = (event) => {
    const contextMenu = event.target.closest?.('.tui-advanced-menu[data-component="context-menu"], .tui-generated[data-component="context-menu"]');
    if (!contextMenu || !root.contains(contextMenu)) return;
    const panel = contextMenu.querySelector(":scope > .tui-advanced-menu__panel, :scope > .tui-generated__menu");
    if (!panel) return;
    event.preventDefault();
    closeMenus();
    panel.hidden = false;
    panel.classList.add("is-open");
    const trigger = contextMenu.querySelector(":scope > .tui-advanced-menu__trigger, :scope > .tui-generated__control");
    trigger?.setAttribute("aria-expanded", "true");
    panel.querySelector('[role="menuitem"]')?.focus();
    onStatus("Context Menu · 右键已打开");
  };

  const onKeydown = (event) => {
    if (event.key === "Escape") {
      const layer = [...root.querySelectorAll(".tui-overlay-layer:not([hidden])")].at(-1);
      if (layer) {
        event.preventDefault();
        closeOverlay(layer, "取消");
        return;
      }
    }
    const listCard = event.target.closest?.(".tui-list-card[role=button]");
    if (listCard && root.contains(listCard) && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      listCard.click();
      return;
    }
    const target = event.target.closest?.(".tui-combobox__input, .tui-select__trigger, .tui-select__menu [role=option], .tui-tabs__list [role=tab], .tui-sub-tabs__list [role=tab], .tui-tree-view__item, .tui-color-picker__tabs [role=tab], .tui-advanced-menu__trigger, .tui-advanced-menu__item[role=menuitem], .tui-picker__trigger, .tui-attachment__menu-trigger, .tui-attachment__menu [role=menuitem]");
    if (!target || !root.contains(target)) return;
    if (target.matches(".tui-combobox__input")) {
      const component = target.closest(".tui-combobox");
      const menu = component?.querySelector(":scope > .tui-select__menu");
      if (event.key === "Escape") {
        event.preventDefault();
        closeMenus();
        target.setAttribute("aria-expanded", "false");
        target.focus();
        return;
      }
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        if (menu) {
          menu.hidden = false;
          target.setAttribute("aria-expanded", "true");
          const opts = [...menu.querySelectorAll('[role="option"]:not([hidden])')];
          opts[event.key === "ArrowDown" ? 0 : Math.max(0, opts.length - 1)]?.focus();
        }
        return;
      }
      if (event.key === "Enter" && menu && !menu.hidden) {
        const option = menu.querySelector('[role="option"]:not([hidden])');
        if (option) {
          event.preventDefault();
          option.click();
        }
      }
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      closeMenus();
      (target.closest(".tui-select, .tui-advanced-menu, .tui-advanced-menubar, .tui-picker")?.querySelector(".tui-select__trigger, .tui-advanced-menu__trigger, .tui-picker__trigger") ?? target.closest(".tui-attachment")?.querySelector(".tui-attachment__menu-trigger"))?.focus();
      return;
    }
    if (target.matches(".tui-tree-view__item") && ["ArrowDown", "ArrowUp", "ArrowRight", "ArrowLeft"].includes(event.key)) {
      const items = [...target.closest(".tui-tree-view")?.querySelectorAll('.tui-tree-view__item[role="treeitem"]') ?? []];
      const index = Math.max(0, items.indexOf(target));
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        items[(index + (event.key === "ArrowDown" ? 1 : items.length - 1)) % items.length]?.focus();
      } else if (event.key === "ArrowRight" && target.getAttribute("aria-expanded") === "false") {
        event.preventDefault();
        target.click();
      } else if (event.key === "ArrowLeft" && target.getAttribute("aria-expanded") === "true") {
        event.preventDefault();
        target.click();
      }
      return;
    }
    if (target.matches('[role="tab"]') && ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"].includes(event.key)) {
      event.preventDefault();
      const tabs = [...target.closest('[role="tablist"]')?.querySelectorAll('[role="tab"]') ?? []];
      const index = Math.max(0, tabs.indexOf(target));
      const next = tabs[(index + (event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : tabs.length - 1)) % tabs.length];
      next?.focus();
      next?.click();
      return;
    }
    if (target.matches('.tui-advanced-menu__item[role="menuitem"]')) {
      const menu = target.closest(".tui-advanced-menu__panel, .tui-advanced-menu__submenu");
      const items = [...menu?.querySelectorAll(":scope > .tui-advanced-menu__item-wrap > .tui-advanced-menu__item") ?? []];
      if (event.key === "ArrowRight" && target.classList.contains("has-submenu")) {
        event.preventDefault();
        target.click();
        return;
      }
      if (event.key === "ArrowLeft" && menu?.classList.contains("tui-advanced-menu__submenu")) {
        event.preventDefault();
        const parent = menu.previousElementSibling;
        menu.hidden = true;
        menu.classList.remove("is-open");
        parent?.setAttribute("aria-expanded", "false");
        parent?.focus();
        return;
      }
      if (["ArrowDown", "ArrowUp"].includes(event.key) && items.length) {
        event.preventDefault();
        const index = Math.max(0, items.indexOf(target));
        items[(index + (event.key === "ArrowDown" ? 1 : items.length - 1)) % items.length]?.focus();
        return;
      }
    }
    if (target.matches('[role="menuitem"]') && ["ArrowDown", "ArrowUp"].includes(event.key)) {
      const items = [...target.closest(".tui-attachment__menu")?.querySelectorAll('[role="menuitem"]') ?? []];
      if (!items.length) return;
      event.preventDefault();
      const index = Math.max(0, items.indexOf(target));
      items[(index + (event.key === "ArrowDown" ? 1 : items.length - 1)) % items.length]?.focus();
      return;
    }
    if (!target.matches('[role="option"]')) return;
    const opts = [...target.closest(".tui-select__menu")?.querySelectorAll('[role="option"]') ?? []];
    if (!opts.length || !["ArrowDown", "ArrowUp"].includes(event.key)) return;
    event.preventDefault();
    const index = Math.max(0, opts.indexOf(target));
    opts[(index + (event.key === "ArrowDown" ? 1 : opts.length - 1)) % opts.length].focus();
  };

  const onChange = (event) => {
    const control = event.target.closest?.("[data-semi-axis]");
    if (!control || !root.contains(control)) return;
    const example = control.closest('[data-overlay-example="semi-modal"]');
    const layer = example?.querySelector('[data-overlay-id="semi-modal"]');
    if (!layer) return;
    layer.dataset[control.dataset.semiAxis] = control.value;
    const dialog = layer.querySelector(".tui-dialog--semi");
    if (dialog) {
      dialog.setAttribute("aria-modal", String(layer.dataset.mode === "modal"));
      dialog.dataset.variant = `${layer.dataset.size}-${layer.dataset.surface}-${layer.dataset.mode}`;
      dialog.querySelectorAll("[data-field-control]").forEach((field) => { field.dataset.surface = layer.dataset.surface; });
    }
    onStatus(`Semi-modal · ${layer.dataset.size.toUpperCase()} · ${layer.dataset.surface} · ${layer.dataset.mode}`);
  };

  const onInput = (event) => {
    const input = event.target.closest(".tui-search input, .tui-field__control input, .tui-textarea textarea, .tui-generated--field input, .tui-generated--field textarea, .tui-input-otp__cell, .tui-slider input, .tui-color-picker__track, .tui-color-picker__hex-input, .tui-combobox__input, .tui-number-selector input");
    if (!input || !root.contains(input)) return;
    const search = input.closest(".tui-search");
    const clear = search?.querySelector("[data-slot=clear]");
    if (clear) clear.hidden = !input.value;
    if (search?.dataset) {
      const scoped = Boolean(search.querySelector("[data-slot=scope-selector]"));
      const advanced = Boolean(search.querySelector("[data-slot=advanced-search]"));
      search.dataset.state = input.value ? "typing" : "focus";
      search.dataset.variant = scoped ? (advanced ? "scoped-advanced-search" : "scoped-search") : (advanced ? "advanced-search" : "default");
    }
    if (input.matches(".tui-input-otp__cell") && input.value) {
      const cells = [...input.closest(".tui-input-otp__cells")?.querySelectorAll(".tui-input-otp__cell") ?? []];
      cells[cells.indexOf(input) + 1]?.focus();
    }
    if (input.matches(".tui-combobox__input")) {
      const component = input.closest(".tui-combobox");
      const menu = component?.querySelector(":scope > .tui-select__menu");
      if (menu) {
        const query = input.value.trim().toLowerCase();
        menu.querySelectorAll('[role="option"]').forEach((option) => { option.hidden = query ? !option.textContent.trim().toLowerCase().includes(query) : false; });
        input.dataset.filterActive = "true";
        menu.hidden = false;
        input.setAttribute("aria-expanded", "true");
      }
      onStatus("Combobox · 输入中");
    }
    if (input.matches(".tui-number-selector input")) onStatus(`Number Selector · ${input.value}`);
    if (input.matches(".tui-slider input")) {
      const min = Number.isFinite(Number(input.min)) ? Number(input.min) : 0;
      const max = Number.isFinite(Number(input.max)) && Number(input.max) > min ? Number(input.max) : 100;
      const val = Number(input.value || 0);
      const pct = max === min ? 0 : Math.max(0, Math.min(100, ((val - min) / (max - min)) * 100));
      input.closest(".tui-slider__control")?.style.setProperty("--tui-slider-value", `${pct}%`);
      input.closest(".tui-slider")?.querySelector("output")?.replaceChildren(ownerDocument.createTextNode(input.value));
    }
    if (input.matches(".tui-color-picker__track")) {
      input.closest(".tui-color-picker__field")?.querySelector("[data-color-picker-value]")?.replaceChildren(ownerDocument.createTextNode(input.value));
      input.setAttribute("aria-valuetext", input.value);
      const picker = input.closest(".tui-color-picker");
      if (picker) {
        const h = picker.querySelector('[data-color-picker-axis="hue"]')?.value ?? 0;
        const s = picker.querySelector('[data-color-picker-axis="saturation"]')?.value ?? 360;
        const b = picker.querySelector('[data-color-picker-axis="brightness"]')?.value ?? 360;
        const hex = hsbToHex(h, s, b);
        picker.dataset.colorValue = hex;
        picker.style.setProperty("--tui-color-picker-color", `#${hex}`);
        const hexInput = picker.querySelector("[data-color-picker-hex]");
        if (hexInput) hexInput.value = hex;
        onStatus(`ColorPicker · #${hex}`);
      }
    }
    if (input.matches(".tui-color-picker__hex-input")) {
      const picker = input.closest(".tui-color-picker");
      const normalized = String(input.value ?? "").replace(/^#/, "").toUpperCase().replace(/[^0-9A-F]/g, "").slice(0, 6).padEnd(6, "0");
      input.value = normalized;
      if (picker) {
        picker.dataset.colorValue = normalized;
        picker.style.setProperty("--tui-color-picker-color", `#${normalized}`);
      }
    }
  };

  const onFocusin = (event) => {
    const input = event.target.closest?.(".tui-input input, .tui-search input, .tui-textarea textarea, .tui-combobox__input");
    if (!input || !root.contains(input) || input.disabled) return;
    const inputOwner = input.closest(".tui-input, .tui-search, .tui-textarea, .tui-combobox");
    if (!inputOwner || (inputOwner.matches(".tui-input") && inputOwner.dataset.state === "error")) return;
    inputOwner.dataset.state = inputOwner.matches(".tui-search") && input.value ? "typing" : "focus";
  };

  const onFocusout = (event) => {
    const input = event.target.closest?.(".tui-input input, .tui-search input, .tui-textarea textarea, .tui-combobox__input");
    if (!input || !root.contains(input)) return;
    const inputOwner = input.closest(".tui-input, .tui-search, .tui-textarea, .tui-combobox");
    if (!inputOwner || (inputOwner.matches(".tui-input") && inputOwner.dataset.state === "error") || input.disabled) return;
    inputOwner.dataset.state = input.value ? "filled" : "default";
  };

  const onMouseover = (event) => {
    const target = event.target.closest?.(".tui-advanced-menu__item");
    if (!target || !root.contains(target)) return;
    const component = target.closest(".tui-advanced-menubar");
    if (!component || target.closest(".tui-advanced-menu__submenu")) return;
    const submenu = target.classList.contains("has-submenu")
      ? target.parentElement?.querySelector(":scope > .tui-advanced-menu__submenu")
      : null;
    if (!submenu) {
      closeAdvancedSubmenus(component);
      return;
    }
    if (submenu.hidden === false) return;
    closeAdvancedSubmenus(component, submenu);
    submenu.hidden = false;
    submenu.classList.add("is-open");
    target.setAttribute("aria-expanded", "true");
    onStatus("Menubar · 打开子菜单");
  };

  const onMouseout = (event) => {
    const component = event.target.closest?.(".tui-advanced-menubar");
    if (!component || !root.contains(component) || (event.relatedTarget && component.contains(event.relatedTarget))) return;
    closeAdvancedSubmenus(component);
  };

  const onDocumentClick = (event) => {
    if (!root.contains(event.target)) closeMenus();
  };

  const directOverlayAbort = new AbortController();
  root.querySelectorAll("[data-overlay-trigger]").forEach((trigger) => trigger.addEventListener("click", (event) => {
    event.stopPropagation();
    openOverlay(trigger);
  }, { signal: directOverlayAbort.signal }));
  root.querySelectorAll("[data-overlay-close], [data-overlay-action]").forEach((control) => control.addEventListener("click", (event) => {
    event.stopPropagation();
    const action = control.dataset.overlayAction;
    closeOverlay(control.closest(".tui-overlay-layer"), action === "confirm" ? control.textContent.trim() : action === "cancel" ? "取消" : "关闭");
  }, { signal: directOverlayAbort.signal }));

  root.addEventListener("click", onClick);
  root.addEventListener("contextmenu", onContextMenu);
  root.addEventListener("input", onInput);
  root.addEventListener("focusin", onFocusin);
  root.addEventListener("focusout", onFocusout);
  root.addEventListener("keydown", onKeydown);
  root.addEventListener("change", onChange);
  root.addEventListener("mouseover", onMouseover);
  root.addEventListener("mouseout", onMouseout);
  ownerDocument?.addEventListener?.("click", onDocumentClick);

  const removeTitlebarOverflow = bindTitlebarOverflow(root, {
    onAction: (action) => onStatus(`Titlebar · Main Detail · ${action}`)
  });
  const removeInputTagEntry = bindInputTagEntry(root);

  return () => {
    delete root.dataset.interactionsBound;
    root.removeEventListener("click", onClick);
    root.removeEventListener("contextmenu", onContextMenu);
    root.removeEventListener("input", onInput);
    root.removeEventListener("focusin", onFocusin);
    root.removeEventListener("focusout", onFocusout);
    root.removeEventListener("keydown", onKeydown);
    root.removeEventListener("change", onChange);
    root.removeEventListener("mouseover", onMouseover);
    root.removeEventListener("mouseout", onMouseout);
    ownerDocument?.removeEventListener?.("click", onDocumentClick);
    removeTitlebarOverflow();
    removeInputTagEntry();
    directOverlayAbort.abort();
  };
};

__exports["bindComponentInteractions"] = bindComponentInteractions;
},
84:(__exports,__require)=>{
__exports["renderPrimaryNavigationSidebar"] = renderPrimaryNavigationSidebar;
__exports["createPrimaryNavigationBlockSlots"] = createPrimaryNavigationBlockSlots;
const __imp0 = __require(5); const renderHtmlComponent = __imp0["renderHtmlComponent"];
const __imp1 = __require(24); const PRIMARY_NAVIGATION_DEFAULT_ITEMS = __imp1["PRIMARY_NAVIGATION_DEFAULT_ITEMS"]; const renderPrimaryNavigationBar = __imp1["renderPrimaryNavigationBar"];
const __imp2 = __require(85); const DEFAULT_COLLAPSIBLE_NAV_GROUPS = __imp2["DEFAULT_COLLAPSIBLE_NAV_GROUPS"]; const renderCollapsibleNavigationGroup = __imp2["renderCollapsibleNavigationGroup"];

const DEFAULT_BRAND_LABEL = "项目空间";
const DEFAULT_ARIA_LABEL = "主导航";
const DEFAULT_PRIMARY_ACTION = Object.freeze({
  label: "新建项目",
  iconName: "action/add"
});
const DEFAULT_ITEMS = Object.freeze([
  { label: "概览", icon: "navigation/grid", count: 1, selected: true },
  { label: "项目", icon: "object/file", count: 12 },
  { label: "成员", icon: "navigation/contacts" }
]);
const DEFAULT_PRIMARY_ITEMS = PRIMARY_NAVIGATION_DEFAULT_ITEMS;

const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;"
}[c]));

function renderActionButton(action, collapsed = false) {
  if (!action) return "";
  if (collapsed) {
    return renderHtmlComponent("button", {
      label: action.label,
      variant: "secondary-brand",
      size: action.size ?? "standard",
      mode: "icon",
      iconName: action.iconName ?? action.icon ?? "action/add",
      extraAttrs: ` title="${esc(action.label)}"`
    });
  }
  return renderHtmlComponent("button", {
    label: action.label,
    variant: action.variant ?? "secondary",
    size: action.size ?? "standard",
    mode: action.mode ?? "icon-text",
    iconName: action.iconName ?? action.icon ?? "action/add"
  });
}

function renderFooterButton(footerAction) {
  if (!footerAction) return "";
  return renderHtmlComponent("button", {
    label: footerAction.label,
    icon: footerAction.icon ?? footerAction.iconName ?? "action/settings",
    variant: footerAction.variant ?? "ghost",
    mode: footerAction.mode ?? "icon-text",
    size: footerAction.size ?? "standard"
  });
}

function renderPrimaryItemsBar(primaryItems, ariaLabel = "一级导航", primaryCount, orientation = "horizontal") {
  if (primaryItems === null) return "";
  return renderPrimaryNavigationBar({
    items: Array.isArray(primaryItems) && primaryItems.length ? primaryItems : DEFAULT_PRIMARY_ITEMS,
    count: primaryCount,
    ariaLabel,
    orientation,
    className: "pattern-runtime-preview-primary-items"
  });
}

function renderSidebarNav({ ariaLabel = DEFAULT_ARIA_LABEL, menuVariant, groupItemType = "sidebar", items, groups, collapsed = false } = {}) {
  const resolvedMenuVariant = menuVariant === "grouped" || (menuVariant === undefined && Array.isArray(groups) && groups.length > 0)
    ? "grouped"
    : "single";
  if (resolvedMenuVariant === "grouped") {
    const resolvedGroups = Array.isArray(groups) && groups.length
      ? groups
      : (groupItemType === "checkbox" || groupItemType === "checkbox-card"
          ? undefined
          : DEFAULT_COLLAPSIBLE_NAV_GROUPS.map((group) => ({ ...group, items: group.items.map((item) => ({ ...item })) })));
    return {
      menuVariant: "grouped",
      markup: renderCollapsibleNavigationGroup({ groups: resolvedGroups, itemType: groupItemType, ariaLabel, collapsed })
    };
  }
  return {
    menuVariant: "single",
    markup: renderHtmlComponent("sidebar", {
      ariaLabel,
      collapsed,
      items: Array.isArray(items) ? items : DEFAULT_ITEMS.map((item) => ({ ...item }))
    })
  };
}

/**
 * 渲染正式复用的「左侧导航」Block。
 * 内部严格复用标准组件：titlebar(brand)、button、sidebar（单菜单或可折叠导航分组）、primary-navigation-item（1-4 按钮）。
 */
function renderPrimaryNavigationSidebar(options = {}) {
  const {
    variant: rawVariant = "single-level",
    brandLabel = DEFAULT_BRAND_LABEL,
    showBrandHeader = true,
    showPrimaryAction = true,
    primaryAction: rawPrimaryAction = DEFAULT_PRIMARY_ACTION,
    showCalendar = false,
    calendar = null,
    ariaLabel = DEFAULT_ARIA_LABEL,
    menuVariant: rawMenuVariant,
    groupItemType = "sidebar",
    items,
    groups,
    collapsed = false,
    footerAction = null,
    primaryItems: rawPrimaryItems,
    primaryCount,
    primaryItemsAriaLabel = "一级导航",
    layout: rawLayout,
    className = ""
  } = options;

  const variant = rawVariant === "two-level" ? "two-level" : "single-level";
  const layout = rawLayout ?? (variant === "two-level" ? "three-column" : "two-column");
  const primaryAction = showPrimaryAction === false ? null : rawPrimaryAction;
  const primaryItems = rawPrimaryItems !== undefined
    ? rawPrimaryItems
    : (footerAction ? null : DEFAULT_PRIMARY_ITEMS.map((item) => ({ ...item })));

  const collapseToggleButton = renderHtmlComponent("button", {
    label: collapsed ? "展开左侧导航" : "收起左侧导航",
    variant: "ghost",
    size: "standard",
    mode: "icon",
    iconName: "navigation/panel-left",
    extraAttrs: ` data-nav-collapse-toggle aria-expanded="${collapsed ? "false" : "true"}" title="${collapsed ? "展开左侧导航" : "收起左侧导航"}"`
  });

  const headerMarkup = showBrandHeader
    ? `<div class="tui-block-primary-nav__header">${renderHtmlComponent("titlebar", {
        preset: "brand",
        label: brandLabel,
        size: "large",
        layout,
        showWindowControls: false
      })}<span class="tui-block-primary-nav__collapse">${collapseToggleButton}</span></div>`
    : "";

  const actionMarkup = primaryAction
    ? `<div class="tui-block-primary-nav__action">${renderActionButton(primaryAction, collapsed)}</div>`
    : "";

  const calendarOptions = { size: "small", ...(calendar && typeof calendar === "object" ? calendar : {}) };
  const hasCalendar = Boolean(showCalendar || calendar);
  const calendarMarkup = hasCalendar
    ? `<div class="tui-block-primary-nav__calendar">${renderHtmlComponent("calendar", calendarOptions)}</div>`
    : "";

  const { menuVariant, markup: sidebarMarkup } = renderSidebarNav({
    ariaLabel,
    menuVariant: rawMenuVariant,
    groupItemType,
    items,
    groups,
    collapsed
  });
  const navBlockAttr = menuVariant === "grouped" ? ' data-menu-block="collapsible-navigation-group"' : "";
  const navMarkup = `<div class="tui-block-primary-nav__nav" data-menu-variant="${esc(menuVariant)}"${navBlockAttr}>${sidebarMarkup}</div>`;

  const footerMarkup = footerAction
    ? `<div class="tui-block-primary-nav__footer">${renderFooterButton(footerAction)}</div>`
    : "";

  const primaryBarMarkup = primaryItems !== null && (!Array.isArray(primaryItems) || primaryItems.length > 0)
    ? `<div class="tui-block-primary-nav__bottom">${renderPrimaryItemsBar(primaryItems, primaryItemsAriaLabel, primaryCount, collapsed ? "vertical" : "horizontal")}</div>`
    : "";

  const classes = ["tui-block-primary-nav", className].filter(Boolean).join(" ");
  return `<div class="${esc(classes)}" data-block="primary-navigation-sidebar" data-variant="${esc(variant)}" data-menu-variant="${esc(menuVariant)}" data-has-action="${primaryAction ? "true" : "false"}" data-has-calendar="${hasCalendar ? "true" : "false"}" data-collapsed="${collapsed ? "true" : "false"}">${headerMarkup}<div class="tui-block-primary-nav__body">${actionMarkup}${calendarMarkup}${navMarkup}</div>${footerMarkup}${primaryBarMarkup}</div>`;
}

/**
 * 基于同一份参数生成供 createPatternRuntime 使用的左侧导航槽位对象，
 * 确保一级页面（Pattern A/B）与二级页面（continuation）共用同一套 Block 定义。
 */
function createPrimaryNavigationBlockSlots(options = {}) {
  const {
    showPrimaryAction = true,
    primaryAction: rawPrimaryAction = DEFAULT_PRIMARY_ACTION,
    ariaLabel = DEFAULT_ARIA_LABEL,
    menuVariant,
    items,
    groups,
    collapsed = false,
    footerAction = null,
    primaryItems: rawPrimaryItems,
    primaryCount,
    primaryItemsAriaLabel = "一级导航",
    mode = null
  } = options;

  const primaryAction = showPrimaryAction === false ? null : rawPrimaryAction;
  const primaryItems = rawPrimaryItems !== undefined
    ? rawPrimaryItems
    : (footerAction ? null : DEFAULT_PRIMARY_ITEMS.map((item) => ({ ...item })));
  const hasPrimaryItems = primaryItems !== null && (!Array.isArray(primaryItems) || primaryItems.length > 0);
  const resolvedMode = mode ?? (hasPrimaryItems ? "two-level" : "single-level");
  const navSlotId = resolvedMode === "two-level" ? "secondary-navigation-content" : "primary-navigation-shell";
  const { markup: sidebarMarkup } = renderSidebarNav({ ariaLabel, menuVariant, items, groups, collapsed });
  const slots = {
    [navSlotId]: `<div class="tui-block-primary-nav__slot" data-block-ref="primary-navigation-sidebar">${sidebarMarkup}</div>`
  };

  if (primaryAction) {
    slots["global-primary-action"] = renderActionButton(primaryAction);
  }
  if (footerAction) {
    slots["primary-navigation-footer"] = renderFooterButton(footerAction);
  }
  if (hasPrimaryItems) {
    slots["primary-navigation-bottom"] = renderPrimaryItemsBar(primaryItems, primaryItemsAriaLabel, primaryCount);
  }

  return slots;
}

},
85:(__exports,__require)=>{
__exports["renderCollapsibleNavigationGroup"] = renderCollapsibleNavigationGroup;
const __imp0 = __require(6); const escapeHtml = __imp0["escapeHtml"];
const __imp1 = __require(23); const disclosureState = __imp1["disclosureState"];
const __imp2 = __require(21); const sidebarNavMarkup = __imp2["sidebarNavMarkup"];
const __imp3 = __require(17); const avatarState = __imp3["avatarState"];
const __imp4 = __require(86); const DEFAULT_CHECKBOX_CARD_ITEMS = __imp4["DEFAULT_CHECKBOX_CARD_ITEMS"]; const renderCheckboxCard = __imp4["renderCheckboxCard"];

const DEFAULT_CHECKBOX_NAV_GROUPS = Object.freeze([
  Object.freeze({
    label: "我的日历",
    expanded: true,
    itemType: "checkbox",
    items: DEFAULT_CHECKBOX_CARD_ITEMS
  }),
  Object.freeze({
    label: "订阅日历",
    expanded: true,
    itemType: "checkbox",
    items: Object.freeze([
      Object.freeze({ id: "holiday-cn", label: "中国法定节假日", checked: true }),
      Object.freeze({ id: "release-cal", label: "版本发布日历", checked: false })
    ])
  })
]);

const DEFAULT_COLLAPSIBLE_NAV_GROUPS = Object.freeze([
  Object.freeze({
    label: "alice@company.com",
    expanded: true,
    items: Object.freeze([
      Object.freeze({ label: "收件箱", icon: "navigation/inbox", count: 12, selected: true }),
      Object.freeze({ label: "待处理工单", icon: "object/file", count: 4 })
    ])
  }),
  Object.freeze({
    label: "team@company.com",
    expanded: true,
    items: Object.freeze([
      Object.freeze({ label: "归档记录", icon: "action/archive" }),
      Object.freeze({ label: "系统设置", icon: "action/settings" })
    ])
  }),
  Object.freeze({
    label: "design@company.com",
    expanded: false,
    items: Object.freeze([
      Object.freeze({ label: "组件规范", icon: "object/file", count: 7 }),
      Object.freeze({ label: "设计评审", icon: "navigation/recent" })
    ])
  }),
  Object.freeze({
    label: "ops@company.com",
    expanded: false,
    items: Object.freeze([
      Object.freeze({ label: "告警通知", icon: "navigation/mail-unread", count: 3 }),
      Object.freeze({ label: "巡检日志", icon: "navigation/list" })
    ])
  })
]);

const EXTRA_MOCK_EMAIL_PREFIXES = ["support", "product", "qa", "release", "finance", "hr"];

const cloneGroups = (groups) =>
  groups.map((group) => ({
    ...group,
    items: group.items.map((item) => ({ ...item }))
  }));

function buildGroupsForCount(sourceGroups, count) {
  const base = cloneGroups(sourceGroups);
  if (!Number.isFinite(count) || count < 1) return base;
  const target = Math.floor(count);
  if (target <= base.length) return base.slice(0, target);
  const result = [...base];
  for (let i = base.length; i < target; i += 1) {
    const prefix = EXTRA_MOCK_EMAIL_PREFIXES[(i - base.length) % EXTRA_MOCK_EMAIL_PREFIXES.length];
    const suffix = i - base.length >= EXTRA_MOCK_EMAIL_PREFIXES.length ? `${i - base.length + 1}` : "";
    result.push({
      label: `${prefix}${suffix}@company.com`,
      expanded: false,
      items: [
        { label: "收件箱", icon: "navigation/inbox", count: (i % 5) + 1 },
        { label: "归档记录", icon: "action/archive" }
      ]
    });
  }
  return result;
}

/**
 * 渲染正式复用的「可折叠导航分组」Block（collapsible-navigation-group）。
 * 支持 1 组、2 组、3 组、4 组及多组（N 组）；内部严格复用标准组件：collapsible + sidebar。
 */
function renderCollapsibleNavigationGroup({
  groups,
  count,
  itemType = "sidebar",
  ariaLabel = "可折叠导航分组",
  collapsed = false,
  idPrefix = "sidebar-group-content",
  className = ""
} = {}) {
  const isCheckboxDefault = itemType === "checkbox" || itemType === "checkbox-card";
  const defaultGroups = isCheckboxDefault ? DEFAULT_CHECKBOX_NAV_GROUPS : DEFAULT_COLLAPSIBLE_NAV_GROUPS;
  const sourceGroups = Array.isArray(groups) && groups.length ? groups : defaultGroups;
  const resolvedGroups = buildGroupsForCount(sourceGroups, count).filter((group) => group && Array.isArray(group.items));
  if (!resolvedGroups.length) return "";

  const renderGroupContent = (group, heading, groupCollapsed) => {
    const resolvedType = group.itemType ?? itemType;
    if (resolvedType === "checkbox" || resolvedType === "checkbox-card") {
      return `<div class="tui-block-checkbox-card-list" role="group" aria-label="${escapeHtml(heading)}">${group.items.map((item, itemIndex) => renderCheckboxCard({ id: item.id ?? `${heading}-${itemIndex}`, ...item })).join("")}</div>`;
    }
    return sidebarNavMarkup({ items: group.items, ariaLabel: group.ariaLabel ?? heading, collapsed: groupCollapsed });
  };

  const classes = ["tui-sidebar-groups", "tui-block-collapsible-nav-group", className].filter(Boolean).join(" ");
  const groupsMarkup = resolvedGroups.map((group, index) => {
    const expanded = group.expanded !== false;
    const heading = group.label ?? group.title ?? `导航组 ${index + 1}`;
    const contentId = group.contentId ?? `${idPrefix}-${index + 1}`;
    return disclosureState("collapsible", {
      title: heading,
      expanded,
      disabled: Boolean(group.disabled),
      state: group.state ?? "default",
      contentId,
      content: renderGroupContent(group, heading, collapsed)
    });
  }).join("");

  const activeIndex = Math.max(0, resolvedGroups.findIndex((group) => group.expanded !== false));
  const activeGroup = resolvedGroups[activeIndex] ?? resolvedGroups[0];
  const activeHeading = activeGroup.label ?? activeGroup.title ?? `导航组 ${activeIndex + 1}`;
  const groupMenuOptions = resolvedGroups.map((group, index) => {
    const heading = group.label ?? group.title ?? `导航组 ${index + 1}`;
    const selected = index === activeIndex;
    return `<button type="button" role="menuitemradio" class="tui-advanced-menu__item" data-nav-group-option="${index}" data-group-label="${escapeHtml(heading)}" aria-checked="${selected}" aria-selected="${selected}"><span data-slot="label">${escapeHtml(heading)}</span></button>`;
  }).join("");
  const railGroupsItems = resolvedGroups.map((group, index) => {
    const heading = group.label ?? group.title ?? `导航组 ${index + 1}`;
    const itemsHtml = sidebarNavMarkup({
      items: group.items,
      ariaLabel: group.ariaLabel ?? heading,
      collapsed: true
    });
    return `<div class="tui-block-collapsible-nav-rail__items" data-nav-group-items="${index}"${index === activeIndex ? "" : " hidden"}>${itemsHtml}</div>`;
  }).join("");
  const railMarkup = `<div class="tui-block-collapsible-nav-rail" data-nav-group-rail data-active-group="${activeIndex}"><div class="tui-block-collapsible-nav-rail__switcher"><button type="button" class="tui-block-collapsible-nav-rail__avatar-btn" data-nav-group-avatar-trigger aria-haspopup="menu" aria-expanded="false" aria-label="切换导航分组：${escapeHtml(activeHeading)}" title="${escapeHtml(activeHeading)}">${avatarState({ name: activeHeading, size: 40, tone: "neutral" })}</button><div class="tui-advanced-menu__panel tui-block-collapsible-nav-rail__menu" data-nav-group-menu role="menu" hidden>${groupMenuOptions}</div></div>${railGroupsItems}</div>`;

  return `<nav class="${escapeHtml(classes)}" data-block="collapsible-navigation-group" data-group-count="${resolvedGroups.length}" data-item-type="${isCheckboxDefault ? "checkbox" : "sidebar"}" data-sidebar-layout="groups" data-collapsed="${collapsed ? "true" : "false"}" aria-label="${escapeHtml(ariaLabel)}">${groupsMarkup}</nav>${railMarkup}`;
}

__exports["DEFAULT_CHECKBOX_NAV_GROUPS"] = DEFAULT_CHECKBOX_NAV_GROUPS;
__exports["DEFAULT_COLLAPSIBLE_NAV_GROUPS"] = DEFAULT_COLLAPSIBLE_NAV_GROUPS;
},
86:(__exports,__require)=>{
__exports["renderMailCard"] = renderMailCard;
__exports["renderCheckboxCard"] = renderCheckboxCard;
__exports["renderScheduleCard"] = renderScheduleCard;
__exports["renderCard"] = renderCard;
const __imp0 = __require(9); const icon = __imp0["icon"];
const __imp1 = __require(6); const escapeHtml = __imp1["escapeHtml"];
const __imp2 = __require(5); const renderHtmlComponent = __imp2["renderHtmlComponent"];

const LOCK_ICON_SVG = '<svg class="tui-icon tui-icon--regular" data-icon-size="16" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2" ry="2" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/><path d="M7 11V7a5 5 0 0 1 10 0v4" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="16.5" r="1" fill="none" stroke="currentColor"/></svg>';

const DEFAULT_MAIL_CARD_ITEMS = Object.freeze([
  Object.freeze({
    id: "meeting-notice",
    sender: "zhuyucheng",
    subject: "【会议通知】陕西代表处2026年工作计划评审会",
    preview: "会议空间 WeMeeting",
    time: "09:42",
    unread: true,
    selected: false,
    encrypted: true,
    important: true,
    hasAttachment: false
  }),
  Object.freeze({
    id: "design-review",
    sender: "linna@company.com",
    subject: "HarmonyOS PC 组件规范评审纪要",
    preview: "请查收最新按钮尺寸与左侧导航 Block 复用说明附件。",
    time: "昨天",
    unread: false,
    selected: true,
    encrypted: false,
    important: false,
    hasAttachment: true,
    forwarded: true
  }),
  Object.freeze({
    id: "release-ready",
    sender: "release-bot@company.com",
    subject: "【版本通知】v0.1.1 离线原型包已就绪",
    preview: "包含 49 个动态组件及全部交互运行时，可直接双击打开。",
    time: "周一",
    unread: false,
    selected: false,
    encrypted: false,
    important: false,
    starred: true,
    hasAttachment: false
  })
]);

/**
 * 渲染「卡片」Block 中的邮件卡片变体（card / variant="mail"）。
 * 保持标准组件 ID（checkbox、icon）不变，默认三行结构，基准高度 92px。
 */
function renderMailCard(options = {}) {
  const {
    id = "mail-card-item",
    sender = "zhuyucheng",
    subject = "【会议通知】陕西代表处2026年工作计划评审会",
    preview = "会议空间 WeMeeting",
    time = "09:42",
    unread = false,
    selected = false,
    multiSelect = false,
    checked = false,
    encrypted = false,
    hasAttachment = false,
    forwarded = false,
    important = false,
    starred = false,
    disabled = false,
    className = ""
  } = options;

  const statusIcons = [];
  if (encrypted) statusIcons.push(`<span class="tui-block-mail-card__status-icon" title="加密邮件" aria-label="加密邮件">${LOCK_ICON_SVG}</span>`);
  if (hasAttachment) statusIcons.push(`<span class="tui-block-mail-card__status-icon" title="包含附件" aria-label="包含附件">${icon("object/attachment", "", { size: 16 })}</span>`);
  if (forwarded) statusIcons.push(`<span class="tui-block-mail-card__status-icon" title="已转发" aria-label="已转发">${icon("action/forward", "", { size: 16 })}</span>`);
  if (starred) statusIcons.push(`<span class="tui-block-mail-card__status-icon" title="星标邮件" aria-label="星标邮件">${icon("navigation/starred", "", { size: 16 })}</span>`);
  if (important) statusIcons.push(`<span class="tui-block-mail-card__status-icon is-important" title="重要邮件" aria-label="重要邮件">${icon("action/mark-important", "", { size: 16 })}</span>`);

  const selectionMarkup = multiSelect
    ? `<div class="tui-block-mail-card__selection">${renderHtmlComponent("checkbox", { label: "", checked: Boolean(checked), disabled: Boolean(disabled) })}</div>`
    : "";

  const subjectLeadingCjkBracket = /^[【\[（]/.test(String(subject));
  const classes = [
    "tui-block-card",
    "tui-block-mail-card",
    unread ? "is-unread" : "",
    selected ? "is-selected" : "",
    checked ? "is-checked" : "",
    multiSelect ? "is-multi-select" : "",
    disabled ? "is-disabled" : "",
    className
  ].filter(Boolean).join(" ");

  const subjectClass = `tui-block-mail-card__subject${subjectLeadingCjkBracket ? " has-leading-bracket" : ""}`;
  const previewMarkup = preview
    ? `<p class="tui-block-mail-card__preview" data-typography-role="body-m">${escapeHtml(preview)}</p>`
    : "";

  return `<article class="${escapeHtml(classes)}" data-block="card" data-card-type="mail" data-message-id="${escapeHtml(id)}" data-selection-mode="${multiSelect ? "multi" : "single"}"${unread ? ' data-unread="true"' : ""}${selected ? ' data-state="selected" aria-selected="true"' : ' aria-selected="false"'}${disabled ? ' aria-disabled="true"' : ' tabindex="0"'}>${selectionMarkup}<div class="tui-block-mail-card__top"><span class="tui-block-mail-card__sender" data-typography-role="${unread ? "subtitle-m" : "body-l"}">${escapeHtml(sender)}</span>${statusIcons.length ? `<span class="tui-block-mail-card__status-icons">${statusIcons.join("")}</span>` : ""}</div><div class="tui-block-mail-card__subject-row"><strong class="${subjectClass}" data-typography-role="${unread ? "subtitle-m" : "body-l"}">${escapeHtml(subject)}</strong><time class="tui-block-mail-card__time" data-typography-role="body-s">${escapeHtml(time)}</time></div>${previewMarkup}</article>`;
}

const DEFAULT_CHECKBOX_CARD_ITEMS = Object.freeze([
  Object.freeze({ id: "my-calendar", label: "我的日历", checked: true }),
  Object.freeze({ id: "team-schedule", label: "团队日程", checked: true }),
  Object.freeze({ id: "project-milestone", label: "项目里程碑", checked: false })
]);

/**
 * 渲染「卡片」Block 中的复选卡片变体（card / type="checkbox"）。
 * 内容：Checkbox + body-l 文本 + hover 右侧小尺寸删除图标按钮。
 * 高度 40px，上下左右内间距 8px，gap 8px，默认无底色，hover 背景 --color-neutral-dark-05。
 */
function renderCheckboxCard(options = {}) {
  const {
    id = "checkbox-card-item",
    label = "我的日历",
    checked = false,
    disabled = false,
    checkedColor,
    className = ""
  } = options;

  const checkboxMarkup = renderHtmlComponent("checkbox", {
    label: "",
    checked: Boolean(checked),
    disabled: Boolean(disabled),
    ...(checkedColor ? { checkedColor } : {})
  });
  const deleteButtonMarkup = renderHtmlComponent("button", {
    mode: "icon",
    variant: "ghost",
    size: "small",
    iconName: "action/delete",
    label: `删除 ${label}`,
    disabled: Boolean(disabled),
    extraAttrs: ` data-checkbox-card-delete="${escapeHtml(id)}"`
  });

  const classes = [
    "tui-block-card",
    "tui-block-checkbox-card",
    checked ? "is-checked" : "",
    disabled ? "is-disabled" : "",
    className
  ].filter(Boolean).join(" ");

  return `<div class="${escapeHtml(classes)}" data-block="card" data-card-type="checkbox" data-checkbox-card-id="${escapeHtml(id)}"${disabled ? ' aria-disabled="true"' : ""}><span class="tui-block-checkbox-card__control">${checkboxMarkup}</span><span class="tui-block-checkbox-card__label" data-typography-role="body-l">${escapeHtml(label)}</span><span class="tui-block-checkbox-card__actions">${deleteButtonMarkup}</span></div>`;
}

const DEFAULT_SCHEDULE_CARD_ITEMS = Object.freeze([
  Object.freeze({
    id: "schedule-organized",
    title: "陕西代表处2026年Q1工作计划评审会与重点项目排期对齐",
    location: "西安高新园区 A5-02 会议室",
    organizer: "赵博海",
    status: "organized",
    colorIndex: 0
  }),
  Object.freeze({
    id: "schedule-shared",
    title: "重点客户回访与交付批次确认会",
    location: "WeMeeting · 883-241-902",
    organizer: "吴盼盼",
    status: "shared",
    colorIndex: 1
  }),
  Object.freeze({
    id: "schedule-cancelled",
    title: "原定周四供应商对账沟通会",
    location: "西安经开园区 B2-104",
    organizer: "朱宇成",
    status: "cancelled",
    colorIndex: 2
  }),
  Object.freeze({
    id: "schedule-expired",
    title: "上周五版本发布复盘会议",
    location: "宝鸡数据中心远程会议",
    organizer: "陈佳",
    status: "expired",
    colorIndex: 3
  })
]);

/**
 * 渲染「卡片」Block 中的日程卡片变体（card / type="schedule"）。
 * 内容：日程标题（最多 3 行，随高度逐级折叠至 2 行 → 1 行）、会议地址、发起会议人。
 * Gap 0px，内边距上下 14px、左右 16px；外边距左/上/下 2px、右 12px；无左侧竖线。
 * 状态：organized（我发起）| shared（别人分享）| cancelled（已取消）| expired（已过期），支持 8 色循环（colorIndex 0–7，默认 0 浅蓝）。
 */
function renderScheduleCard(options = {}) {
  const {
    id = "schedule-card-item",
    title = "日程标题",
    location = "",
    organizer = "",
    status = "organized",
    colorIndex = 0,
    timeLabel = "",
    startTime = "",
    view = "default",
    compact = false,
    className = "",
    extraAttrs = ""
  } = options;

  const isMonth = view === "month";
  const validStatus = ["organized", "shared", "cancelled", "expired"].includes(status) ? status : "organized";
  const resolvedColor = ((Number(colorIndex) || 0) % 8 + 8) % 8;
  const classes = [
    "tui-block-card",
    "tui-block-schedule-card",
    `is-${validStatus}`,
    isMonth ? "is-month" : "",
    compact ? "is-compact" : "",
    className
  ].filter(Boolean).join(" ");

  const titleAttr = [title, location, organizer, timeLabel || startTime].filter(Boolean).join(" · ");

  if (isMonth) {
    const timeText = startTime || (timeLabel ? String(timeLabel).split(/[–\-]/)[0].trim() : "");
    const timeMarkup = timeText
      ? `<span class="tui-block-schedule-card__time" data-typography-role="body-m">${escapeHtml(timeText)}</span>`
      : "";
    return `<button type="button" class="${escapeHtml(classes)}" data-block="card" data-card-type="schedule" data-schedule-view="month" data-schedule-id="${escapeHtml(id)}" data-schedule-status="${escapeHtml(validStatus)}" data-color-index="${resolvedColor}" title="${escapeHtml(titleAttr)}"${extraAttrs}><span class="tui-block-schedule-card__inner">${timeMarkup}<strong class="tui-block-schedule-card__title" data-typography-role="subtitle-m">${escapeHtml(title)}</strong></span></button>`;
  }

  const locationMarkup = location
    ? `<span class="tui-block-schedule-card__location" data-typography-role="body-m">${escapeHtml(location)}</span>`
    : "";
  const organizerMarkup = organizer
    ? `<span class="tui-block-schedule-card__organizer" data-typography-role="body-m">${escapeHtml(organizer)}</span>`
    : "";

  return `<button type="button" class="${escapeHtml(classes)}" data-block="card" data-card-type="schedule" data-schedule-id="${escapeHtml(id)}" data-schedule-status="${escapeHtml(validStatus)}" data-color-index="${resolvedColor}" title="${escapeHtml(titleAttr)}"${extraAttrs}><span class="tui-block-schedule-card__inner"><strong class="tui-block-schedule-card__title" data-typography-role="subtitle-m">${escapeHtml(title)}</strong>${locationMarkup}${organizerMarkup}</span></button>`;
}

/**
 * 统一「卡片」Block 入口。
 * 内置变体：type = "mail"（邮件卡片）| "checkbox"（复选卡片）| "schedule"（日程卡片）。
 */
function renderCard(options = {}) {
  const { type = "mail", ...rest } = options;
  if (type === "mail") return renderMailCard(rest);
  if (type === "checkbox" || type === "checkbox-card") return renderCheckboxCard(rest);
  if (type === "schedule" || type === "schedule-card") return renderScheduleCard(rest);
  throw new Error(`Unsupported card block type: ${type}`);
}

__exports["DEFAULT_MAIL_CARD_ITEMS"] = DEFAULT_MAIL_CARD_ITEMS;
__exports["DEFAULT_CHECKBOX_CARD_ITEMS"] = DEFAULT_CHECKBOX_CARD_ITEMS;
__exports["DEFAULT_SCHEDULE_CARD_ITEMS"] = DEFAULT_SCHEDULE_CARD_ITEMS;
},
87:(__exports,__require)=>{
__exports["renderGroupedMailList"] = renderGroupedMailList;
const __imp0 = __require(5); const renderHtmlComponent = __imp0["renderHtmlComponent"];
const __imp1 = __require(6); const escapeHtml = __imp1["escapeHtml"];
const __imp2 = __require(86); const DEFAULT_MAIL_CARD_ITEMS = __imp2["DEFAULT_MAIL_CARD_ITEMS"]; const renderCard = __imp2["renderCard"];

const DEFAULT_GROUPED_MAIL_LIST = Object.freeze([
  Object.freeze({
    id: "today",
    title: "今天（2）",
    expanded: true,
    items: Object.freeze([
      DEFAULT_MAIL_CARD_ITEMS[0],
      DEFAULT_MAIL_CARD_ITEMS[1]
    ])
  }),
  Object.freeze({
    id: "earlier",
    title: "更早（1）",
    expanded: false,
    items: Object.freeze([
      DEFAULT_MAIL_CARD_ITEMS[2]
    ])
  })
]);

/**
 * 渲染正式复用的「分组列表」Block（grouped-mail-list）。
 * 内部严格组合标准组件 Accordion（分组展开/收起）+ 卡片 Block 的邮件卡片变体（renderCard type="mail"）。
 */
function renderGroupedMailList({
  groups = DEFAULT_GROUPED_MAIL_LIST,
  selectedId = "design-review",
  multiSelect = false,
  checkedIds = [],
  className = ""
} = {}) {
  const checkedSet = checkedIds instanceof Set ? checkedIds : new Set(checkedIds);
  const resolvedGroups = Array.isArray(groups) && groups.length ? groups : DEFAULT_GROUPED_MAIL_LIST;
  const classes = ["tui-block-grouped-mail-list", className].filter(Boolean).join(" ");

  const markup = resolvedGroups.map((group, index) => {
    const contentId = group.contentId ?? `grouped-mail-${group.id ?? index + 1}`;
    const items = Array.isArray(group.items) ? group.items : [];
    const cardsMarkup = `<div class="tui-block-grouped-mail-list__items">${items.map((item) => renderCard({
      type: "mail",
      ...item,
      multiSelect,
      selected: !multiSelect && item.id === selectedId,
      checked: multiSelect && checkedSet.has(item.id)
    })).join("")}</div>`;
    return renderHtmlComponent("accordion", {
      title: group.title ?? `分组 ${index + 1}`,
      expanded: group.expanded !== false,
      contentId,
      content: cardsMarkup
    });
  }).join("");

  return `<div class="${escapeHtml(classes)}" data-block="grouped-mail-list">${markup}</div>`;
}

__exports["DEFAULT_GROUPED_MAIL_LIST"] = DEFAULT_GROUPED_MAIL_LIST;
},
88:(__exports,__require)=>{
__exports["renderIconButtonGroup"] = renderIconButtonGroup;
const __imp0 = __require(7); const renderButton = __imp0["renderButton"];
const __imp1 = __require(6); const escapeHtml = __imp1["escapeHtml"];

const DEFAULT_ICON_BUTTON_GROUP_ITEMS = Object.freeze([
  Object.freeze({ id: "reply", label: "回复", iconName: "action/reply" }),
  Object.freeze({ id: "reply-all", label: "全部回复", iconName: "action/reply-all" }),
  Object.freeze({ id: "forward", label: "转发", iconName: "action/forward" }),
  Object.freeze({ id: "delete", label: "删除", iconName: "action/delete" })
]);

/**
 * 渲染正式共享 Block「图标按钮组」（icon-button-group）。
 * 内部严格复用标准 button 组件（纯图标 Ghost），支持 2 / 3 / 4 个及任意数量。
 */
function renderIconButtonGroup({
  items,
  count,
  variant = "ghost",
  size = "standard",
  ariaLabel = "图标按钮组",
  disabled = false,
  className = ""
} = {}) {
  const source = Array.isArray(items) && items.length ? items : DEFAULT_ICON_BUTTON_GROUP_ITEMS;
  const rawCount = Number.isFinite(count) ? Math.round(count) : source.length;
  const clampedCount = Math.max(1, Math.min(source.length, rawCount));
  const resolvedItems = source.slice(0, clampedCount);
  const resolvedSize = size === "small" ? "small" : "standard";
  const resolvedVariant = variant || "ghost";
  const classes = ["tui-block-icon-button-group", className].filter(Boolean).join(" ");

  const buttonsMarkup = resolvedItems.map((item, index) => {
    const label = item?.label ?? item?.id ?? `操作 ${index + 1}`;
    const iconName = item?.iconName ?? item?.icon ?? "action/more";
    const itemDisabled = Boolean(disabled || item?.disabled);
    return renderButton({
      label,
      variant: resolvedVariant,
      size: resolvedSize,
      mode: "icon",
      iconName,
      disabled: itemDisabled,
      state: itemDisabled ? "disabled" : "default",
      extraAttrs: ` title="${escapeHtml(label)}" data-action="${escapeHtml(item?.id ?? `action-${index + 1}`)}"`
    });
  }).join("");

  return `<div class="${escapeHtml(classes)}" data-block="icon-button-group" data-count="${clampedCount}" data-variant="${escapeHtml(resolvedVariant)}" data-size="${resolvedSize}" role="group" aria-label="${escapeHtml(ariaLabel)}">${buttonsMarkup}</div>`;
}

__exports["DEFAULT_ICON_BUTTON_GROUP_ITEMS"] = DEFAULT_ICON_BUTTON_GROUP_ITEMS;
},
89:(__exports,__require)=>{
__exports["collectHtmlComponentEvidence"] = collectHtmlComponentEvidence;
__exports["visualNodeState"] = visualNodeState;
__exports["collectHtmlVisualSnapshot"] = collectHtmlVisualSnapshot;
const __imp0 = __require(90); const componentIdentityEvidence = __imp0["componentIdentityEvidence"]; const collectComponentIdentityViolations = __imp0["collectComponentIdentityViolations"];

function collectHtmlComponentEvidence(root = document) {
  const nodes = [...root.querySelectorAll(".tui-component[data-component][data-logical-component]")];
  const patternRoot = root.querySelector("[data-pattern][data-structure-digest], [data-tui-pattern][data-structure-digest]");
  const rectEvidence = (node) => {
    const rect = node?.getBoundingClientRect?.();
    return rect ? { x: rect.x, y: rect.y, width: rect.width, height: rect.height } : null;
  };
  const stylesheetEvidence = [...(root.styleSheets ?? [])].map((stylesheet) => {
    try {
      return { href: stylesheet.href ?? "inline", loaded: true, ruleCount: stylesheet.cssRules.length };
    } catch {
      return { href: stylesheet.href ?? "inline", loaded: true, ruleCount: null };
    }
  });
  const patternStyle = patternRoot ? getComputedStyle(patternRoot) : null;
  const patternRegions = patternRoot ? [...patternRoot.querySelectorAll(":scope > [data-pattern-region], :scope > [data-ui-region], [data-tui-pane-role]")].map((node) => {
    const style = getComputedStyle(node);
    const readBoxStyle = (candidate) => {
      if (!candidate) return null;
      const candidateStyle = getComputedStyle(candidate);
      return {
        paddingInlineStart: candidateStyle.paddingInlineStart,
        paddingInlineEnd: candidateStyle.paddingInlineEnd,
        paddingBlockStart: candidateStyle.paddingBlockStart,
        paddingBlockEnd: candidateStyle.paddingBlockEnd
      };
    };
    const titleSegment = node.querySelector(":scope > [data-pattern-title-segment]");
    const scrollBody = node.querySelector(":scope > [data-pattern-scroll-body]");
    return {
      region: node.getAttribute("data-pattern-region") ?? node.getAttribute("data-ui-region") ?? node.getAttribute("data-tui-pane-role"),
      display: style.display,
      overflowX: style.overflowX,
      overflowY: style.overflowY,
      bounds: rectEvidence(node),
      padding: readBoxStyle(node),
      title: titleSegment ? { bounds: rectEvidence(titleSegment), padding: readBoxStyle(titleSegment) } : null,
      scrollBody: scrollBody ? { bounds: rectEvidence(scrollBody), padding: readBoxStyle(scrollBody), overflowY: getComputedStyle(scrollBody).overflowY } : null,
      slots: [...node.querySelectorAll(".tui-pattern-runtime__slot[data-pattern-slot]")].map((slot) => ({ id: slot.getAttribute("data-pattern-slot"), bounds: rectEvidence(slot), padding: readBoxStyle(slot) }))
    };
  }) : [];
  const interactiveSelector = "button, input, select, textarea, a[href], [role='button'], [role='checkbox'], [role='radio'], [role='switch'], [role='tab'], [role='menuitem'], [contenteditable='true']";
  const unclassifiedInteractive = [...root.querySelectorAll(interactiveSelector)]
    .filter((node) => !node.closest(".tui-component[data-component][data-logical-component], [data-custom-ui], [data-contract-ui]"))
    .map((node, index) => ({
      index,
      tag: node.tagName.toLowerCase(),
      role: node.getAttribute("role"),
      label: node.getAttribute("aria-label") ?? node.getAttribute("title") ?? node.textContent?.trim().slice(0, 80) ?? ""
    }));
  return {
    schemaVersion: 1,
    colorReferences: (root.querySelector?.("#app") ?? root).__tuiColorReferences?.getEvidence?.() ?? null,
    url: root.location?.href ?? null,
    pattern: patternRoot?.dataset.pattern ?? patternRoot?.dataset.tuiPattern ?? null,
    structureDigest: patternRoot?.dataset.structureDigest ?? null,
    stylesheets: stylesheetEvidence,
    patternLayout: patternRoot ? {
      display: patternStyle.display,
      gridTemplateColumns: patternStyle.gridTemplateColumns,
      gridTemplateRows: patternStyle.gridTemplateRows,
      bounds: rectEvidence(patternRoot),
      regions: patternRegions
    } : null,
    customRegions: [...root.querySelectorAll("[data-custom-ui]")].map((node) => node.getAttribute("data-custom-ui")).filter(Boolean),
    contractRegions: [...root.querySelectorAll("[data-contract-ui]")].map((node) => node.getAttribute("data-contract-ui")).filter(Boolean),
    unclassifiedInteractive,
    identityViolations: collectComponentIdentityViolations(root),
    components: nodes.map((node, index) => ({
      index,
      tagName: node.tagName.toLowerCase(),
      bounds: rectEvidence(node),
      identity: componentIdentityEvidence(node),
      rendererKey: node.dataset.rendererKey ?? node.dataset.component,
      componentId: node.dataset.component,
      framework: node.dataset.framework ?? null,
      logicalName: node.dataset.logicalComponent,
      variant: node.dataset.variant,
      state: node.dataset.state,
      region: node.closest("[data-ui-region], [data-pattern-region]")?.getAttribute("data-ui-region") ?? node.closest("[data-pattern-region]")?.getAttribute("data-pattern-region") ?? null,
      slots: [...new Set([...node.querySelectorAll("[data-slot]")].map((slotNode) => slotNode.getAttribute("data-slot")))],
      hiddenByDisclosure: Boolean(node.closest(".tui-disclosure__content[hidden]")),
      visible: Boolean(node.getClientRects().length && getComputedStyle(node).visibility !== "hidden")
    }))
  };
}

function visualNodeState(node, view) {
  const style = view.getComputedStyle(node);
  const rect = node.getBoundingClientRect();
  const visible = Boolean(node.getClientRects().length && style.display !== "none" && style.visibility !== "hidden" && Number(style.opacity || 1) > 0);
  const labelNode = node.querySelector("[data-slot='label'], .tui-button__label");
  const label = (labelNode?.textContent ?? node.textContent ?? "").trim();
  const labelVisible = Boolean(visible && label && (!labelNode || (labelNode.getClientRects().length && view.getComputedStyle(labelNode).display !== "none")) && !node.classList.contains("tui-button--icon"));
  const iconNode = node.querySelector("[data-slot='leading'] svg, [data-slot='leading'] img, svg, img");
  const iconRect = iconNode?.getBoundingClientRect?.() ?? null;
  const mode = node.classList.contains("tui-button--icon") || !labelVisible ? "icon" : "icon-text";
  return {
    htmlSelector: node.dataset.action ? `[data-action='${node.dataset.action}']` : null,
    label: labelVisible ? label : "",
    labelVisible,
    mode,
    visible,
    buttonWidth: Number(rect.width.toFixed(3)),
    buttonHeight: Number(rect.height.toFixed(3)),
    iconSize: iconRect ? { width: Number(iconRect.width.toFixed(3)), height: Number(iconRect.height.toFixed(3)) } : null,
    color: style.color,
    backgroundColor: style.backgroundColor,
    border: style.border,
    borderRadius: style.borderRadius,
    padding: style.padding,
    gap: style.gap,
    fontSize: style.fontSize,
    fontWeight: style.fontWeight,
    lineHeight: style.lineHeight,
  };
}

function collectHtmlVisualSnapshot(root = document, options = {}) {
  const view = root.defaultView ?? window;
  const actionsByRegion = {};
  for (const button of root.querySelectorAll("button[data-action]")) {
    // The overflow menu mirrors the visible business actions. It is not part
    // of the titlebar's rendered child order and must not overwrite the
    // computed state captured from the direct action buttons.
    if (button.matches("[data-overflow-menu-item='true']")) continue;
    const actionId = button.dataset.action;
    if (!actionId) continue;
    const uiRegion = button.closest("[data-ui-region]")?.getAttribute("data-ui-region") ?? "document";
    const region = uiRegion === "main-detail" && button.closest(".tui-titlebar__pane-actions")
      ? "detailTitlebarActions"
      : uiRegion;
    actionsByRegion[region] ??= { order: [], actions: {} };
    if (!actionsByRegion[region].order.includes(actionId)) actionsByRegion[region].order.push(actionId);
    actionsByRegion[region].actions[actionId] = visualNodeState(button, view);
  }
  return {
    schemaVersion: 2,
    source: "html-live-computed-style",
    capturedAt: new Date().toISOString(),
    url: view.location?.href ?? null,
    stateScope: options.stateScope ?? "default-visible",
    htmlSourceFingerprint: options.htmlSourceFingerprint ?? null,
    viewport: {
      width: Number(options.width ?? view.innerWidth),
      height: Number(options.height ?? view.innerHeight),
      devicePixelRatio: Number(view.devicePixelRatio ?? 1),
      zoom: Number(view.visualViewport?.scale ?? 1),
    },
    regions: actionsByRegion,
  };
}

},
90:(__exports,__require)=>{
__exports["componentIdentityEvidence"] = componentIdentityEvidence;
__exports["validateComponentIdentityEvidence"] = validateComponentIdentityEvidence;
__exports["collectComponentIdentityViolations"] = collectComponentIdentityViolations;
const __imp0 = __require(91); const componentIdentityContracts = __imp0["componentIdentityContracts"];

function componentIdentityEvidence(node) {
  const id = node.dataset.component;
  const contract = componentIdentityContracts[id];
  if (!contract) return null;
  const errors = [];
  if (node.tagName.toLowerCase() !== contract.tagName || !node.matches(contract.selector)) {
    errors.push(`Identity must be ${contract.tagName}${contract.selector}, found ${node.tagName.toLowerCase()}.${node.className}`);
  }
  if (contract.kind === 'item') {
    if (!node.matches('.tui-component[data-component="sidebar"][data-renderer-key="sidebar"][data-logical-component="Sidebar Item/Default"][data-framework="html"]')) errors.push('Missing Sidebar Item identity attributes');
    if (!node.querySelector('[data-slot="label"]')) errors.push('Missing label slot');
    if (!['default', 'hover', 'pressed', 'focus', 'selected', 'disabled'].includes(node.dataset.state)) errors.push('Invalid Sidebar Item state');
    if (node.disabled !== (node.dataset.state === 'disabled')) errors.push('Disabled attribute must agree with state');
    const selected = node.getAttribute('aria-current') === 'page';
    if (!['default', 'selected', 'collapsed'].includes(node.dataset.variant) || (node.dataset.variant === 'selected' && !selected) || (selected && !['selected', 'collapsed'].includes(node.dataset.variant))) errors.push('Selected variant must agree with aria-current');
    if (node.dataset.state !== 'disabled' && (node.dataset.state === 'selected') !== selected) errors.push('Selected state must agree with aria-current');
    return { contract, valid: errors.length === 0, errors, actualTagName: node.tagName.toLowerCase(), actualClassName: String(node.className) };
  }
  const scope = node.closest(contract.scopeSelector);
  const content = scope?.querySelector(contract.contentSelector);
  if (!scope) errors.push('Missing disclosure scope');
  if (scope && ['data-component', 'data-renderer-key', 'data-logical-component'].some(name => scope.hasAttribute(name))) errors.push('Wrapper must not own component identity');
  if (scope && scope.querySelectorAll(':scope > ' + contract.selector).length !== 1) errors.push('Disclosure scope must have exactly one direct trigger');
  if (!content || !content.id || node.getAttribute('aria-controls') !== content.id) errors.push('aria-controls must reference this disclosure scope content');
  const expanded = node.getAttribute(contract.stateAttribute);
  if (!['true', 'false'].includes(expanded)) errors.push('aria-expanded must be true or false');
  const expectedState = expanded === 'true' ? 'open' : 'default';
  if (node.dataset.variant !== expectedState) errors.push('Component variant must agree with aria-expanded');
  const allowedStates = node.disabled ? ['disabled'] : expanded === 'true' ? ['open'] : ['default', 'hover', 'pressed', 'focus'];
  if (!allowedStates.includes(node.dataset.state)) errors.push('Component state must agree with disabled/aria-expanded');
  if (content && content.hidden !== (expanded !== 'true')) errors.push('Content visibility must agree with aria-expanded');
  return {
    contract, valid: errors.length === 0, errors,
    actualTagName: node.tagName.toLowerCase(),
    actualClassName: String(node.className),
    controls: node.getAttribute('aria-controls'),
    expanded: expanded === 'true',
    relatedContentId: content?.id ?? null,
    relatedSlots: content ? ['content'] : []
  };
}

// Also used by the offline page validator against captured browser evidence.
function validateComponentIdentityEvidence(components, identityViolations = []) {
  if (!Array.isArray(components)) return ['Runtime evidence must contain components'];
  const failures = [...identityViolations];
  for (const item of components) {
    const contract = componentIdentityContracts[item.componentId ?? item.rendererKey];
    if (!contract) continue;
    if (!item.identity || item.identity.valid !== true || item.tagName !== contract.tagName || item.identity.contract?.selector !== contract.selector) {
      failures.push(`${item.logicalName}: identity must be ${contract.tagName}${contract.selector}; actual ${item.tagName ?? 'missing tag evidence'}; ${(item.identity?.errors ?? ['missing identity evidence; recapture with current runtime']).join('; ')}`);
    }
    if (item.visible !== false && (!item.bounds || item.bounds.width <= 0 || item.bounds.height <= 0)) failures.push(`${item.logicalName}: missing visible identity-node bounds`);
  }
  return failures;
}

// Scan expected node shapes independently, so absent identity cannot escape collection.
function collectComponentIdentityViolations(root) {
  const failures = [];
  for (const [id, contract] of Object.entries(componentIdentityContracts)) {
    for (const node of root.querySelectorAll(contract.selector)) {
      if (contract.kind !== 'item' && node.closest(contract.scopeSelector)?.getAttribute('data-disclosure-component') !== id) continue;
      if (!node.matches(`.tui-component[data-component="${id}"][data-renderer-key="${id}"][data-logical-component][data-framework="html"]`)) failures.push(`${id}: missing or incorrect identity on ${contract.tagName}${contract.selector}`);
    }
    if (contract.kind === 'item') for (const node of root.querySelectorAll(contract.scopeSelector + ', .tui-sidebar-groups')) {
      if (['data-component', 'data-renderer-key', 'data-logical-component'].some(name => node.hasAttribute(name))) failures.push(`${id}: list/group wrapper must not own component identity`);
    }
  }
  return failures;
}

},
91:(__exports,__require)=>{
// Generated from component-contracts/src/components/*.json. Do not edit.
const componentIdentityContracts = Object.freeze({
  "accordion": {
    "selector": ".tui-disclosure__trigger",
    "tagName": "button",
    "scopeSelector": ".tui-disclosure",
    "contentSelector": ":scope > .tui-disclosure__content",
    "stateAttribute": "aria-expanded",
    "wrapperOwnsIdentity": false
  },
  "collapsible": {
    "selector": ".tui-disclosure__trigger",
    "tagName": "button",
    "scopeSelector": ".tui-disclosure",
    "contentSelector": ":scope > .tui-disclosure__content",
    "stateAttribute": "aria-expanded",
    "wrapperOwnsIdentity": false
  },
  "sidebar": {
    "kind": "item",
    "selector": ".tui-sidebar-item",
    "tagName": "button",
    "scopeSelector": ".tui-sidebar",
    "wrapperOwnsIdentity": false
  }
});

__exports["componentIdentityContracts"] = componentIdentityContracts;
},
92:(__exports,__require)=>{
// Adapted from the canonical Text-to-UI HTML Gallery runtime.
// Origin and source hashes: maintenance/gallery-source.json. License: MIT.
const __imp0 = __require(4); const bindComponentInteractions = __imp0["bindComponentInteractions"];

const bindPreviewInteractions = (root, setStatus = () => {}, runtimeComponents = []) => {
  const contractDialogTriggers = new Map();
  const closeContractDialog = (dialog, reason = "关闭") => {
    if (!dialog || dialog.hidden) return;
    dialog.hidden = true;
    const trigger = contractDialogTriggers.get(dialog);
    trigger?.setAttribute("aria-expanded", "false");
    trigger?.focus();
    contractDialogTriggers.delete(dialog);
    setStatus(`组件规范 · ${reason}`);
  };

  const onContractClick = (event) => {
    const contractTrigger = event.target.closest?.("[data-contract-dialog-trigger]");
    if (contractTrigger && root.contains(contractTrigger)) {
      const dialog = root.querySelector(`#${CSS.escape(contractTrigger.getAttribute("aria-controls") ?? "")}`);
      if (dialog) {
        contractDialogTriggers.set(dialog, contractTrigger);
        dialog.hidden = false;
        contractTrigger.setAttribute("aria-expanded", "true");
        queueMicrotask(() => dialog.querySelector(".tui-contract-dialog__close")?.focus());
        setStatus("组件规范 · 已打开");
      }
      event.stopPropagation();
      return;
    }
    const contractCloseControl = event.target.closest?.("[data-contract-dialog-close]");
    if (contractCloseControl && root.contains(contractCloseControl)) {
      closeContractDialog(contractCloseControl.closest("[data-contract-dialog]"));
      event.stopPropagation();
    }
  };

  const onContractKeydown = (event) => {
    if (event.key !== "Escape") return;
    const contractDialog = [...root.querySelectorAll("[data-contract-dialog]:not([hidden])")].at(-1);
    if (contractDialog) {
      event.preventDefault();
      event.stopPropagation();
      closeContractDialog(contractDialog, "已关闭");
    }
  };

  // Capture phase ensures gallery contract dialogs intercept Escape/clicks before shared overlay handlers.
  root.addEventListener("click", onContractClick, true);
  root.addEventListener("keydown", onContractKeydown, true);

  const removeSharedInteractions = bindComponentInteractions(root, {
    onStatus: setStatus,
    runtimeComponents
  });

  return () => {
    root.removeEventListener("click", onContractClick, true);
    root.removeEventListener("keydown", onContractKeydown, true);
    removeSharedInteractions();
  };
};

__exports["bindPreviewInteractions"] = bindPreviewInteractions;
},
93:(__exports,__require)=>{
const __imp0 = __require(94); const frameworkLabels = __imp0["frameworkLabels"]; const sourceFor = __imp0["sourceFor"];

const list = (values) => Array.isArray(values) ? values.filter(Boolean) : [];

const contractInspectorData = (component, framework) => ({
  id: component.id ?? "",
  framework,
  frameworkLabel: frameworkLabels[framework] ?? framework,
  logicalName: component.logicalName,
  source: sourceFor(component, framework),
  variants: list(component.variants),
  states: list(component.allowedStates?.length ? component.allowedStates : component.states),
  props: list(component.props),
  slots: list(component.slots),
  behaviors: list(component.behaviors),
  tokenRoles: list(component.tokenRoles),
  note: component.contractNotes ?? ""
});

const contractInspectorGroups = (component, framework) => {
  const data = contractInspectorData(component, framework);
  const rows = [];
  if (data.id) rows.push(["组件 ID", data.id]);
  if (data.variants.length) rows.push(["支持变体", data.variants.join(" · ")]);
  if (data.states.length) rows.push(["支持状态", data.states.join(" · ")]);
  if (data.props.length) rows.push(["可传参数", data.props.join(" · ")]);
  return rows.length ? [{ label: "使用说明", rows }] : [];
};

const renderContractInspectorBodyHtml = (component, framework, escapeHtml, meta = {}) => {
  const data = contractInspectorData(component, framework);
  const contexts = list(meta?.contexts);
  const rows = [];

  if (data.id) {
    rows.push(`<div class="tui-contract-inspector__row"><dt>组件 ID</dt><dd><code class="tui-contract-inspector__id">${escapeHtml(data.id)}</code></dd></div>`);
  }
  if (data.variants.length) {
    rows.push(`<div class="tui-contract-inspector__row"><dt>支持变体</dt><dd>${data.variants.map((item) => `<span class="tui-contract-inspector__chip">${escapeHtml(item)}</span>`).join("")}</dd></div>`);
  }
  if (data.states.length) {
    rows.push(`<div class="tui-contract-inspector__row"><dt>支持状态</dt><dd>${data.states.map((item) => `<span class="tui-contract-inspector__chip">${escapeHtml(item)}</span>`).join("")}</dd></div>`);
  }
  if (data.props.length) {
    rows.push(`<div class="tui-contract-inspector__row"><dt>可传参数</dt><dd>${data.props.map((item) => `<code class="tui-contract-inspector__chip">${escapeHtml(item)}</code>`).join("")}</dd></div>`);
  }
  if (contexts.length) {
    rows.push(`<div class="tui-contract-inspector__row"><dt>适用场景</dt><dd>${contexts.map((item) => `<span class="tui-contract-inspector__chip tui-contract-inspector__chip--context">${escapeHtml(item)}</span>`).join("")}</dd></div>`);
  }

  return `<div class="tui-contract-inspector__body">
    ${rows.length ? `<dl class="tui-contract-inspector__list">${rows.join("")}</dl>` : ""}
    ${data.note ? `<p class="tui-contract-inspector__note">${escapeHtml(data.note)}</p>` : ""}
  </div>`;
};

__exports["contractInspectorData"] = contractInspectorData;
__exports["contractInspectorGroups"] = contractInspectorGroups;
__exports["renderContractInspectorBodyHtml"] = renderContractInspectorBodyHtml;
},
94:(__exports,__require)=>{
__exports["resolveComponentReadiness"] = resolveComponentReadiness;
let policy;
const setCatalogPolicy = value => { policy = value; };
const frameworkLabels = {html:"HTML"};
const readinessLabels = {approved:"Approved", provisional:"Provisional", blocked:"Blocked"};
const readinessDimensionLabels = {sourceReady:"源码",contractReady:"契约",visualParity:"视觉",behaviorParity:"行为",accessibilityParity:"可访问性",tokenParity:"Token"};
const sourceFor = component => component.frameworks?.html?.source ?? component.implementations?.html ?? "packages/components-html";
const readinessInfoFor = component => resolveComponentReadiness(component, policy);
function resolveComponentReadiness(component, policy) {
  if (!component?.logicalName) throw new Error("component readiness requires a canonical component");
  const requiredDimensions = policy.requiredDimensions ?? [];
  const unresolvedDimensions = requiredDimensions.filter((dimension) => component.readiness?.[dimension] !== true);
  const override = (policy.overrides ?? []).find((entry) => entry.logicalName === component.logicalName || entry.id === component.id);
  let level;
  let reason;
  if (override) {
    if (!policy.levels?.[override.level]) throw new Error(`invalid readiness override level for ${component.logicalName}: ${override.level}`);
    if (override.level === "approved" && (!override.evidence || String(override.evidence).trim().length === 0)) {
      throw new Error(`approved readiness override requires evidence: ${component.logicalName}`);
    }
    level = override.level;
    reason = override.reason || "Explicit component readiness override.";
  } else if (unresolvedDimensions.length === 0) {
    level = "approved";
    reason = "All required readiness dimensions are verified.";
  } else if (component.readiness?.sourceReady === true && component.readiness?.contractReady === true) {
    level = "provisional";
    reason = `Usable for preview; unresolved parity: ${unresolvedDimensions.join(", ")}.`;
  } else {
    level = "blocked";
    reason = `Unavailable readiness foundation: ${unresolvedDimensions.join(", ")}.`;
  }
  const allowedStages = policy.levels[level]?.allowedStages ?? [];
  return {
    level,
    reason,
    unresolvedDimensions,
    allowedStages,
    allowedInFastPreview: allowedStages.includes("fast-preview"),
    allowedInRelease: allowedStages.includes("release"),
    override: override ? { reason: override.reason ?? null, evidence: override.evidence ?? null } : null
  };
}


__exports["setCatalogPolicy"] = setCatalogPolicy;
__exports["frameworkLabels"] = frameworkLabels;
__exports["readinessLabels"] = readinessLabels;
__exports["readinessDimensionLabels"] = readinessDimensionLabels;
__exports["sourceFor"] = sourceFor;
__exports["readinessInfoFor"] = readinessInfoFor;
},
95:(__exports,__require)=>{
const __imp0 = __require(4); const createTitlebarSegments = __imp0["createTitlebarSegments"]; const renderHtmlComponent = __imp0["renderHtmlComponent"]; const renderPrimaryNavigationSidebar = __imp0["renderPrimaryNavigationSidebar"];
const __imp1 = __require(96); const bindPatternPaneResizers = __imp1["bindPatternPaneResizers"]; const createPatternRuntime = __imp1["createPatternRuntime"]; const createSecondaryPageRuntime = __imp1["createSecondaryPageRuntime"];

let patternRegistry = globalThis.__TUI_GALLERY_DATA__?.patternRegistry ?? null;

// Single source of truth for the primary-navigation-sidebar Block across
// Pattern A (two-pane), Pattern B (three-pane), and Secondary Page (continuation).
const renderSingleLevelNavBlock = () => renderPrimaryNavigationSidebar({
  variant: "single-level",
  brandLabel: "项目空间",
  showPrimaryAction: true,
  primaryAction: { label: "新建项目", iconName: "action/add" },
  menuVariant: "single",
  ariaLabel: "主导航",
  items: [
    { label: "概览", icon: "navigation/grid", count: 1, selected: true },
    { label: "项目", icon: "object/file", count: 12 },
    { label: "成员", icon: "navigation/contacts" }
  ],
  primaryItems: [
    { label: "工作台", iconName: "navigation/grid", selected: true },
    { label: "项目", iconName: "field/calendar" },
    { label: "消息", iconName: "navigation/mail-unread" },
    { label: "设置", iconName: "action/settings" }
  ]
});

const renderTwoLevelNavBlock = () => renderPrimaryNavigationSidebar({
  variant: "two-level",
  brandLabel: "任务工作台",
  showPrimaryAction: true,
  primaryAction: { label: "新建任务", iconName: "action/add" },
  menuVariant: "grouped",
  ariaLabel: "主导航",
  primaryItems: [
    { label: "工作台", iconName: "navigation/grid" },
    { label: "项目", iconName: "field/calendar", selected: true },
    { label: "消息", iconName: "navigation/mail-unread" }
  ]
});

const runtimePreviewSlots = (patternId) => ({
  "global-title-layer": runtimePreviewTitleLayer(patternId),
  "primary-navigation-block": patternId === "pattern-a-two-pane"
    ? renderSingleLevelNavBlock()
    : renderTwoLevelNavBlock()
});

const runtimePreviewTitleLayer = (patternId) => {
  const pattern = patternRegistry.patterns.find((candidate) => candidate.id === patternId);
  if (!pattern) return "";
  const segmentContent = patternId === "pattern-a-two-pane"
    ? {
      "primary-navigation": { slots: { label: "项目空间" } },
      "main-content": { slots: { "main-content-title": "概览" } }
    }
    : {
      "primary-navigation": { slots: { label: "任务工作台" } },
      "secondary-list": { slots: {} },
      "main-detail": { slots: { "main-detail-actions": [{ id: "more", label: "更多", icon: "action/more" }] } }
    };
  // Left brand titlebar is owned by primary-navigation-sidebar Block; render right-side segments only.
  const segments = createTitlebarSegments(pattern, segmentContent)
    .filter(({ region }) => region !== "primary-navigation");
  return `<div class="tui-pattern-runtime__title-segments" data-pattern-title-segments="${patternId}">${segments.map(({ region, ...segment }) => `<div class="tui-pattern-runtime__title-segment" data-pattern-title-segment="${region}">${renderHtmlComponent("titlebar", segment)}</div>`).join("")}</div>`;
};

const secondaryListCards = [
  { id: "client-design-system", type: "project", title: "客户端设计系统", meta: "1 小时前 · 3 位成员" },
  { id: "component-guidelines", type: "specification", title: "组件规范", meta: "2 小时前 · 4 位成员" },
  { id: "workbench-refresh", type: "workbench", title: "工作台改版", meta: "3 小时前 · 5 位成员" },
  { id: "release-check", type: "release", title: "发布检查", meta: "4 小时前 · 6 位成员" }
];

const runtimePreviewRegionContent = (patternId) => {
  if (patternId === "pattern-a-two-pane") {
    return {
      "main-content": `<div class="pattern-runtime-preview-content"><div class="pattern-runtime-preview-card"><strong data-typography-role="subtitle-m">项目概览</strong><span data-typography-role="body-m">页面内容由业务方填入，Pattern 只提供区域和滚动边界。</span></div><div class="pattern-runtime-preview-card pattern-runtime-preview-card--large"><span class="pattern-runtime-preview-line"></span><span class="pattern-runtime-preview-line pattern-runtime-preview-line--wide"></span><span class="pattern-runtime-preview-line pattern-runtime-preview-line--short"></span></div></div>`
    };
  }
  const secondaryListAction = renderHtmlComponent("button", {
    label: "筛选",
    variant: "ghost",
    size: "standard",
    mode: "icon",
    iconName: "action/filter",
    extraAttrs: ' data-pattern-content-slot="secondary-list-actions" data-action-scope="secondary-list"'
  });
  const secondaryListCardsMarkup = `<div class="tui-list-card-group" role="list" aria-label="任务列表">${secondaryListCards.map((card, index) => renderHtmlComponent("list-card", {
    title: card.title,
    description: card.meta,
    leadingIcon: "object/file",
    trailingSlot: "",
    selected: index === 0
  })).join("")}</div>`;
  return {
    "secondary-list": `<div class="pattern-runtime-preview-list"><div class="pattern-runtime-preview-list-heading"><strong data-typography-role="title-s">全部任务</strong><span class="pattern-runtime-preview-list-heading-actions" data-slot="actions">${secondaryListAction}</span></div><div class="pattern-runtime-preview-list-meta" data-slot="meta"><span data-typography-role="body-m">18 个项目</span></div>${secondaryListCardsMarkup}</div>`,
    "main-detail": `<div class="pattern-runtime-preview-content"><div class="pattern-runtime-preview-detail-heading"><strong data-typography-role="title-m">客户端设计系统</strong><span class="pattern-runtime-preview-status">进行中</span></div><p data-typography-role="body-m">这里是业务方详情内容。Renderer 负责 pane 顺序、标题段、滚动和 inset；页面内容仍由调用方提供。</p><div class="pattern-runtime-preview-card pattern-runtime-preview-card--large"><span class="pattern-runtime-preview-line"></span><span class="pattern-runtime-preview-line pattern-runtime-preview-line--wide"></span><span class="pattern-runtime-preview-line pattern-runtime-preview-line--short"></span></div></div>`
  };
};

const createPatternRuntimePreview = () => {
  const card = document.createElement("div");
  card.className = "pattern-runtime-renderer-card";
  card.dataset.patternId = "pattern-runtime-renderer";
  card.innerHTML = `
    <div class="pattern-toolbar">
      <div class="pattern-toolbar__controls">
        <div class="pattern-toolbar__group" data-runtime-pattern-group>
          <span class="pattern-toolbar__label">布局</span>
          ${renderHtmlComponent("segmented-button", { label: "Pattern 选择", options: ["A · 双栏", "B · 三栏"], value: "A · 双栏" })}
        </div>
      </div>
      <span class="gallery-note" data-runtime-preview-meta></span>
    </div>
    <div class="pattern-runtime-renderer-sample pattern-sample" data-runtime-preview-host aria-live="polite"></div>`;
  return card;
};

const setupPatternRuntimePreview = (root, onRender = null) => {
  const card = root.querySelector(".pattern-runtime-renderer-card");
  if (!card) return;
  const host = card.querySelector("[data-runtime-preview-host]");
  const meta = card.querySelector("[data-runtime-preview-meta]");
  const patternMap = { "A · 双栏": "pattern-a-two-pane", "B · 三栏": "pattern-b-three-pane" };
  const state = { patternLabel: "A · 双栏" };
  host.addEventListener("click", (event) => {
    const item = event.target.closest?.(".pattern-runtime-preview-list .tui-list-card");
    if (!item || !host.contains(item)) return;
    const title = item.querySelector('[data-slot="title"]')?.textContent?.trim();
    const detailHeading = host.querySelector(".pattern-runtime-preview-detail-heading strong");
    if (title && detailHeading) detailHeading.textContent = title;
  });
  const render = () => {
    const patternId = patternMap[state.patternLabel];
    const runtime = createPatternRuntime({
      registry: patternRegistry,
      patternId,
      mode: "runtime",
      slots: runtimePreviewSlots(patternId),
      regionContent: runtimePreviewRegionContent(patternId)
    });
    host.replaceChildren();
    host.insertAdjacentHTML("afterbegin", runtime.render());
    const contract = runtime.contract;
    meta.textContent = `${contract.paneOrder.join(" → ")} · min ${contract.minimumWindow?.width || 0}×${contract.minimumWindow?.height || 0}`;
    card.querySelectorAll("[data-runtime-pattern-group] .tui-segmented-button__item").forEach((btn) => {
      const selected = btn.dataset.value === state.patternLabel;
      btn.classList.toggle("is-selected", selected);
      btn.setAttribute("aria-pressed", String(selected));
    });
    onRender?.();
  };
  card.querySelectorAll("[data-runtime-pattern-group] .tui-segmented-button__item").forEach((btn) => btn.addEventListener("click", () => {
    state.patternLabel = btn.dataset.value;
    render();
  }));
  bindPatternPaneResizers(host);
  render();
};

const secondaryPageRuntimeContent = (layout) => `<div class="secondary-page-runtime-content"><div class="secondary-page-runtime-heading"><div><h4>${layout === "new-page" ? "项目设置" : "项目设置"}</h4><p>${layout === "new-page" ? "弹出新页面使用上下布局；顶部为 Titlebar_S。" : "延续一级布局进入项目设置，页面内容在主内容区滚动。"}</p></div>${renderHtmlComponent("button", { label: "保存", variant: "primary", size: "standard", mode: "text" })}</div><section class="secondary-page-runtime-form" aria-label="项目设置表单"><div class="secondary-page-runtime-setting"><span><strong>桌面通知</strong><small>项目有新动态时显示桌面提醒</small></span>${renderHtmlComponent("switch", { checked: true })}</div><div class="secondary-page-runtime-setting"><span><strong>邮件通知</strong><small>每天汇总一次重要动态</small></span>${renderHtmlComponent("switch", { checked: false })}</div></section></div>`;

const secondaryPageRuntimeSlots = (layout) => {
  const titlebar = layout === "new-page"
    ? renderHtmlComponent("titlebar", { preset: "standalone", label: "项目设置", size: "small" })
    : renderHtmlComponent("titlebar", {
      preset: "two-column-end",
      paneTitle: "项目设置",
      size: "large",
      mainContentLeading: { id: "back", label: "返回项目", icon: "navigation/back", buttonType: "icon" }
    });
  return {
    navigation: layout === "continuation" ? renderSingleLevelNavBlock() : renderPrimaryNavigationSidebar({
      showBrandHeader: false,
      primaryAction: null,
      footerAction: null,
      ariaLabel: "项目设置导航",
      items: [
        { label: "项目概览", icon: "navigation/grid" },
        { label: "项目设置", icon: "action/settings", selected: true },
        { label: "成员权限", icon: "navigation/contacts" }
      ]
    }),
    titlebar,
    content: secondaryPageRuntimeContent(layout)
  };
};

const createSecondaryPageRuntimePreview = () => {
  const card = document.createElement("div");
  card.className = "secondary-page-runtime-card";
  card.dataset.patternId = "secondary-page-runtime";
  card.innerHTML = `
    <div class="pattern-toolbar">
      <div class="pattern-toolbar__controls">
        <div class="pattern-toolbar__group" data-secondary-layout-group>
          <span class="pattern-toolbar__label">布局</span>
          ${renderHtmlComponent("segmented-button", { label: "Secondary Page 布局", options: ["延续一级布局", "弹出新页面"], value: "延续一级布局" })}
        </div>
      </div>
      <span class="gallery-note" data-secondary-runtime-meta></span>
    </div>
    <div class="secondary-page-runtime-sample pattern-sample" data-secondary-runtime-host aria-live="polite"></div>`;
  return card;
};

const setupSecondaryPageRuntimePreview = (root, onRender = null) => {
  const card = root.querySelector(".secondary-page-runtime-card");
  if (!card) return;
  const host = card.querySelector("[data-secondary-runtime-host]");
  const meta = card.querySelector("[data-secondary-runtime-meta]");
  const layoutMap = { "延续一级布局": "continuation", "弹出新页面": "new-page" };
  const state = { layoutLabel: "延续一级布局" };
  const render = () => {
    const layout = layoutMap[state.layoutLabel];
    const runtime = createSecondaryPageRuntime({
      layout,
      mode: "runtime",
      slots: secondaryPageRuntimeSlots(layout)
    });
    host.replaceChildren();
    host.insertAdjacentHTML("afterbegin", runtime.render());
    meta.textContent = layout === "continuation" ? "返回 + Titlebar_L" : "Titlebar_S + 上下布局";
    card.querySelectorAll("[data-secondary-layout-group] .tui-segmented-button__item").forEach((btn) => {
      const selected = btn.dataset.value === state.layoutLabel;
      btn.classList.toggle("is-selected", selected);
      btn.setAttribute("aria-pressed", String(selected));
    });
    onRender?.();
  };
  card.querySelectorAll("[data-secondary-layout-group] .tui-segmented-button__item").forEach((btn) => btn.addEventListener("click", () => {
    state.layoutLabel = btn.dataset.value;
    render();
  }));
  render();
};

const mountPatternBaseline = async (mount, preloadedRegistry = null, only = null, onRender = null) => {
  if (!mount) return;
  if (preloadedRegistry) patternRegistry = preloadedRegistry;
  if (!patternRegistry) {
    const response = await fetch("/api/patterns");
    if (!response.ok) throw new Error("Pattern registry unavailable");
    patternRegistry = await response.json();
  }
  const fragment = document.createDocumentFragment();
  if (!only || only === "primary") fragment.append(createPatternRuntimePreview());
  if (!only || only === "secondary") fragment.append(createSecondaryPageRuntimePreview());
  mount.replaceChildren(fragment);
  mount.dataset.patternReady = "true";
  if (!only || only === "primary") setupPatternRuntimePreview(mount, onRender);
  if (!only || only === "secondary") setupSecondaryPageRuntimePreview(mount, onRender);
};

__exports["mountPatternBaseline"] = mountPatternBaseline;
},
96:(__exports,__require)=>{
__exports["composePatternTitleSlots"] = composePatternTitleSlots;
const SLOT_CARDINALITY_RE = /^(\d+)(?:\.\.(\d+|n))?$/;

const clone = (value) => {
  if (typeof structuredClone === "function") return structuredClone(value);
  return JSON.parse(JSON.stringify(value));
};

const escapeHtml = (value) => String(value)
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;")
  .replaceAll("'", "&#39;");

const dataValue = (value) => escapeHtml(value ?? "");

const tokenCssVariable = (token) => {
  const tokenMap = {
    "layout/sidebar-expanded": "--layout-sidebar-width",
    "layout/sidebar-collapsed": "--layout-sidebar-width-collapsed",
    "layout/sidebar-wide": "--layout-sidebar-width-wide",
    "layout/secondary-pane": "--layout-secondary-pane-width",
    "layout/main-pane": "--layout-main-pane-width"
  };
  return tokenMap[token] || `--${String(token).replaceAll("/", "-")}`;
};

const patternList = (registry) => {
  if (!registry) return [];
  if (Array.isArray(registry)) return registry;
  if (registry.pattern && typeof registry.pattern === "object") return [registry.pattern];
  return Array.isArray(registry.patterns) ? registry.patterns : [];
};

const assertPattern = (pattern) => {
  if (!pattern || typeof pattern !== "object") throw new TypeError("Pattern Contract must be an object");
  if (!pattern.id) throw new Error("Pattern Contract is missing id");
  if (!Array.isArray(pattern.paneOrder) || pattern.paneOrder.length === 0) {
    throw new Error(`Pattern Contract ${pattern.id} is missing paneOrder`);
  }
  if (!Array.isArray(pattern.regions)) throw new Error(`Pattern Contract ${pattern.id} is missing regions`);
  if (!Array.isArray(pattern.slots)) throw new Error(`Pattern Contract ${pattern.id} is missing slots`);
  const regionIds = new Set(pattern.regions.map((region) => region.id));
  const duplicateRegions = pattern.paneOrder.filter((id, index) => pattern.paneOrder.indexOf(id) !== index);
  if (duplicateRegions.length) throw new Error(`Pattern Contract ${pattern.id} repeats pane(s): ${[...new Set(duplicateRegions)].join(", ")}`);
  const missingRegions = pattern.paneOrder.filter((id) => !regionIds.has(id));
  if (missingRegions.length) throw new Error(`Pattern Contract ${pattern.id} has undeclared pane(s): ${missingRegions.join(", ")}`);
  const slotIds = pattern.slots.map((slot) => slot.id);
  const duplicateSlots = slotIds.filter((id, index) => slotIds.indexOf(id) !== index);
  if (duplicateSlots.length) throw new Error(`Pattern Contract ${pattern.id} repeats slot(s): ${[...new Set(duplicateSlots)].join(", ")}`);
  return pattern;
};

/** Resolve a browser-safe Pattern Contract without reimplementing layout rules. */
const resolvePatternContract = (registry, patternId) => {
  const pattern = patternList(registry).find((candidate) => candidate.id === patternId);
  if (!pattern) throw new Error(`Unknown Pattern Contract: ${patternId}`);
  return clone(assertPattern(pattern));
};

const parseCardinality = (cardinality = "0..n") => {
  const match = String(cardinality).match(SLOT_CARDINALITY_RE);
  if (!match) throw new Error(`Invalid Pattern slot cardinality: ${cardinality}`);
  return { min: Number(match[1]), max: match[2] === undefined ? Number(match[1]) : match[2] === "n" ? Infinity : Number(match[2]) };
};

const normalizeSlotValues = (value) => {
  if (value === undefined || value === null || value === false) return [];
  return Array.isArray(value) ? value : [value];
};

const renderSlotValue = (value, context) => {
  const resolved = typeof value === "function" ? value(context) : value;
  if (resolved === undefined || resolved === null || resolved === false) return "";
  if (typeof resolved === "string" || typeof resolved === "number") return String(resolved);
  throw new TypeError(`Pattern slot ${context.slotId} must return an HTML string`);
};

const renderSlot = (slot, slots, context, mode) => {
  const values = normalizeSlotValues(slots[slot.id]);
  const cardinality = parseCardinality(slot.cardinality);
  if (values.length > cardinality.max) {
    throw new Error(`Pattern slot ${slot.id} accepts at most ${cardinality.max} value(s)`);
  }
  if (mode === "runtime" && values.length < cardinality.min) {
    throw new Error(`Pattern slot ${slot.id} requires ${cardinality.min} value(s) in runtime mode`);
  }
  const rendered = values.map((value, index) => renderSlotValue(value, { ...context, slot, slotId: slot.id, index }));
  if (rendered.length > 0) return rendered.join("");
  if (mode !== "skeleton") return "";
  return `<span class="tui-pattern-runtime__slot-placeholder" data-pattern-slot-placeholder="${dataValue(slot.id)}" aria-hidden="true"></span>`;
};

const slotByOwner = (pattern, owner) => pattern.slots.filter((slot) => slot.owner === owner);

const navigationPlacement = (pattern, slotId) => {
  const mode = pattern.navigationModes?.[0];
  return mode?.shellSlots?.find((slot) => slot.id === slotId)?.placement || null;
};

const renderSlotEnvelope = (slot, content, placement = null) => {
  const placementAttribute = placement ? ` data-pattern-shell-placement="${dataValue(placement)}"` : "";
  const shellSlotAttribute = placement ? ` data-pattern-shell-slot="${dataValue(slot.id)}"` : "";
  return `<div class="tui-pattern-runtime__slot" data-pattern-slot="${dataValue(slot.id)}"${shellSlotAttribute}${placementAttribute}>${content}</div>`;
};

const renderRegion = (pattern, region, slots, mode, regionContent = {}) => {
  const ownerSlots = slotByOwner(pattern, region.id);
  const regionAttributes = [
    `data-pattern-region="${dataValue(region.id)}"`,
    `data-tui-pane-role="${dataValue(region.id)}"`,
    `data-pattern-inset-owner="${dataValue(region.insetOwner)}"`,
    `data-pattern-scroll-owner="${dataValue(region.scrollOwner)}"`,
    `data-pattern-surface="${dataValue(region.surface)}"`,
    `data-pattern-width-token="${dataValue(region.width?.token || "fill")}"`,
    `data-pattern-divider-edges="${dataValue((region.dividerEdges || []).join(" "))}"`
  ];
  const isPrimary = region.id === "primary-navigation";
  if (isPrimary) {
    const blockValues = normalizeSlotValues(slots["primary-navigation-block"]);
    if (blockValues.length > 0) {
      const blockContent = blockValues.map((value, index) => renderSlotValue(value, { regionId: region.id, slotId: "primary-navigation-block", index, mode, placement: "block" })).join("");
      return `<section class="tui-pattern-runtime__pane tui-pattern-runtime__pane--navigation tui-pattern-runtime__pane--block" ${regionAttributes.join(" ")}>${blockContent}</section>`;
    }
  }
  const slotsMarkup = ownerSlots.map((slot) => {
    if (mode === "runtime" && slot.cardinality.startsWith("0..") && !normalizeSlotValues(slots[slot.id]).length) return "";
    const placement = navigationPlacement(pattern, slot.id);
    const content = renderSlot(slot, slots, { regionId: region.id, mode, placement }, mode);
    return renderSlotEnvelope(slot, content, placement);
  });
  const navBody = slotsMarkup.filter((markup, index) => {
    const placement = navigationPlacement(pattern, ownerSlots[index].id);
    return placement !== "top" && placement !== "bottom" && ownerSlots[index].id !== "primary-navigation-footer";
  }).join("");
  const navTop = slotsMarkup.filter((markup, index) => navigationPlacement(pattern, ownerSlots[index].id) === "top").join("");
  if (isPrimary) {
    const footer = ownerSlots.filter(slot => (slot.id === "primary-navigation-footer" || navigationPlacement(pattern, slot.id) === "bottom") && (mode === "skeleton" || normalizeSlotValues(slots[slot.id]).length))
      .map(slot => renderSlotEnvelope(slot, renderSlot(slot, slots, { regionId: region.id, mode, placement: "bottom" }, mode), "bottom")).join("");
    return `<section class="tui-pattern-runtime__pane tui-pattern-runtime__pane--navigation" ${regionAttributes.join(" ")}><div class="tui-pattern-runtime__navigation-top" data-pattern-shell-slot="navigation-top">${navTop}</div><div class="tui-pattern-runtime__scroll-body" data-pattern-scroll-body>${navBody}</div>${footer}</section>`;
  }
  const titleSlots = ownerSlots.filter((slot) => slot.id.endsWith("-actions") || slot.id.endsWith("-title"));
  const bodySlots = ownerSlots.filter((slot) => !titleSlots.includes(slot));
  const titleMarkup = titleSlots.map((slot) => renderSlotEnvelope(slot, renderSlot(slot, slots, { regionId: region.id, mode, placement: "title" }, mode), "title")).join("");
  const bodyMarkup = bodySlots.map((slot) => renderSlotEnvelope(slot, renderSlot(slot, slots, { regionId: region.id, mode, placement: "body" }, mode), "body")).join("");
  const pageContent = mode === "runtime" ? (regionContent[region.id] ?? "") : "";
  return `<section class="tui-pattern-runtime__pane tui-pattern-runtime__pane--content" ${regionAttributes.join(" ")}><header class="tui-pattern-runtime__pane-title" data-pattern-title-segment="${dataValue(region.id)}">${titleMarkup}</header><div class="tui-pattern-runtime__scroll-body" data-pattern-scroll-body>${bodyMarkup}${pageContent}</div></section>`;
};

/** Pattern-owned global title assembly; page compilers only provide slot values. */
function composePatternTitleSlots(pattern, slots) {
  const segments = pattern.titleLayer?.segments ?? [];
  if (segments.length < 2 || String(slots["global-title-layer"] ?? "").includes('tui-pattern-runtime__title-segments')) return slots;
  const result = {...slots};
  const candidateIds = (region, index) => index === 0 ? ["global-title-layer"] : pattern.slots.filter(slot => slot.owner === region && /(?:-title|-actions|-toolbar|-toggle)$/.test(slot.id)).map(slot => slot.id);
  if (!segments.slice(1).some(region => candidateIds(region, 1).some(id => normalizeSlotValues(slots[id]).length))) return slots;
  const markup = segments.map((region, index) => {
    const available = candidateIds(region, index).filter(id => normalizeSlotValues(slots[id]).length);
    const title = available.find(id => id.endsWith("-title"));
    const selected = title ? [title] : available;
    const content = selected.map(id => normalizeSlotValues(slots[id]).map((v,i) => renderSlotValue(v, {regionId:region,slotId:id,index:i})).join("")).join("");
    if (index > 0) for (const id of available) result[id] = "";
    return `<div class="tui-pattern-runtime__title-segment" data-pattern-title-segment="${dataValue(region)}">${content}</div>`;
  }).join("");
  result["global-title-layer"] = `<div class="tui-pattern-runtime__title-segments">${markup}</div>`;
  return result;
}

/** Render a framework-neutral HTML Pattern shell. Slots remain page-owned. */
const renderPatternHtml = ({ contract, patternContract, pattern, slots = {}, regionContent = {}, mode = "skeleton", framework = "html", structureDigest = null } = {}) => {
  const resolved = assertPattern(contract || patternContract || pattern);
  const hasNavBlock = normalizeSlotValues(slots["primary-navigation-block"]).length > 0;
  if (mode === "runtime" && !hasNavBlock) slots = composePatternTitleSlots(resolved, slots);
  if (framework !== "html") throw new Error(`HTML Pattern Runtime cannot render framework ${framework}`);
  if (!["skeleton", "runtime"].includes(mode)) throw new Error(`Unsupported Pattern Runtime mode: ${mode}`);
  const globalTitle = resolved.slots.find((slot) => slot.id === "global-title-layer");
  const titleMarkup = globalTitle
    ? renderSlot(globalTitle, slots, { regionId: "page", mode, placement: "global" }, mode)
    : "";
  const minWidth = resolved.minimumWindow?.width || 0;
  const minHeight = resolved.minimumWindow?.height || 0;
  const rootClasses = [
    "tui-pattern-runtime",
    `tui-pattern-runtime--${dataValue(resolved.id)}`,
    ...(hasNavBlock ? ["tui-pattern-runtime--nav-block"] : [])
  ].join(" ");
  const rootAttributes = [
    `class="${rootClasses}"`,
    `data-tui-pattern="${dataValue(resolved.id)}"`,
    `data-pattern="${dataValue(resolved.id)}"`,
    `data-pattern-mode="${dataValue(mode)}"`,
    `data-pattern-framework="${dataValue(framework)}"`,
    ...(structureDigest ? [`data-structure-digest="${dataValue(structureDigest)}"`] : []),
    `data-tui-pane-order="${dataValue(resolved.paneOrder.join(" "))}"`,
    `data-pattern-minimum-window="${dataValue(`${minWidth}x${minHeight}`)}"`,
    `data-pattern-authority="${dataValue(resolved.authority || "assets/design-system/pattern-contracts.json")}"`
  ];
  const panes = resolved.paneOrder.map((regionId) => {
    const region = resolved.regions.find((candidate) => candidate.id === regionId);
    return renderRegion(resolved, region, slots, mode, regionContent);
  }).join("");
  const resizersMarkup = resolved.id === "pattern-b-three-pane"
    ? `<div class="tui-pattern-runtime__resizer tui-pattern-runtime__resizer--primary" data-pattern-resizer="primary-navigation" role="separator" aria-orientation="vertical" aria-label="调整第一栏宽度"></div><div class="tui-pattern-runtime__resizer tui-pattern-runtime__resizer--secondary" data-pattern-resizer="secondary-list" role="separator" aria-orientation="vertical" aria-label="调整第二栏宽度"></div>`
    : "";
  return `<main ${rootAttributes.join(" ")}><header class="tui-pattern-runtime__global-title" data-pattern-slot="global-title-layer" data-pattern-global-title-layer>${titleMarkup}</header><div class="tui-pattern-runtime__pane-grid" data-pattern-pane-grid>${panes}</div>${resizersMarkup}</main>`;
};

const applyDataset = (root, key, value) => {
  if (value !== undefined && value !== null) root.dataset[key] = String(value);
};

/** Stamp an existing approved preview with the same runtime contract metadata. */
const decoratePatternRoot = (root, { contract, patternContract, pattern, mode = "skeleton", framework = "html" } = {}) => {
  if (!root || !root.dataset) throw new TypeError("Pattern root must be a DOM element");
  const resolved = assertPattern(contract || patternContract || pattern);
  applyDataset(root, "tuiPattern", resolved.id);
  applyDataset(root, "patternMode", mode);
  applyDataset(root, "patternFramework", framework);
  applyDataset(root, "tuiPaneOrder", resolved.paneOrder.join(" "));
  applyDataset(root, "patternMinimumWindow", `${resolved.minimumWindow?.width || 0}x${resolved.minimumWindow?.height || 0}`);
  applyDataset(root, "patternAuthority", resolved.authority || "assets/design-system/pattern-contracts.json");
  root.setAttribute("data-pattern-runtime", "shared");
  root.querySelectorAll("[data-pattern-region]").forEach((regionNode) => {
    const region = resolved.regions.find((candidate) => candidate.id === regionNode.dataset.patternRegion);
    if (!region) return;
    applyDataset(regionNode, "patternInsetOwner", region.insetOwner);
    applyDataset(regionNode, "patternScrollOwner", region.scrollOwner);
    applyDataset(regionNode, "patternSurface", region.surface);
    applyDataset(regionNode, "patternWidthToken", region.width?.token || "fill");
    applyDataset(regionNode, "patternDividerEdges", (region.dividerEdges || []).join(" "));
  });
  return { root, contract: resolved, mode, framework };
};

const bindPatternPaneResizers = (root = globalThis.document) => {
  if (!root?.addEventListener) return () => {};
  const ownerDocument = root.ownerDocument ?? (root.nodeType === 9 ? root : globalThis.document);
  const clamp = (value, min, max) => Math.min(max, Math.max(min, Math.round(value)));
  let activeDrag = null;

  const onPointerDown = (event) => {
    const handle = event.target?.closest?.("[data-pattern-resizer]");
    if (!handle || !root.contains(handle)) return;
    const region = handle.dataset.patternResizer;
    const runtimeRoot = handle.closest(".tui-pattern-runtime");
    const pane = runtimeRoot?.querySelector(`[data-pattern-region="${region}"]`);
    if (!runtimeRoot || !pane) return;
    event.preventDefault();
    const startX = event.clientX;
    const startWidth = pane.getBoundingClientRect().width;
    activeDrag = { handle, runtimeRoot, region, startX, startWidth };
    handle.classList.add("is-dragging");
    ownerDocument?.body?.classList?.add("is-resizing-pane");
  };

  const onPointerMove = (event) => {
    if (!activeDrag) return;
    const { runtimeRoot, region, startX, startWidth } = activeDrag;
    const delta = event.clientX - startX;
    if (region === "primary-navigation") {
      runtimeRoot.style.setProperty("--layout-sidebar-width", `${clamp(startWidth + delta, 180, 420)}px`);
    } else if (region === "secondary-list") {
      runtimeRoot.style.setProperty("--layout-secondary-pane-width", `${clamp(startWidth + delta, 220, 560)}px`);
    }
  };

  const stopDrag = () => {
    if (!activeDrag) return;
    activeDrag.handle.classList.remove("is-dragging");
    ownerDocument?.body?.classList?.remove("is-resizing-pane");
    activeDrag = null;
  };

  root.addEventListener("pointerdown", onPointerDown);
  ownerDocument?.addEventListener("pointermove", onPointerMove);
  ownerDocument?.addEventListener("pointerup", stopDrag);
  ownerDocument?.addEventListener("pointercancel", stopDrag);
  return () => {
    stopDrag();
    root.removeEventListener("pointerdown", onPointerDown);
    ownerDocument?.removeEventListener("pointermove", onPointerMove);
    ownerDocument?.removeEventListener("pointerup", stopDrag);
    ownerDocument?.removeEventListener("pointercancel", stopDrag);
  };
};

const createPatternRuntime = ({ registry, patternId, contract, patternContract, mode = "skeleton", framework = "html", slots = {}, regionContent = {} } = {}) => {
  const resolved = contract || patternContract || (registry ? resolvePatternContract(registry, patternId) : null);
  if (!resolved) throw new Error("createPatternRuntime requires patternId + registry or a resolved contract");
  const runtime = {
    contract: assertPattern(resolved),
    framework,
    mode,
    slots,
    regionContent,
    render(options = {}) {
      return renderPatternHtml({ contract: runtime.contract, framework: options.framework || framework, mode: options.mode || mode, slots: options.slots || slots, regionContent: options.regionContent || regionContent, structureDigest: options.structureDigest });
    },
    mount(root, options = {}) {
      if (!root) throw new TypeError("Pattern Runtime mount root was not found");
      root.innerHTML = runtime.render(options);
      return runtime;
    },
    decorate(root, options = {}) {
      return decoratePatternRoot(root, { contract: runtime.contract, framework: options.framework || framework, mode: options.mode || mode });
    }
  };
  return runtime;
};

const secondaryPageSlot = (slotId, slots, mode) => {
  const value = slots[slotId];
  if (value !== undefined && value !== null && value !== false) return typeof value === "function" ? value({ slotId, mode }) : String(value);
  if (mode === "runtime") throw new Error(`Secondary Page slot ${slotId} requires a value in runtime mode`);
  return `<span class="tui-secondary-page-runtime__slot-placeholder" data-secondary-page-slot-placeholder="${dataValue(slotId)}" aria-hidden="true"></span>`;
};

/** Render the two approved Secondary Page compositions using registered Titlebar slots. */
const renderSecondaryPageHtml = ({ layout = "continuation", slots = {}, mode = "skeleton", framework = "html" } = {}) => {
  if (!["continuation", "new-page"].includes(layout)) throw new Error(`Unsupported Secondary Page layout: ${layout}`);
  if (!["skeleton", "runtime"].includes(mode)) throw new Error(`Unsupported Secondary Page Runtime mode: ${mode}`);
  if (framework !== "html") throw new Error(`HTML Secondary Page Runtime cannot render framework ${framework}`);
  const navigation = layout === "continuation" ? `<aside class="tui-secondary-page-runtime__navigation" data-secondary-page-region="navigation">${secondaryPageSlot("navigation", slots, mode)}</aside>` : "";
  const titlebar = `<header class="tui-secondary-page-runtime__titlebar" data-secondary-page-slot="titlebar">${secondaryPageSlot("titlebar", slots, mode)}</header>`;
  const content = `<main class="tui-secondary-page-runtime__content" data-secondary-page-slot="content">${secondaryPageSlot("content", slots, mode)}</main>`;
  const titlebarSize = layout === "continuation" ? "large" : "small";
  const rootAttributes = [
    `class="tui-secondary-page-runtime tui-secondary-page-runtime--${dataValue(layout)}"`,
    `data-secondary-page-runtime="true"`,
    `data-secondary-page-layout="${dataValue(layout)}"`,
    `data-secondary-page-mode="${dataValue(mode)}"`,
    `data-secondary-page-titlebar-size="${titlebarSize}"`
  ];
  return `<section ${rootAttributes.join(" ")}>${navigation}${titlebar}${content}</section>`;
};

const createSecondaryPageRuntime = ({ layout = "continuation", mode = "skeleton", framework = "html", slots = {} } = {}) => ({
  layout,
  mode,
  framework,
  slots,
  render(options = {}) {
    return renderSecondaryPageHtml({ layout: options.layout || layout, mode: options.mode || mode, framework: options.framework || framework, slots: options.slots || slots });
  },
  mount(root, options = {}) {
    if (!root) throw new TypeError("Secondary Page Runtime mount root was not found");
    root.innerHTML = this.render(options);
    return this;
  }
});

__exports["tokenCssVariable"] = tokenCssVariable;

__exports["resolvePatternContract"] = resolvePatternContract;
__exports["renderPatternHtml"] = renderPatternHtml;
__exports["decoratePatternRoot"] = decoratePatternRoot;
__exports["bindPatternPaneResizers"] = bindPatternPaneResizers;
__exports["createPatternRuntime"] = createPatternRuntime;
__exports["renderSecondaryPageHtml"] = renderSecondaryPageHtml;
__exports["createSecondaryPageRuntime"] = createSecondaryPageRuntime;
}};const __cache={};function __require(id){if(__cache[id])return __cache[id];const exports=__cache[id]={};__modules[id](exports,__require);return exports;}__require(0);})();
