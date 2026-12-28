import { renderMarkup } from '../shared/render-markup.js';
import { attrs } from "../shared/core-attrs.js";
import { escapeHtml } from "../shared/core-escapeHtml.js";
import { menu, renderContactMenuContent } from "../shared/advanced-menu.js";
import { menuComponent } from "../shared/advanced-menuComponent.js";

export const renderDropdownMenuPanel = ({
  items = ["新建", "导入", "导出"],
  selectedValue = "",
  className = "",
  variant = "default",
  title,
  showTitle = true,
  contacts,
  footerItems
} = {}) => {
  const isContact = variant === "contact" || variant === "contacts";
  const classes = [
    "tui-component",
    "tui-advanced-menu__panel",
    "is-static-panel",
    isContact ? "tui-advanced-menu__panel--contact" : "",
    className
  ].filter(Boolean).join(" ");
  const content = isContact
    ? renderContactMenuContent({
        title,
        showTitle,
        contacts,
        footerItems,
        itemRole: "menuitem",
        selectable: false,
        selectedValue
      })
    : menu(items, { selectedValue });
  return `<div class="${escapeHtml(classes)}" ${attrs("dropdown-menu", "Dropdown Menu/Default", "default", "open")} role="menu">${content}</div>`;
};

export const dropdownMenu = ({ label = "操作菜单", value = "新建、导入、导出", items = ["新建", "导入", "导出"], panelOnly = false, variant = "default", ...options } = {}) =>
  panelOnly
    ? renderDropdownMenuPanel({
        items,
        selectedValue: options.selectedValue ?? "",
        className: options.className ?? "",
        variant,
        title: options.title,
        showTitle: options.showTitle ?? true,
        contacts: options.contacts,
        footerItems: options.footerItems
      })
    : menuComponent("dropdown-menu", "Dropdown Menu/Default", label, value, items, options);

export const componentId = "dropdown-menu";
const renderer = dropdownMenu;
export const render = (options) => renderMarkup(componentId, options, renderer);
export default render;
