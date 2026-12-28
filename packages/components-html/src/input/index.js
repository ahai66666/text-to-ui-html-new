import { renderMarkup } from '../shared/render-markup.js';
import { renderInputTagChip } from "../shared/core-renderInputTagChip.js";
import { escapeHtml } from "../shared/core-escapeHtml.js";
import { attrs } from "../shared/core-attrs.js";
import { icon } from "../shared/core-icon.js";
import { renderButton } from "../button/index.js";
import { selectState } from "../select/index.js";
import {
  DEFAULT_CONTACT_MENU_ITEMS,
  DEFAULT_CONTACT_FOOTER_ITEMS,
  renderContactMenuContent
} from "../shared/advanced-menu.js";

let nextInputTagEntryId = 0;
let nextInputUnderlineId = 0;

const renderTrailingSelect = (trailingSelect, fallbackId) => {
  if (!trailingSelect) return "";
  if (typeof trailingSelect === "string") {
    return `<div class="tui-input-underline__trailing" data-slot="trailing">${trailingSelect}</div>`;
  }
  const selectMarkup = selectState({
    id: trailingSelect.id ?? `${fallbackId}-trailing-select`,
    size: "small",
    surface: "gray",
    label: "",
    showLabel: false,
    ...trailingSelect
  });
  return `<div class="tui-input-underline__trailing" data-slot="trailing">${selectMarkup}</div>`;
};

export const inputUnderlineState = ({
  surface = "white",
  state = "default",
  label = "文本",
  showLabel = false,
  placeholder = "请输入内容",
  disabled = false,
  value = "",
  trailingSelect = null,
  id
} = {}) => {
  const resolvedState = disabled ? "disabled" : state;
  const inputId = id ?? `tui-input-underline-${++nextInputUnderlineId}`;
  const labelId = `${inputId}-label`;
  const valueAttr = value ? ` value="${escapeHtml(value)}"` : "";
  const labelA11yAttr = showLabel ? `aria-labelledby="${escapeHtml(labelId)}"` : `aria-label="${escapeHtml(label || placeholder)}"`;
  const labelMarkup = showLabel
    ? `<label class="tui-input-underline__label" id="${escapeHtml(labelId)}" for="${escapeHtml(inputId)}" data-slot="label" data-typography-role="body-l">${escapeHtml(label)}</label>`
    : "";
  const trailingMarkup = renderTrailingSelect(trailingSelect, inputId);
  const componentAttrs = attrs(
    "input",
    "Input/White Surface/Default",
    "underline",
    resolvedState,
    ` data-surface="${escapeHtml(surface)}"`
  );
  return [
    `<div class="tui-component tui-input tui-input--underline" ${componentAttrs}>`,
    labelMarkup,
    `<div class="tui-input-underline__editor">`,
    `<input id="${escapeHtml(inputId)}" class="tui-input-underline__input" data-slot="value" data-typography-role="body-l" type="text" placeholder="${escapeHtml(placeholder)}" ${labelA11yAttr}${valueAttr}${disabled ? " disabled" : ""}${state === "error" ? " aria-invalid=\"true\"" : ""} />`,
    trailingMarkup,
    `</div></div>`
  ].join("");
};

