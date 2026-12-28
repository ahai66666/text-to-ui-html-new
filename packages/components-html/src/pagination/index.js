import { renderMarkup } from '../shared/render-markup.js';
import { attrs } from "../shared/core-attrs.js";
import { icon } from "../shared/core-icon.js";
import { escapeHtml } from "../shared/core-escapeHtml.js";

export const paginationState = ({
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

export const componentId = "pagination";
const renderer = (options = {}) => paginationState(options);
export const render = (options) => renderMarkup(componentId, options, renderer);
export default render;
