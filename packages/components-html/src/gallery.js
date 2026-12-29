import { sidebarItemState, sidebarState } from "./sidebar/index.js";
import { badgeState } from "./badge/index.js";
import { statusTagState } from "./status-tag/index.js";
import { primaryNavigationItemState, renderPrimaryNavigationBar } from "./primary-navigation-item/index.js";
import { escapeHtml } from "./shared/core-escapeHtml.js";
import { alertState } from "./alert/index.js";
import { snackbarState } from "./snackbar/index.js";
import { chipsState } from "./chips/index.js";
import { inputState } from "./input/index.js";
import { searchState } from "./search/index.js";
import { icon } from "./shared/core-icon.js";
import { attrs } from "./shared/core-attrs.js";
import { renderSplitDropdown, renderIconTextDropdown, renderButton } from "./button/index.js";
import { itemState } from "./item/index.js";
import { createTitlebarPreviewScenes } from "../../component-contracts/src/titlebar-segments.js";
import { titlebarState } from "./titlebar/index.js";
import { textareaState } from "./textarea/index.js";
import { fieldState } from "./field/index.js";
import { renderHtmlComponent, resolveHtmlRendererKey } from "./registry.js";
import { selectState } from "./select/index.js";
import { comboboxState } from "./combobox/index.js";
import { nativeSelectState } from "./native-select/index.js";
import { checkboxState } from "./checkbox/index.js";
import { radioState } from "./radio/index.js";
import { radioGroupState } from "./radio-group/index.js";
import { switchState } from "./switch/index.js";
import { numberSelectorState } from "./number-selector/index.js";
import { tabsState } from "./tabs/index.js";
import { subTabsState } from "./sub-tabs/index.js";
import { treeViewState } from "./tree-view/index.js";
import { disclosureState } from "./shared/core-disclosureState.js";
import { avatarState } from "./avatar/index.js";
import { tableState } from "./table/index.js";
import { paginationState } from "./pagination/index.js";
import { breadcrumbState } from "./breadcrumb/index.js";
import { progressState } from "./progress/index.js";
import { emptyState } from "./empty/index.js";
import { labelState } from "./label/index.js";
import { tooltipState } from "./tooltip/index.js";

export const badgeSpecimens = () => `<div class="tui-badge-group" aria-label="Badge 颜色示例">${badgeState({ label: "进行中", tone: "info" })}${badgeState({ label: "已完成", tone: "success" })}${badgeState({ label: "待处理", tone: "warning" })}${badgeState({ label: "错误", tone: "danger" })}${badgeState({ label: "未开始", tone: "neutral" })}</div>`;

export const statusTagSpecimens = () => `<div class="tui-status-tag-group" aria-label="Status Tag 状态示例">${statusTagState({ label: "在线", tone: "success" })}${statusTagState({ label: "待处理", tone: "warning" })}${statusTagState({ label: "异常", tone: "danger" })}${statusTagState({ label: "同步中", tone: "info" })}${statusTagState({ label: "未知", tone: "neutral" })}</div>`;

export const renderPrimaryNavigationItemGallery = () => {
  const scenarios = [
    [1, "1 个按钮"],
    [2, "2 个按钮"],
    [3, "3 个按钮"],
    [4, "4 个按钮"]
  ];
  return `<div class="tui-runtime-structural-grid" data-runtime-component="primary-navigation-item" style="display:grid;gap:12px;">${scenarios.map(([count, label]) => `<div class="tui-runtime-structural-cell" data-specimen="count-${count}"><span class="tui-runtime-surface-label">${label}</span><div style="width:240px;padding:8px 12px;border-radius:8px;background:var(--color-sidebar-bg,#f7f8fa);box-sizing:border-box;">${renderPrimaryNavigationBar({ count })}</div></div>`).join("")}</div>`;
};

export const alertRuntimeState = ({ specimens = [] } = {}) => `<div class="tui-feedback-specimens" data-runtime-component="alert">${specimens.map((specimen) => `<div class="tui-feedback-specimen" data-specimen="${escapeHtml(specimen.id ?? specimen.variant)}"><span class="tui-runtime-surface-label">${escapeHtml(specimen.label ?? specimen.variant)}</span>${alertState({ tone: specimen.variant, title: specimen.action, message: specimen.message })}</div>`).join("")}</div>`;

export const snackbarRuntimeState = ({ specimens = [] } = {}) => `<div class="tui-feedback-specimens" data-runtime-component="snackbar">${(specimens.length ? specimens : [{ id: "title-only", leftArea: "1" }, { id: "title-subtitle", leftArea: "2" }]).map((specimen) => {
  const titleSubtitle = specimen.leftArea === "2" || specimen.variant === "title-subtitle";
  return `<div class="tui-feedback-specimen" data-specimen="${escapeHtml(specimen.id ?? specimen.variant)}"><span class="tui-runtime-surface-label">${titleSubtitle ? "Title + Subtitle" : "Title"}</span>${snackbarState({ title: "Title", subtitle: titleSubtitle ? "Subtitle" : "", actionLabel: "文本按钮", leftArea: specimen.leftArea })}</div>`;
}).join("")}</div>`;

