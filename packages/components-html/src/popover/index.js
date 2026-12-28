import { renderMarkup } from '../shared/render-markup.js';
import { attrs } from "../shared/core-attrs.js";
import { escapeHtml } from "../shared/core-escapeHtml.js";

export const popover = ({
  label = "筛选条件",
  value = "状态、负责人、更新时间",
  disabled = false,
  state = "default"
} = {}) => {
  const isOpen = state === "open";
  return `<div class="tui-component tui-advanced-popover" ${attrs("popover", "Popover/Default", "default", disabled ? "disabled" : state)}><button class="tui-button" type="button" data-variant="ghost" data-typography-role="body-l" aria-expanded="${isOpen ? "true" : "false"}"${disabled ? " disabled" : ""}>${escapeHtml(label)}</button><div class="tui-advanced-popover__panel" role="dialog"${isOpen ? "" : " hidden"}><strong data-typography-role="title-s">${escapeHtml(label)}</strong><span data-typography-role="body-m">${escapeHtml(value)}</span></div></div>`;
};

export const componentId = "popover";
const renderer = (options = {}) => popover(options);
export const render = (options) => renderMarkup(componentId, options, renderer);
export default render;
