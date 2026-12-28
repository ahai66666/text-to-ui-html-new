import { escapeHtml } from "../shared/core-escapeHtml.js";
import { disclosureState } from "../shared/core-disclosureState.js";
import { sidebarNavMarkup } from "../sidebar/index.js";
import { avatarState } from "../avatar/index.js";
import { DEFAULT_CHECKBOX_CARD_ITEMS, renderCheckboxCard } from "./card.js";

export const DEFAULT_CHECKBOX_NAV_GROUPS = Object.freeze([
  Object.freeze({
    label: "我的日历",
    expanded: true,
    itemType: "checkbox",
    items: DEFAULT_CHECKBOX_CARD_ITEMS
  }),
  Object.freeze({
    label: "订阅日历",
    expanded: true,
    itemType: "checkbox",
    items: Object.freeze([
      Object.freeze({ id: "holiday-cn", label: "中国法定节假日", checked: true }),
      Object.freeze({ id: "release-cal", label: "版本发布日历", checked: false })
    ])
  })
]);

export const DEFAULT_COLLAPSIBLE_NAV_GROUPS = Object.freeze([
  Object.freeze({
    label: "alice@company.com",
    expanded: true,
    items: Object.freeze([
      Object.freeze({ label: "收件箱", icon: "navigation/inbox", count: 12, selected: true }),
      Object.freeze({ label: "待处理工单", icon: "object/file", count: 4 })
    ])
  }),
  Object.freeze({
    label: "team@company.com",
    expanded: true,
    items: Object.freeze([
      Object.freeze({ label: "归档记录", icon: "action/archive" }),
      Object.freeze({ label: "系统设置", icon: "action/settings" })
    ])
  }),
  Object.freeze({
    label: "design@company.com",
    expanded: false,
    items: Object.freeze([
      Object.freeze({ label: "组件规范", icon: "object/file", count: 7 }),
      Object.freeze({ label: "设计评审", icon: "navigation/recent" })
    ])
  }),
  Object.freeze({
    label: "ops@company.com",
    expanded: false,
    items: Object.freeze([
      Object.freeze({ label: "告警通知", icon: "navigation/mail-unread", count: 3 }),
      Object.freeze({ label: "巡检日志", icon: "navigation/list" })
    ])
  })
]);

const EXTRA_MOCK_EMAIL_PREFIXES = ["support", "product", "qa", "release", "finance", "hr"];

const cloneGroups = (groups) =>
  groups.map((group) => ({
    ...group,
    items: group.items.map((item) => ({ ...item }))
  }));

function buildGroupsForCount(sourceGroups, count) {
  const base = cloneGroups(sourceGroups);
  if (!Number.isFinite(count) || count < 1) return base;
  const target = Math.floor(count);
  if (target <= base.length) return base.slice(0, target);
  const result = [...base];
  for (let i = base.length; i < target; i += 1) {
    const prefix = EXTRA_MOCK_EMAIL_PREFIXES[(i - base.length) % EXTRA_MOCK_EMAIL_PREFIXES.length];
    const suffix = i - base.length >= EXTRA_MOCK_EMAIL_PREFIXES.length ? `${i - base.length + 1}` : "";
    result.push({
      label: `${prefix}${suffix}@company.com`,
      expanded: false,
      items: [
        { label: "收件箱", icon: "navigation/inbox", count: (i % 5) + 1 },
        { label: "归档记录", icon: "action/archive" }
      ]
    });
  }
  return result;
}

/**
 * 渲染正式复用的「可折叠导航分组」Block（collapsible-navigation-group）。
 * 支持 1 组、2 组、3 组、4 组及多组（N 组）；内部严格复用标准组件：collapsible + sidebar。
 */
