import { renderMarkup } from '../shared/render-markup.js';
import { attrs } from "../shared/core-attrs.js";
import { escapeHtml } from "../shared/core-escapeHtml.js";
import { inputState } from "../input/index.js";
import { selectState } from "../select/index.js";

export const formFieldState = ({
  surface = "white",
  control = "input",
  required = false,
  error = "",
  value = "客户端设计系统",
  label,
  placeholder = "输入姓名后按 Enter",
  options = [],
  tags = [],
  disabled = false,
  readonly = false,
  layout
} = {}) => {
  const isReadonly = Boolean(readonly) || control === "readonly";
  const resolvedLabel = label !== undefined
    ? label
    : control === "select"
      ? "项目状态"
      : control === "tag-entry"
        ? "参与成员"
        : "项目名称";
  if (isReadonly) {
    return `<section class="tui-component tui-form-field" ${attrs("form-field", "Form Field/Readonly", "readonly", disabled ? "disabled" : "default", ` data-surface="${surface}" data-layout="readonly" data-readonly="true"`)}><span data-slot="label" data-typography-role="body-m">${escapeHtml(resolvedLabel)}</span><span class="tui-form-field__readonly-value" data-slot="value" data-typography-role="body-m">${escapeHtml(value)}</span></section>`;
  }
  const resolvedLayout = layout ?? (control === "tag-entry" ? "inline" : "stacked");
  const resolvedState = disabled ? "disabled" : error ? "error" : "default";
  const input = `<label class="tui-component tui-input" ${attrs("input", "Input/White Surface/Default", "default", resolvedState, ` data-surface="${surface}"`)}><input data-slot="value" data-typography-role="body-l" type="text" value="${escapeHtml(value)}" aria-label="${escapeHtml(resolvedLabel)}"${disabled ? " disabled" : ""}${error ? " aria-invalid=\"true\"" : ""}/></label>`;
  const select = selectState({ label: "", showLabel: false, surface, items: ["进行中", "已完成"], value: "进行中" });
  const tagEntry = inputState({
    surface,
    variant: "tag-entry",
    showLabel: false,
    label: resolvedLabel,
    placeholder,
    options,
    tags,
    disabled,
    state: error ? "error" : "default"
  });
  const controlMarkup = control === "select" ? select : control === "tag-entry" ? tagEntry : input;
  const layoutAttr = resolvedLayout === "inline" ? ` data-layout="inline"` : "";
  const labelRole = resolvedLayout === "inline" ? "body-l" : "subtitle-s";
  return `<section class="tui-component tui-form-field" ${attrs("form-field", "Form Field/Default", control, resolvedState, ` data-surface="${surface}" data-required="${required}"${layoutAttr}`)}><span data-slot="label" data-typography-role="${labelRole}">${required ? '<span class="tui-form-field__required" aria-hidden="true">*</span>' : ""}${escapeHtml(resolvedLabel)}</span><div class="tui-form-field__control" data-slot="control">${controlMarkup}</div>${error ? `<span class="tui-form-field__error" data-slot="error" role="alert" data-typography-role="body-s">${escapeHtml(error)}</span>` : ""}</section>`;
};

export const componentId = "form-field";
const renderer = (options = {}) => formFieldState(options);
export const render = (options) => renderMarkup(componentId, options, renderer);
export default render;
