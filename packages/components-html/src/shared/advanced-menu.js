import { icon } from "./advanced-icon.js";
import { escapeHtml } from "./core-escapeHtml.js";
import { avatarState } from "../avatar/index.js";

export const DEFAULT_CONTACT_MENU_ITEMS = [
  { name: "林娜", initials: "L", employeeId: "00124812", department: "终端设计部", email: "linna@company.com", external: false },
  { name: "王昊", initials: "W", employeeId: "00239105", department: "基础平台部", email: "wanghao@company.com", external: false },
  { name: "陈佳", initials: "C", employeeId: "00315208", department: "云服务研发部", email: "chenjia@company.com", external: false },
  { name: "周明", initials: "Z", employeeId: "EXT-0819", department: "外部合作方", email: "zhouming@partner.example", external: true }
];

export const DEFAULT_CONTACT_FOOTER_ITEMS = [
  { label: "从通讯录选择", icon: "navigation/contacts" }
];

const normalizeContactItem = (item) => {
  if (typeof item === "string") {
    const label = item.trim();
    const matched = DEFAULT_CONTACT_MENU_ITEMS.find((entry) => entry.name === label);
    if (matched) return matched;
    return {
      name: label,
      initials: (Array.from(label)[0] || "联").toUpperCase(),
      employeeId: "",
      department: "",
      email: "",
      external: false
    };
  }
  const name = String(item?.name ?? item?.label ?? "").trim();
  const email = String(item?.email ?? "").trim();
  const initials = item?.initials ? String(item.initials).toUpperCase() : undefined;
  return {
    name,
    initials,
    employeeId: String(item?.employeeId ?? "").trim(),
    department: String(item?.department ?? "").trim(),
    email,
    external: Boolean(item?.external || item?.type === "external" || item?.tone === "green" || item?.tone === "success")
  };
};

export const renderContactMenuContent = ({
  title = "最近联系人",
  showTitle = true,
  contacts = DEFAULT_CONTACT_MENU_ITEMS,
  footerItems = DEFAULT_CONTACT_FOOTER_ITEMS,
  itemRole = "option",
  selectable = true,
  selectedValue = "",
  optionIdPrefix = "",
  removable = false
} = {}) => {
  const normalizedContacts = (Array.isArray(contacts) ? contacts : [])
    .map(normalizeContactItem)
    .filter((entry) => entry.name);
  const titleMarkup = showTitle && title
    ? `<div class="tui-advanced-menu__section-title" data-contact-section-title data-typography-role="body-s">${escapeHtml(title)}</div>`
    : "";
  const contactItemsMarkup = normalizedContacts.map((entry, index) => {
    const isSelected = String(entry.name) === String(selectedValue);
    const primaryText = entry.employeeId ? `${entry.name} ${entry.employeeId}` : entry.name;
    const searchText = [entry.name, entry.employeeId, entry.department, entry.email].filter(Boolean).join(" ");
    const idAttr = optionIdPrefix ? ` id="${escapeHtml(optionIdPrefix)}-${index + 1}"` : "";
    const selectAttrs = selectable ? ` data-value="${escapeHtml(entry.name)}"` : "";
    const departmentMarkup = entry.department
      ? `<span class="tui-advanced-menu__contact-secondary tui-advanced-menu__contact-department" data-typography-role="body-s">${escapeHtml(entry.department)}</span>`
      : "";
    const emailMarkup = entry.email
      ? `<span class="tui-advanced-menu__contact-secondary tui-advanced-menu__contact-email" data-typography-role="body-s">${escapeHtml(entry.email)}</span>`
      : "";
    const avatarTone = entry.external ? "green" : "brand";
    const buttonMarkup = `<button${idAttr} type="button" role="${escapeHtml(itemRole)}" class="tui-advanced-menu__item tui-advanced-menu__item--contact" aria-selected="${isSelected}" data-option-value="${escapeHtml(entry.name)}" data-search-text="${escapeHtml(searchText)}"${selectAttrs}>${avatarState({ initials: entry.initials, name: entry.name, email: entry.email, size: 40, tone: avatarTone })}<span class="tui-advanced-menu__contact-copy"><span class="tui-advanced-menu__contact-primary" data-typography-role="subtitle-m">${escapeHtml(primaryText)}</span>${departmentMarkup}${emailMarkup}</span></button>`;
    if (!removable) return buttonMarkup;
    return `<div class="tui-advanced-menu__contact-row" data-contact-row data-option-value="${escapeHtml(entry.name)}">${buttonMarkup}<button type="button" class="tui-advanced-menu__contact-remove" data-remove-recent-contact data-contact-value="${escapeHtml(entry.name)}" aria-label="删除最近联系人 ${escapeHtml(entry.name)}">${icon("action/close", 16)}</button></div>`;
  }).join("");
  const resolvedFooterItems = Array.isArray(footerItems) ? footerItems : [];
  const footerMarkup = resolvedFooterItems.length
    ? `<div class="tui-advanced-menu__contact-footer" data-contact-footer><div class="tui-advanced-menu__divider" data-contact-divider role="separator"></div>${menu(resolvedFooterItems, { itemRole: "menuitem", selectable: false })}</div>`
    : "";
  return `${titleMarkup}<div class="tui-advanced-menu__contact-list" data-contact-list>${contactItemsMarkup}</div>${footerMarkup}`;
};

export const menu = (items, { scopeOptions = false, selectedValue = "", itemRole = "menuitem", typographyRole = "body-l", selectable = false } = {}) => items.map((item) => {
  const entry = typeof item === "string" ? { label: item } : item;
  const isSelected = String(entry.label) === String(selectedValue);
  const leading = entry.icon
    ? `<span class="tui-advanced-menu__item-leading" data-slot="leading">${icon(entry.icon, 20)}</span>`
    : "";
  const trailing = entry.hasSubmenu
    ? `<span class="tui-advanced-menu__item-trailing" data-slot="trailing">${icon("navigation/chevron-right", 16)}</span>`
    : "";
  const submenu = entry.hasSubmenu && Array.isArray(entry.submenu)
    ? `<div class="tui-advanced-menu__submenu" role="menu" aria-label="${escapeHtml(entry.label)}" hidden>${menu(entry.submenu, { scopeOptions, selectedValue, itemRole, typographyRole, selectable })}</div>`
    : "";
  const scopeOption = scopeOptions ? ` data-scope-option="${escapeHtml(entry.label)}" aria-selected="${isSelected}"` : "";
  const selectAttrs = selectable ? ` data-value="${escapeHtml(entry.label)}" aria-selected="${isSelected}"` : "";
  return `<div class="tui-advanced-menu__item-wrap${entry.hasSubmenu ? " has-submenu" : ""}"><button type="button" role="${escapeHtml(itemRole)}" class="tui-advanced-menu__item${entry.hasSubmenu ? " has-submenu" : ""}" data-typography-role="${escapeHtml(typographyRole)}"${entry.hasSubmenu ? " aria-haspopup=\"menu\" aria-expanded=\"false\"" : ""}${scopeOption}${selectAttrs}>${leading}<span data-slot="label">${escapeHtml(entry.label)}</span>${trailing}</button>${submenu}</div>`;
}).join("");