export const inputTagEntryState = ({
  surface = "white",
  state = "default",
  label = "成员",
  showLabel = false,
  placeholder = "输入姓名、工号或邮箱",
  disabled = false,
  value = "",
  options = [],
  contacts,
  contactMenuTitle = "最近联系人",
  footerItems = DEFAULT_CONTACT_FOOTER_ITEMS,
  trailingSelect = null,
  tags = [],
  id
} = {}) => {
  const resolvedState = disabled ? "disabled" : state;
  const inputId = id ?? `tui-input-tag-entry-${++nextInputTagEntryId}`;
  const labelId = `${inputId}-label`;
  const listboxId = `${inputId}-suggestions`;
  const normalizedOptions = Array.isArray(options)
    ? options.filter((option) => option !== null && option !== undefined && String(typeof option === "string" ? option : option?.name ?? option?.label ?? "").trim())
    : [];
  const resolvedContacts = Array.isArray(contacts)
    ? contacts
    : normalizedOptions.length > 0
      ? normalizedOptions
      : DEFAULT_CONTACT_MENU_ITEMS;
  const selectedTags = Array.isArray(tags) ? tags.map(String) : [];
  const chips = selectedTags.map(renderInputTagChip).join("");
  const optionsMarkup = renderContactMenuContent({
    title: contactMenuTitle,
    contacts: resolvedContacts,
    footerItems,
    itemRole: "option",
    selectable: true,
    optionIdPrefix: `${listboxId}-option`,
    removable: true
  });
  const valueAttr = value ? ` value="${escapeHtml(value)}"` : "";
  const labelA11yAttr = showLabel ? `aria-labelledby="${escapeHtml(labelId)}"` : `aria-label="${escapeHtml(label)}"`;
  const labelMarkup = showLabel
    ? `<label class="tui-input-tag-entry__label" id="${escapeHtml(labelId)}" for="${escapeHtml(inputId)}" data-slot="label" data-typography-role="body-l">${escapeHtml(label)}</label>`
    : "";
  const contactsButtonMarkup = `<span class="tui-input-tag-entry__contacts" data-action="open-contacts">${renderButton({ mode: "icon", variant: "ghost", size: "standard", icon: "navigation/contacts", label: "从通讯录选择", disabled })}</span>`;
  const trailingMarkup = renderTrailingSelect(trailingSelect, inputId);
  const componentAttrs = attrs(
    "input",
    "Input/Tag Entry/Default",
    "tag-entry",
    resolvedState,
    ` data-surface="${escapeHtml(surface)}" data-input-tag-entry`
  );
  return [
    `<div class="tui-component tui-input tui-input--tag-entry" ${componentAttrs} role="group" ${labelA11yAttr}>`,
    labelMarkup,
    `<div class="tui-input-tag-entry__editor">`,
    `<div class="tui-input-tag-entry__tags" data-slot="tags" role="list" aria-label="${escapeHtml(label)}已选">${chips}</div>`,
    `<input id="${escapeHtml(inputId)}" class="tui-input-tag-entry__input" data-slot="value" data-typography-role="body-l" type="text" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="${escapeHtml(listboxId)}" ${labelA11yAttr} autocomplete="off" placeholder="${escapeHtml(placeholder)}"${valueAttr}${disabled ? " disabled" : ""} />`,
    contactsButtonMarkup,
    trailingMarkup,
    `<div id="${escapeHtml(listboxId)}" class="tui-advanced-menu__panel tui-advanced-menu__panel--contact tui-input-tag-entry__menu" role="listbox" aria-label="${escapeHtml(label)}建议" hidden>${optionsMarkup}<div class="tui-input-tag-entry__empty" data-empty-state hidden>无匹配项</div></div>`,
    `</div></div>`
  ].join("");
};

export const inputState = ({ surface = "white", state = "default", placeholder = "项目名称", disabled = false, value = "", variant = "default", ...options } = {}) => {
  if (variant === "tag-entry" || variant === "underline-people") {
    return inputTagEntryState({ surface, state, placeholder: options.placeholder ?? placeholder, disabled, value, ...options });
  }
  if (variant === "underline" || variant === "underline-text") {
    return inputUnderlineState({ surface, state, placeholder: options.placeholder ?? placeholder, disabled, value, ...options });
  }
  const resolvedState = disabled ? "disabled" : state;
  // Surface describes the host context; the logical component stays the same.
  const logicalName = "Input/White Surface/Default";
  const valueAttr = value ? ` value="${escapeHtml(value)}"` : "";
  return `<label class="tui-component tui-input" ${attrs("input", logicalName, "default", resolvedState, ` data-surface="${surface}"`)}><input data-slot="value" data-typography-role="body-l" type="text" placeholder="${escapeHtml(placeholder)}" aria-label="${escapeHtml(placeholder)}"${valueAttr}${disabled ? " disabled" : ""}${state === "error" ? " aria-invalid=\"true\"" : ""} /></label>`;
};

export const componentId = "input";
const renderer = (options = {}) => inputState(options);
export const render = (options) => renderMarkup(componentId, options, renderer);
export default render;
