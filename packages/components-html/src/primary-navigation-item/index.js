import { renderMarkup } from '../shared/render-markup.js';
import { escapeHtml } from "../shared/core-escapeHtml.js";
import { attrs } from "../shared/core-attrs.js";
import { icon } from "../shared/core-icon.js";

export const primaryNavigationIconAliases = Object.freeze({
  "primary-level/overview": "navigation/grid",
  "primary-level/calendar": "field/calendar",
  "primary-level/contacts": "navigation/contacts",
  "primary-level/mail": "navigation/mail-unread",
  "primary-level/settings": "action/settings"
});

export const resolvePrimaryNavigationIcon = (name) => primaryNavigationIconAliases[name] ?? name;

export const primaryNavigationItemState = ({ label = "项目", ariaLabel = label, iconName, icon: semanticIcon = "navigation/grid", selected = false, disabled = false, state = "default", className = "" } = {}) => {
  const resolvedState = disabled ? "disabled" : selected ? "selected" : state;
  const iconAlias = resolvePrimaryNavigationIcon(iconName ?? semanticIcon);
  return `<button class="tui-component tui-primary-navigation-item${className ? ` ${escapeHtml(className)}` : ""}" type="button" ${attrs("primary-navigation-item", "Primary Navigation Item/Level 1", selected ? "selected" : "default", resolvedState, ` data-placement="primary-navigation-shell" data-mode="icon-only"`)} aria-label="${escapeHtml(ariaLabel)}" aria-pressed="${selected}"${disabled ? " disabled" : ""}><span data-slot="icon">${icon(iconAlias, "", { size: 24 })}</span></button>`;
};

export const PRIMARY_NAVIGATION_DEFAULT_ITEMS = Object.freeze([
  { label: "工作台", iconName: "navigation/grid" },
  { label: "项目", iconName: "field/calendar", selected: true },
  { label: "消息", iconName: "navigation/mail-unread" },
  { label: "设置", iconName: "action/settings" }
]);

export function renderPrimaryNavigationBar({ items, count, ariaLabel = "一级导航", orientation = "horizontal", className = "" } = {}) {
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

export const componentId = "primary-navigation-item";
const renderer = (options = {}) => primaryNavigationItemState(options);
export const render = (options) => renderMarkup(componentId, options, renderer);
export default render;
