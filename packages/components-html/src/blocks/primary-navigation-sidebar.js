import { render as renderButtonComponent } from "../button/index.js";
import { render as renderSidebarComponent } from "../sidebar/index.js";
import { render as renderTitlebarComponent } from "../titlebar/index.js";
import { render as renderCalendarComponent } from "../calendar/index.js";
import { PRIMARY_NAVIGATION_DEFAULT_ITEMS, renderPrimaryNavigationBar } from "../primary-navigation-item/index.js";
import { DEFAULT_COLLAPSIBLE_NAV_GROUPS, renderCollapsibleNavigationGroup } from "./collapsible-navigation-group.js";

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
    return renderButtonComponent({
      label: action.label,
      variant: "secondary-brand",
      size: action.size ?? "standard",
      mode: "icon",
      iconName: action.iconName ?? action.icon ?? "action/add",
      extraAttrs: ` title="${esc(action.label)}"`
    });
  }
  return renderButtonComponent({
    label: action.label,
    variant: action.variant ?? "secondary",
    size: action.size ?? "standard",
    mode: action.mode ?? "icon-text",
    iconName: action.iconName ?? action.icon ?? "action/add"
  });
}

function renderFooterButton(footerAction) {
  if (!footerAction) return "";
  return renderButtonComponent({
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
    markup: renderSidebarComponent({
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
export function renderPrimaryNavigationSidebar(options = {}) {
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

  const collapseToggleButton = renderButtonComponent({
    label: collapsed ? "展开左侧导航" : "收起左侧导航",
    variant: "ghost",
    size: "standard",
    mode: "icon",
    iconName: "navigation/panel-left",
    extraAttrs: ` data-nav-collapse-toggle aria-expanded="${collapsed ? "false" : "true"}" title="${collapsed ? "展开左侧导航" : "收起左侧导航"}"`
  });

  const headerMarkup = showBrandHeader
    ? `<div class="tui-block-primary-nav__header">${renderTitlebarComponent({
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
    ? `<div class="tui-block-primary-nav__calendar">${renderCalendarComponent(calendarOptions)}</div>`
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
export function createPrimaryNavigationBlockSlots(options = {}) {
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
