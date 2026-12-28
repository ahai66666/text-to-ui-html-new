import { renderMarkup } from '../shared/render-markup.js';
import { attrs } from "../shared/core-attrs.js";
import { escapeHtml } from "../shared/core-escapeHtml.js";
import { icon } from "../shared/core-icon.js";
import { menu } from "../shared/advanced-menu.js";

export const menuItems = ["进行中", "已完成", "已归档"];

export const selectState = ({ id = "select", label = "状态", showLabel = true, value, items, options, size = "standard", open = false, disabled = false, surface = "white" } = {}) => {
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

export const componentId = "select";
const renderer = (options = {}) => selectState(options);
export const render = (options) => renderMarkup(componentId, options, renderer);
export default render;
