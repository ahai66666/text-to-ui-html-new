import { renderButton } from "../button/index.js";
import { escapeHtml } from "../shared/core-escapeHtml.js";

export const DEFAULT_ICON_BUTTON_GROUP_ITEMS = Object.freeze([
  Object.freeze({ id: "reply", label: "回复", iconName: "action/reply" }),
  Object.freeze({ id: "reply-all", label: "全部回复", iconName: "action/reply-all" }),
  Object.freeze({ id: "forward", label: "转发", iconName: "action/forward" }),
  Object.freeze({ id: "delete", label: "删除", iconName: "action/delete" })
]);

/**
 * 渲染正式共享 Block「图标按钮组」（icon-button-group）。
 * 内部严格复用标准 button 组件（纯图标 Ghost），支持 2 / 3 / 4 个及任意数量。
 */
export function renderIconButtonGroup({
  items,
  count,
  variant = "ghost",
  size = "standard",
  ariaLabel = "图标按钮组",
  disabled = false,
  className = ""
} = {}) {
  const source = Array.isArray(items) && items.length ? items : DEFAULT_ICON_BUTTON_GROUP_ITEMS;
  const rawCount = Number.isFinite(count) ? Math.round(count) : source.length;
  const clampedCount = Math.max(1, Math.min(source.length, rawCount));
  const resolvedItems = source.slice(0, clampedCount);
  const resolvedSize = size === "small" ? "small" : "standard";
  const resolvedVariant = variant || "ghost";
  const classes = ["tui-block-icon-button-group", className].filter(Boolean).join(" ");

  const buttonsMarkup = resolvedItems.map((item, index) => {
    const label = item?.label ?? item?.id ?? `操作 ${index + 1}`;
    const iconName = item?.iconName ?? item?.icon ?? "action/more";
    const itemDisabled = Boolean(disabled || item?.disabled);
    return renderButton({
      label,
      variant: resolvedVariant,
      size: resolvedSize,
      mode: "icon",
      iconName,
      disabled: itemDisabled,
      state: itemDisabled ? "disabled" : "default",
      extraAttrs: ` title="${escapeHtml(label)}" data-action="${escapeHtml(item?.id ?? `action-${index + 1}`)}"`
    });
  }).join("");

  return `<div class="${escapeHtml(classes)}" data-block="icon-button-group" data-count="${clampedCount}" data-variant="${escapeHtml(resolvedVariant)}" data-size="${resolvedSize}" role="group" aria-label="${escapeHtml(ariaLabel)}">${buttonsMarkup}</div>`;
}
