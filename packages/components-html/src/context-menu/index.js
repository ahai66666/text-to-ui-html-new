import { renderMarkup } from '../shared/render-markup.js';
import { attrs } from "../shared/core-attrs.js";
import { escapeHtml } from "../shared/core-escapeHtml.js";
import { menu } from "../shared/advanced-menu.js";
import { menuComponent } from "../shared/advanced-menuComponent.js";

const defaultContextItems = [
  { label: "复制", icon: "action/copy" },
  { label: "重命名", icon: "action/rename" },
  { label: "删除", icon: "action/delete" }
];

export const renderContextMenuPanel = ({ items = defaultContextItems, selectedValue = "", className = "" } = {}) => {
  const list = Array.isArray(items) && items.length
    ? items.map(item => typeof item === "string" ? { label: item } : item)
    : defaultContextItems;
  const classes = ["tui-component", "tui-advanced-menu__panel", "is-static-panel", className].filter(Boolean).join(" ");
  return `<div class="${escapeHtml(classes)}" ${attrs("context-menu", "Context Menu/Default", "default", "open")} role="menu">${menu(list, { selectedValue })}</div>`;
};

export const contextMenu = ({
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

export const componentId = "context-menu";
const renderer = (options = {}) => contextMenu(options);
export const render = (options) => renderMarkup(componentId, options, renderer);
export default render;
