import { renderMarkup } from '../shared/render-markup.js';
import { attrs } from "../shared/core-attrs.js";
import { icon } from "../shared/core-icon.js";
import { escapeHtml } from "../shared/core-escapeHtml.js";

const defaultBreadcrumbItems = [
  { label: "工作空间", href: "#" },
  { label: "项目", href: "#" },
  { label: "设置" }
];

export const breadcrumbState = ({
  items,
  label = "面包屑",
  value,
  disabled = false,
  state = "default"
} = {}) => {
  const list = Array.isArray(items) && items.length
    ? items.map(item => typeof item === "string" ? { label: item } : item)
    : value
      ? [...defaultBreadcrumbItems.slice(0, 2), { label: String(value) }]
      : defaultBreadcrumbItems;
  const separator = `<span class="tui-breadcrumb__separator" aria-hidden="true">${icon("navigation/chevron-right", "", { size: 20 })}</span>`;
  const parts = list.map((item, idx) => {
    const isLast = idx === list.length - 1;
    const text = escapeHtml(item.label ?? item.title ?? "");
    if (isLast) return `<span aria-current="page" data-typography-role="subtitle-m">${text}</span>`;
    return `<a href="${escapeHtml(item.href ?? "#")}" data-typography-role="body-l"${disabled ? ' aria-disabled="true"' : ""}>${text}</a>`;
  });
  return `<nav class="tui-component tui-breadcrumb" ${attrs("breadcrumb", "Breadcrumb/Default", "default", disabled ? "disabled" : state)} aria-label="${escapeHtml(label)}">${parts.join(separator)}</nav>`;
};

export const componentId = "breadcrumb";
const renderer = (options = {}) => breadcrumbState(options);
export const render = (options) => renderMarkup(componentId, options, renderer);
export default render;
