import { renderMarkup } from '../shared/render-markup.js';
import { attrs } from "../shared/core-attrs.js";
import { escapeHtml } from "../shared/core-escapeHtml.js";
import { inputState } from "../input/index.js";

export const fieldState = ({ surface = "white", state = "default", label = "项目名称", value = "客户端设计系统", placeholder = "", help = "这是一个必填字段", disabled = false } = {}) => {
  const inputMarkup = inputState({ surface, state, value, placeholder: placeholder || label, disabled });
  const helpMarkup = help ? `<span data-slot="help" data-typography-role="body-s">${escapeHtml(help)}</span>` : "";
  return `<div class="tui-component tui-field" ${attrs("field", "Field/Default", "default", disabled ? "disabled" : state, ` data-surface="${surface}"`)}><span data-slot="label" data-typography-role="body-m">${escapeHtml(label)}</span>${inputMarkup}${helpMarkup}</div>`;
};

export const componentId = "field";
const renderer = (options = {}) => fieldState(options);
export const render = (options) => renderMarkup(componentId, options, renderer);
export default render;
