import { renderButton, buttonContent } from "../button/index.js";
import { attrs } from "../shared/core-attrs.js";
import { escapeHtml } from "../shared/core-escapeHtml.js";
import { icon } from "../shared/core-icon.js";

export const titlebarActionType = (action) => {
  const type = action.buttonType ?? (action.showLabel ? "icon-text-ghost" : "icon");
  if (!["icon", "icon-text-ghost"].includes(type)) {
    throw new Error(`Titlebar main-detail-actions only accepts icon or icon-text-ghost; received ${type}`);
  }
  return type;
};

export const isTitlebarOverflowTrigger = (action) => Boolean(action?.overflowTrigger) || action?.id === "more" || action?.icon === "action/more";

export const normalizeTitlebarActions = (actions = [], actionOverflow = {}) => {
  const input = Array.isArray(actions) ? actions.filter(Boolean) : [];
  const business = input.filter((action) => !isTitlebarOverflowTrigger(action));
  const firstType = business.length ? titlebarActionType(business[0]) : "icon";
  const normalizedBusiness = business.map((action) => ({
    ...action,
    buttonType: firstType,
    showLabel: firstType === "icon-text-ghost"
  }));
  const suppliedTrigger = input.find(isTitlebarOverflowTrigger);
  const trigger = {
    id: "more",
    label: suppliedTrigger?.label ?? "更多操作",
    icon: suppliedTrigger?.icon ?? "action/more",
    buttonType: "icon",
    overflowTrigger: true,
    ...(suppliedTrigger ?? {})
  };
  trigger.id = "more";
  trigger.buttonType = "icon";
  trigger.overflowTrigger = true;
  return {
    business: normalizedBusiness,
    trigger,
    mode: firstType === "icon-text-ghost" ? "icon-text" : "icon",
    strategy: actionOverflow?.strategy ?? "collapse-to-more",
    fit: actionOverflow?.fit ?? "available-width",
    normalized: business.some((action) => titlebarActionType(action) !== firstType)
  };
};

/**
 * 渲染正式共享 Block「图标组」（titlebar-action-overflow）。
 * 内部复用标准 button 组件（icon 或 icon-text-ghost）及统一 Dropdown Menu 内核的溢出「更多」菜单。
 */
export function renderTitlebarActionOverflow({ actions = [], actionOverflow = {}, disabled = false } = {}) {
  const actionModel = normalizeTitlebarActions(actions, actionOverflow);
  const businessButtons = actionModel.business.map((action) => {
    const buttonType = titlebarActionType(action);
    const iconOnly = buttonType === "icon";
    return renderButton({
      label: action.label,
      variant: "ghost",
      mode: iconOnly ? "icon" : "icon-text",
      logicalName: iconOnly ? "Icon Button/Ghost/Default" : "Icon Text Button/Ghost/Default",
      iconName: action.icon ?? "action/more",
      disabled: disabled || action.disabled,
      state: disabled || action.disabled ? "disabled" : "default",
      className: `tui-titlebar__pane-action${iconOnly ? "" : " tui-titlebar__pane-action--text"}`,
      extraAttrs: ` data-slot="main-detail-action" data-action="${escapeHtml(action.id)}" data-button-type="${buttonType}" data-overflow-item="true"`
    });
  }).join("");
  const triggerButton = `<button class="tui-component tui-button tui-button--icon tui-titlebar__pane-action tui-titlebar__overflow-trigger" type="button" ${attrs("button", "Icon Button/Ghost/Default", "ghost", disabled ? "disabled" : "default", ` data-mode="icon" data-size="standard" data-slot="main-detail-action" data-action="more" data-button-type="icon" data-overflow-trigger="true" data-overflow-item="false" aria-label="${escapeHtml(actionModel.trigger.label)}" aria-haspopup="menu" aria-expanded="false"`)}${disabled ? " disabled" : ""}>${buttonContent({ label: actionModel.trigger.label, iconName: actionModel.trigger.icon, mode: "icon", size: "standard" })}</button>`;
  const overflowMenu = `<div class="tui-titlebar__overflow-menu tui-advanced-menu__panel" role="menu" hidden>${actionModel.business.map((action) => `<button class="tui-titlebar__overflow-item tui-advanced-menu__item" type="button" role="menuitem" data-overflow-menu-item="true" data-action="${escapeHtml(action.id)}"${disabled || action.disabled ? " disabled" : ""}>${icon(action.icon ?? "action/more", "", { size: 20 })}<span data-slot="label">${escapeHtml(action.label ?? action.id)}</span></button>`).join("")}</div>`;
  return `<div class="tui-titlebar__pane-actions" data-block="titlebar-action-overflow" data-slot="main-detail-actions" data-action-scope="main-detail-pane-global" data-action-overflow="${escapeHtml(actionModel.strategy)}" data-action-overflow-fit="${escapeHtml(actionModel.fit)}" data-action-mode="${actionModel.mode}"${actionModel.normalized ? ` data-mode-normalized="true"` : ""} aria-label="Main Detail 栏级操作">${businessButtons}${triggerButton}${overflowMenu}</div>`;
}
