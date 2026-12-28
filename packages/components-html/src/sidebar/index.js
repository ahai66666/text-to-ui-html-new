import { renderMarkup } from '../shared/render-markup.js';
import { slot } from "../shared/core-slot.js";
import { icon } from "../shared/core-icon.js";
import { escapeHtml } from "../shared/core-escapeHtml.js";
import { attrs } from "../shared/core-attrs.js";
import { disclosureState } from "../shared/core-disclosureState.js";

// Item identity belongs to the interactive row; list/group containers are layout only.
export const sidebarItemState = (item = {}) => {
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
export const sidebarItemsMarkup = (items = [], collapsed = false, showIcon = true) => items.map(item => sidebarItemState({ ...item, collapsed: item.collapsed ?? collapsed, showIcon: item.showIcon ?? showIcon })).join("");
export const sidebarNavMarkup = ({ items = [], ariaLabel = "主导航", collapsed = false, showIcon = true } = {}) => `<nav class="tui-sidebar" data-sidebar-layout="items" data-collapsed="${collapsed}" data-show-icon="${showIcon}" aria-label="${escapeHtml(ariaLabel)}">${sidebarItemsMarkup(items, collapsed, showIcon)}</nav>`;

export function sidebarInstanceCount(options = {}) {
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

export const sidebarState = (options = {}) => !Object.hasOwn(options, "items") && !Object.hasOwn(options, "groups") && Object.hasOwn(options, "label") ? sidebarItemState(options) : sidebarListState(options);

export const componentId = "sidebar";
const renderer = (options = {}) => sidebarState(options);
export const render = (options) => renderMarkup(componentId, options, renderer);
export default render;