export const chipsRuntimeState = () => `<div class="tui-runtime-chips-gallery" data-runtime-component="chips">${chipsState()}</div>`;

export const stateLabel = (state) => ({ default: "Default", hover: "Hover", pressed: "Pressed", focus: "Focus", filled: "Filled", disabled: "Disabled", error: "Error" }[state] ?? state);

export function renderInputGallery() {
  const states = ["default", "hover", "focus", "filled", "disabled", "error"];
  const context = (surface, label) => `<section class="tui-runtime-state-group" data-surface-context="${surface}"><span data-typography-role="body-m">${label}</span><div class="tui-runtime-state-grid">${states.map((state) => `<div class="tui-runtime-state-cell"><span data-typography-role="body-s">${stateLabel(state)}</span>${inputState({ surface, state, value: state === "filled" ? "客户端设计系统" : "", disabled: state === "disabled" })}</div>`).join("")}</div></section>`;
  return `<div class="tui-runtime-core-gallery tui-runtime-input-gallery" data-component="input-gallery" data-framework="html"><p class="tui-runtime-note">白色内容面使用灰色输入面；灰色内容面使用白色输入面。下面每个控件都是真实 HTML Input 适配器，状态由 data-state 驱动。</p>${context("white", "White content surface")}${context("gray", "Gray content surface")}</div>`;
}

export function renderSearchGallery() {
  return `<div class="tui-runtime-core-gallery tui-runtime-search-gallery" data-component="search-gallery" data-framework="html"><p class="tui-runtime-note">Search 与 Input 共享 Surface 规则，输入、清除和 disabled 都由真实 DOM 控件提供。</p><div class="tui-runtime-surface-grid"><div class="tui-runtime-state-cell"><span data-typography-role="body-s">White content surface</span>${searchState({ surface: "white" })}</div><div class="tui-runtime-state-cell"><span data-typography-role="body-s">Gray content surface</span>${searchState({ surface: "gray" })}</div><div class="tui-runtime-state-cell"><span data-typography-role="body-s">Filled</span>${searchState({ surface: "white", state: "filled", value: "搜索项目" })}</div><div class="tui-runtime-state-cell"><span data-typography-role="body-s">Disabled</span>${searchState({ surface: "white", disabled: true })}</div></div></div>`;
}

export function renderSidebarGallery() {
  return `<div class="tui-runtime-core-gallery tui-runtime-sidebar-gallery"><p class="tui-runtime-note">每一行独立使用 Sidebar Item 身份，列表与分组只负责布局。</p>${sidebarState({items:[{label:"项目",count:24},{label:"Hover",state:"hover"},{label:"Pressed",state:"pressed"},{label:"Focus",state:"focus"},{label:"已选中",selected:true},{label:"Disabled",disabled:true}]})}${sidebarState({groups:[{label:"分组 A",items:[{label:"收件箱",count:12,selected:true}]},{label:"分组 B",items:[{label:"存档"}]}]})}</div>`;
}

export function renderListCardGallery() {
  const card = (title, state) => `<button class="tui-component tui-list-card" type="button" ${attrs("list-card", "List Item/White Surface/Default", state === "selected" ? "selected" : "default", state)} aria-pressed="${state === "selected" ? "true" : "false"}"><span data-slot="leading">${icon("navigation/list")}</span><span class="tui-list-card__content"><span class="tui-list-card__title" data-slot="title" data-typography-role="title-s">${title}</span><span class="tui-list-card__description" data-slot="description" data-typography-role="body-m">刚刚更新 · 12 位成员</span></span><span class="tui-list-card__meta" data-slot="trailing" data-typography-role="body-m">${stateLabel(state)}</span></button>`;
  return `<div class="tui-runtime-core-gallery tui-runtime-list-card-gallery" data-component="list-card-gallery" data-framework="html"><p class="tui-runtime-note">List Card 使用相同的真实 DOM 组件展示 Default、Hover、Pressed、Focus、Selected 和 Disabled。</p><div class="tui-runtime-state-grid tui-runtime-state-grid--single">${["default", "hover", "pressed", "focus", "selected", "disabled"].map((state) => `<div class="tui-runtime-state-cell"><span>${stateLabel(state)}</span>${card(state === "selected" ? "已选中的项目" : "HarmonyOS 组件规范", state)}</div>`).join("")}</div></div>`;
}

export function renderRuntimeHtmlComponent(id, options = {}) {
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

export const galleryCell = (name, content, className = "") => `<div class="tui-button-gallery__cell${className ? ` ${className}` : ""}"><span class="tui-button-gallery__label">${escapeHtml(name)}</span>${content}</div>`;

export const sectionRule = (title) => `<div class="tui-button-gallery__rule"><span>${escapeHtml(title)}</span></div>`;

export function renderButtonGallery() {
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
