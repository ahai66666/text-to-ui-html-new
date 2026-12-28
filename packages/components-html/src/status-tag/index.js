import { renderMarkup } from "../shared/render-markup.js";
import { escapeHtml } from "../shared/core-escapeHtml.js";
import { attrs } from "../shared/core-attrs.js";

const STATUS_TAG_DEFAULT_LABELS = {
  success: "在线",
  warning: "待处理",
  danger: "异常",
  info: "同步中",
  neutral: "未知"
};

export const statusTagState = ({ label, tone = "success", className = "" } = {}) => {
  const resolvedTone = Object.prototype.hasOwnProperty.call(STATUS_TAG_DEFAULT_LABELS, tone) ? tone : "neutral";
  const resolvedLabel = label ?? STATUS_TAG_DEFAULT_LABELS[resolvedTone];
  const extraClass = className ? ` ${escapeHtml(className)}` : "";
  return `<span class="tui-component tui-status-tag tui-status-tag--${resolvedTone}${extraClass}" ${attrs("status-tag", "Status Tag/Default", resolvedTone, "default")} data-tone="${resolvedTone}" data-typography-role="body-m"><span class="tui-status-tag__dot" aria-hidden="true"></span><span class="tui-status-tag__label" data-slot="label">${escapeHtml(resolvedLabel)}</span></span>`;
};

export const componentId = "status-tag";
const renderer = (options = {}) => statusTagState(options);
export const render = (options) => renderMarkup(componentId, options, renderer);
export default render;
