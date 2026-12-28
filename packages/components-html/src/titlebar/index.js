import { renderMarkup } from '../shared/render-markup.js';
import { resolveTitlebarSegment } from "../../../component-contracts/src/titlebar-segments.js";
import { escapeHtml } from "../shared/core-escapeHtml.js";
import { renderButton } from "../button/index.js";
import { attrs } from "../shared/core-attrs.js";
import { icon } from "../shared/core-icon.js";
import { searchState } from "../search/index.js";
import { selectState } from "../select/index.js";
import {
  titlebarActionType,
  isTitlebarOverflowTrigger,
  normalizeTitlebarActions,
  renderTitlebarActionOverflow
} from "../blocks/titlebar-action-overflow.js";

export { titlebarActionType, isTitlebarOverflowTrigger, normalizeTitlebarActions };

export const defaultTitlebarLogoSrc = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24'%3E%3Crect width='24' height='24' rx='4' fill='%230A59F7'/%3E%3Ctext x='12' y='17' text-anchor='middle' font-family='Arial,sans-serif' font-size='14' font-weight='700' fill='white'%3ET%3C/text%3E%3C/svg%3E";

export const titlebarState = (options = {}) => {
  let { label = "项目空间", paneTitle, size = "large", state = "default", disabled = false, layout, paneRole, mainContentLeading, leadingSelect = null, trailingMeta = "", mainDetailActions = [], secondaryPaneContent, actionOverflow = {}, showLogo, logoSrc = defaultTitlebarLogoSrc, logoAlt = "", showWindowControls } = resolveTitlebarSegment(options);
  // Pattern region names are public API; preserve the legacy styling role.
  if (paneRole === "main-detail" || paneRole === "main-content") paneRole = "final-pane";
  const controlIconSize = size === "small" ? 16 : 24;
  const paneActions = ["two-column", "three-column"].includes(layout) && paneRole === "final-pane" && ["medium", "large", "xlarge"].includes(size) && mainDetailActions.length
    ? renderTitlebarActionOverflow({ actions: mainDetailActions, actionOverflow, disabled })
    : "";
  const contentLeadingType = mainContentLeading?.buttonType ?? "icon";
  const contentLeadingSlot = paneRole === "final-pane" && layout === "two-column" && mainContentLeading ? `<div class="tui-titlebar__pane-leading" data-slot="main-content-leading" data-action-scope="main-content-pane-global"><button class="tui-component tui-button${contentLeadingType === "icon" ? " tui-button--icon" : ""} tui-titlebar__pane-leading-action" type="button" ${attrs("button", contentLeadingType === "icon" ? "Icon Button/Ghost/Default" : "Icon Text Button/Ghost/Default", "ghost", disabled || mainContentLeading.disabled ? "disabled" : "default", ` data-mode="${contentLeadingType === "icon" ? "icon" : "icon-text"}" data-size="standard" data-slot="main-content-leading-action" data-action="${escapeHtml(mainContentLeading.id)}" data-button-type="${escapeHtml(contentLeadingType)}" aria-label="${escapeHtml(mainContentLeading.label)}"`)}${disabled || mainContentLeading.disabled ? " disabled" : ""}><span data-slot="icon">${icon(mainContentLeading.icon, "", { size: 24 })}</span>${contentLeadingType === "icon-text-ghost" ? `<span data-slot="label" data-typography-role="body-l">${escapeHtml(mainContentLeading.label)}</span>` : ""}</button></div>` : "";
  const paneTitleTypographyRole = size === "small" ? "subtitle-m" : "title-s";
  const paneTitleSlot = paneRole === "final-pane" && (layout === "two-column" || layout === "standalone") ? `<strong class="tui-titlebar__pane-title" data-slot="main-content-title" data-action-scope="main-content-pane-global" data-typography-role="${paneTitleTypographyRole}">${escapeHtml(paneTitle ?? "项目内容")}</strong>` : "";
  const secondaryContentSlot = paneRole === "secondary-pane"
    ? secondaryPaneContent
      ? `<div class="tui-titlebar__secondary-content" data-slot="secondary-pane-content" data-component-slot="registered-component">${searchState(secondaryPaneContent.props ?? {})}</div>`
      : paneTitle
        ? `<strong class="tui-titlebar__pane-title" data-slot="secondary-pane-title" data-typography-role="title-s">${escapeHtml(paneTitle)}</strong>`
        : ""
    : "";
  const logoSlot = showLogo ? `<span class="tui-titlebar__logo-slot" data-slot="logo"><img class="tui-titlebar__logo" src="${escapeHtml(logoSrc ?? defaultTitlebarLogoSrc)}" alt="${escapeHtml(logoAlt)}" aria-hidden="${logoAlt ? "false" : "true"}" /></span>` : "";
  const hasLeadingSelect = size === "small" && layout === "standalone" && paneRole === "global" && Boolean(leadingSelect);
  const leadingSelectMarkup = hasLeadingSelect
    ? `<span class="tui-titlebar__leading-select" data-slot="leading-select">${selectState({ size: "small", surface: "gray", label: "", showLabel: false, ...(typeof leadingSelect === "object" ? leadingSelect : {}) })}</span><span class="tui-titlebar__leading-divider" aria-hidden="true"></span>`
    : "";
  const trailingMetaMarkup = size === "small" && layout === "standalone" && paneRole === "global" && trailingMeta
    ? `<span class="tui-titlebar__trailing-meta" data-slot="trailing-meta" data-typography-role="body-m">${escapeHtml(trailingMeta)}</span>`
    : "";
  const brand = paneRole === "global" || paneRole === "primary-navigation"
    ? (hasLeadingSelect || trailingMetaMarkup
      ? `<span class="tui-titlebar__brand tui-titlebar__brand--with-select" data-slot="leading">${hasLeadingSelect ? leadingSelectMarkup : logoSlot}<span data-slot="label" data-typography-role="subtitle-m">${escapeHtml(label)}</span>${trailingMetaMarkup}</span>`
      : `<span class="tui-titlebar__brand" data-slot="leading">${logoSlot}<span data-slot="label" data-typography-role="subtitle-m">${escapeHtml(label)}</span></span>`)
    : "";
  const windowActions = showWindowControls ? `<div class="tui-titlebar__actions" data-slot="actions" data-component="titlebar-controls" data-logical-component="Titlebar Controls/Normal" data-size="medium">${[
    ["minimize", "最小化"],
    ["maximize", "最大化"],
    ["close", "关闭"]
  ].map(([action, text]) => renderButton({ label: text, variant: "ghost", size: "standard", mode: "icon", logicalName: "Icon Button/Ghost/Default", icon: `window/${action}`, iconSize: controlIconSize, disabled, className: "tui-titlebar__action", extraAttrs: ` data-slot="titlebar-action" data-action="${action}" data-button-type="icon"` })).join("")}</div>` : "";
  return `<header class="tui-component tui-titlebar" ${attrs("titlebar", "Titlebar/Default", size, disabled ? "disabled" : state)} data-size="${escapeHtml(size)}" data-layout="${escapeHtml(layout)}" data-pane-role="${escapeHtml(paneRole)}">${brand}${paneRole !== "global" && paneRole !== "primary-navigation" ? logoSlot : ""}${secondaryContentSlot}${contentLeadingSlot}${paneTitleSlot}${paneActions}${windowActions}</header>`;
};

export const componentId = "titlebar";
const renderer = (options = {}) => titlebarState(options);
export const render = (options) => renderMarkup(componentId, options, renderer);
export const renderTitlebarSegment = (preset, options = {}) => render({ ...options, preset });
export default render;
