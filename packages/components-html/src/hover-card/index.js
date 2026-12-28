import { renderMarkup } from '../shared/render-markup.js';
import { attrs } from "../shared/core-attrs.js";
import { escapeHtml } from "../shared/core-escapeHtml.js";

export const hoverCard = ({
  label = "组件说明",
  value = "查看组件的详细使用规则",
  disabled = false,
  state = "default"
} = {}) => `<div class="tui-component tui-advanced-hover-card" ${attrs("hover-card", "Hover Card/Default", "default", disabled ? "disabled" : state)}><button class="tui-button" type="button" data-variant="ghost" data-typography-role="body-l"${disabled ? " disabled" : ""}>${escapeHtml(label)}</button><div class="tui-advanced-hover-card__panel" role="tooltip"><strong data-typography-role="title-s">${escapeHtml(label)}</strong><span data-typography-role="body-m">${escapeHtml(value)}</span></div></div>`;

export const componentId = "hover-card";
const renderer = (options = {}) => hoverCard(options);
export const render = (options) => renderMarkup(componentId, options, renderer);
export default render;