export function renderCollapsibleNavigationGroup({
  groups,
  count,
  itemType = "sidebar",
  ariaLabel = "可折叠导航分组",
  collapsed = false,
  idPrefix = "sidebar-group-content",
  className = ""
} = {}) {
  const isCheckboxDefault = itemType === "checkbox" || itemType === "checkbox-card";
  const defaultGroups = isCheckboxDefault ? DEFAULT_CHECKBOX_NAV_GROUPS : DEFAULT_COLLAPSIBLE_NAV_GROUPS;
  const sourceGroups = Array.isArray(groups) && groups.length ? groups : defaultGroups;
  const resolvedGroups = buildGroupsForCount(sourceGroups, count).filter((group) => group && Array.isArray(group.items));
  if (!resolvedGroups.length) return "";

  const renderGroupContent = (group, heading, groupCollapsed) => {
    const resolvedType = group.itemType ?? itemType;
    if (resolvedType === "checkbox" || resolvedType === "checkbox-card") {
      return `<div class="tui-block-checkbox-card-list" role="group" aria-label="${escapeHtml(heading)}">${group.items.map((item, itemIndex) => renderCheckboxCard({ id: item.id ?? `${heading}-${itemIndex}`, ...item })).join("")}</div>`;
    }
    return sidebarNavMarkup({ items: group.items, ariaLabel: group.ariaLabel ?? heading, collapsed: groupCollapsed });
  };

  const classes = ["tui-sidebar-groups", "tui-block-collapsible-nav-group", className].filter(Boolean).join(" ");
  const groupsMarkup = resolvedGroups.map((group, index) => {
    const expanded = group.expanded !== false;
    const heading = group.label ?? group.title ?? `导航组 ${index + 1}`;
    const contentId = group.contentId ?? `${idPrefix}-${index + 1}`;
    return disclosureState("collapsible", {
      title: heading,
      expanded,
      disabled: Boolean(group.disabled),
      state: group.state ?? "default",
      contentId,
      content: renderGroupContent(group, heading, collapsed)
    });
  }).join("");

  const activeIndex = Math.max(0, resolvedGroups.findIndex((group) => group.expanded !== false));
  const activeGroup = resolvedGroups[activeIndex] ?? resolvedGroups[0];
  const activeHeading = activeGroup.label ?? activeGroup.title ?? `导航组 ${activeIndex + 1}`;
  const groupMenuOptions = resolvedGroups.map((group, index) => {
    const heading = group.label ?? group.title ?? `导航组 ${index + 1}`;
    const selected = index === activeIndex;
    return `<button type="button" role="menuitemradio" class="tui-advanced-menu__item" data-nav-group-option="${index}" data-group-label="${escapeHtml(heading)}" aria-checked="${selected}" aria-selected="${selected}"><span data-slot="label">${escapeHtml(heading)}</span></button>`;
  }).join("");
  const railGroupsItems = resolvedGroups.map((group, index) => {
    const heading = group.label ?? group.title ?? `导航组 ${index + 1}`;
    const itemsHtml = sidebarNavMarkup({
      items: group.items,
      ariaLabel: group.ariaLabel ?? heading,
      collapsed: true
    });
    return `<div class="tui-block-collapsible-nav-rail__items" data-nav-group-items="${index}"${index === activeIndex ? "" : " hidden"}>${itemsHtml}</div>`;
  }).join("");
  const railMarkup = `<div class="tui-block-collapsible-nav-rail" data-nav-group-rail data-active-group="${activeIndex}"><div class="tui-block-collapsible-nav-rail__switcher"><button type="button" class="tui-block-collapsible-nav-rail__avatar-btn" data-nav-group-avatar-trigger aria-haspopup="menu" aria-expanded="false" aria-label="切换导航分组：${escapeHtml(activeHeading)}" title="${escapeHtml(activeHeading)}">${avatarState({ name: activeHeading, size: 40, tone: "neutral" })}</button><div class="tui-advanced-menu__panel tui-block-collapsible-nav-rail__menu" data-nav-group-menu role="menu" hidden>${groupMenuOptions}</div></div>${railGroupsItems}</div>`;

  return `<nav class="${escapeHtml(classes)}" data-block="collapsible-navigation-group" data-group-count="${resolvedGroups.length}" data-item-type="${isCheckboxDefault ? "checkbox" : "sidebar"}" data-sidebar-layout="groups" data-collapsed="${collapsed ? "true" : "false"}" aria-label="${escapeHtml(ariaLabel)}">${groupsMarkup}</nav>${railMarkup}`;
}
