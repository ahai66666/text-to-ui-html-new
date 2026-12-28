import {
  htmlComponents as baseHtmlComponents,
  renderHtmlComponent,
  resolveHtmlRendererKey
} from "./registry.js";
import {
  renderButtonGallery,
  renderInputGallery,
  renderSearchGallery,
  renderSidebarGallery,
  renderPrimaryNavigationItemGallery,
  renderListCardGallery,
  renderRuntimeHtmlComponent
} from "./gallery.js";

export { toggleDisclosure } from "./shared/disclosure-behavior.js";
export { selectSidebarItem } from "./shared/sidebar-behavior.js";
export { bindColorReferences } from "./color-references/index.js";
export { createTitlebarSegments } from "../../component-contracts/src/titlebar-segments.js";
export { renderTitlebarSegment } from "./titlebar/index.js";
export { bindTitlebarOverflow } from "./titlebar-overflow.js";
export { bindInputTagEntry } from "./input/behavior.js";
export { bindComponentInteractions } from "./shared/component-interactions.js";
export { renderPrimaryNavigationSidebar, createPrimaryNavigationBlockSlots } from "./blocks/primary-navigation-sidebar.js";
export { renderCollapsibleNavigationGroup, DEFAULT_COLLAPSIBLE_NAV_GROUPS } from "./blocks/collapsible-navigation-group.js";
export { renderCard, renderMailCard, renderCheckboxCard, renderScheduleCard, DEFAULT_MAIL_CARD_ITEMS, DEFAULT_CHECKBOX_CARD_ITEMS, DEFAULT_SCHEDULE_CARD_ITEMS } from "./blocks/card.js";
export { renderGroupedMailList, DEFAULT_GROUPED_MAIL_LIST } from "./blocks/grouped-mail-list.js";
export { renderTitlebarActionOverflow } from "./blocks/titlebar-action-overflow.js";
export { renderIconButtonGroup, DEFAULT_ICON_BUTTON_GROUP_ITEMS } from "./blocks/icon-button-group.js";
export { renderPrimaryNavigationBar } from "./primary-navigation-item/index.js";
export { collectHtmlComponentEvidence, collectHtmlVisualSnapshot } from "./runtime.js";
export {
  renderHtmlComponent,
  resolveHtmlRendererKey,
  renderButtonGallery,
  renderInputGallery,
  renderSearchGallery,
  renderSidebarGallery,
  renderPrimaryNavigationItemGallery,
  renderListCardGallery,
  renderRuntimeHtmlComponent
};

export const htmlComponents = {
  ...baseHtmlComponents,
  "buttonGallery": () => renderButtonGallery(),
  "inputGallery": () => renderInputGallery(),
  "searchGallery": () => renderSearchGallery(),
  "sidebarGallery": () => renderSidebarGallery(),
  "primaryNavigationItemGallery": () => renderPrimaryNavigationItemGallery(),
  "listCardGallery": () => renderListCardGallery()
};
