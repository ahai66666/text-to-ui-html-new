import { renderMarkup } from '../shared/render-markup.js';
import { attrs } from "../shared/core-attrs.js";
import { escapeHtml } from "../shared/core-escapeHtml.js";

const defaultTabs = [
  { id: "overview", label: "概览", content: "工作空间概览" },
  { id: "projects", label: "项目", content: "项目列表" },
  { id: "members", label: "成员", content: "成员管理" }
];

export const tabsState = ({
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

export const componentId = "tabs";
const renderer = (options = {}) => tabsState(options);
export const render = (options) => renderMarkup(componentId, options, renderer);
export default render;
