import { renderMarkup } from '../shared/render-markup.js';
import { attrs } from "../shared/core-attrs.js";
import { escapeHtml } from "../shared/core-escapeHtml.js";

export const tooltipState = ({
  label = "刷新列表",
  value,
  disabled = false,
  state = "default"
} = {}) => `<div class="tui-component tui-tooltip" ${attrs("tooltip", "Tooltip/Default", "default", disabled ? "disabled" : state)}><button class="tui-button tui-button--ghost" type="button" data-variant="ghost" data-typography-role="body-l"${disabled ? " disabled" : ""}>${escapeHtml(label)}</button><span class="tui-tooltip__panel" role="tooltip" data-slot="content" data-typography-role="body-l">${escapeHtml(value ?? label)}</span></div>`;

export const componentId = "tooltip";
const renderer = (options = {}) => tooltipState(options);
export const render = (options) => renderMarkup(componentId, options, renderer);
export default render;
