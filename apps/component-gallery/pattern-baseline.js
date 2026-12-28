import {
  createTitlebarSegments,
  renderHtmlComponent,
  renderPrimaryNavigationSidebar
} from "../../packages/components-html/src/index.js";
import { bindPatternPaneResizers, createPatternRuntime, createSecondaryPageRuntime } from "../../packages/pattern-runtime/src/index.js";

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

export const mountPatternBaseline = async (mount, preloadedRegistry = null, only = null, onRender = null) => {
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
