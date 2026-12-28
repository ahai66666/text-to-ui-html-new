import { icon } from "./core-icon.js";
import { escapeHtml } from "./core-escapeHtml.js";
import { slot } from "./core-slot.js";
import { attrs } from "./core-attrs.js";

export const disclosureState = (id, { title = "更多信息", detail = "点击展开查看详情", content, expanded = false, disabled = false, state = "default", filled = false, surfaceStyle, variant: rawVariant, contentId = `${id}-content` } = {}) => {
  const isAccordion = id === "accordion";
  const isFilled = isAccordion && (Boolean(filled) || surfaceStyle === "filled" || rawVariant === "filled");
  const triggerContent = isAccordion
    ? `${icon("navigation/chevron-right", "", { size: 20 })}<span data-slot="label" data-typography-role="body-m">${escapeHtml(title)}</span>`
    : `<span data-slot="label" data-typography-role="body-m">${escapeHtml(title)}</span>${icon("navigation/chevron-down", "", { size: 20 })}`;
  const isExpanded = Boolean(expanded) || state === "open";
  const isDisabled = Boolean(disabled) || state === "disabled";
  const resolvedState = isDisabled ? "disabled" : isExpanded ? "open" : ["hover", "pressed", "focus"].includes(state) ? state : "default";
  const contentMarkup = content === undefined ? escapeHtml(detail) : slot(content);
  const variant = isFilled ? "filled" : isExpanded ? "open" : "default";
  const surfaceAttr = isFilled ? ' data-surface-style="filled"' : "";
  return `<div class="tui-disclosure" data-disclosure-component="${id}"${surfaceAttr}><button class="tui-component tui-disclosure__trigger" ${attrs(id, `${isAccordion ? "Accordion" : "Collapsible"}/Default`, variant, resolvedState, surfaceAttr)} type="button"${isDisabled ? " disabled" : ""} aria-expanded="${isExpanded}" aria-controls="${escapeHtml(contentId)}" data-typography-role="body-m">${triggerContent}</button><div class="tui-disclosure__content" id="${escapeHtml(contentId)}" data-slot="content"${isExpanded ? "" : " hidden"} data-typography-role="body-l">${contentMarkup}</div></div>`;
};
