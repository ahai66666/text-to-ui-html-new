import { render as renderAccordionComponent } from "../accordion/index.js";
import { escapeHtml } from "../shared/core-escapeHtml.js";
import { DEFAULT_MAIL_CARD_ITEMS, renderCard } from "./card.js";

export const DEFAULT_GROUPED_MAIL_LIST = Object.freeze([
  Object.freeze({
    id: "today",
    title: "今天（2）",
    expanded: true,
    items: Object.freeze([
      DEFAULT_MAIL_CARD_ITEMS[0],
      DEFAULT_MAIL_CARD_ITEMS[1]
    ])
  }),
  Object.freeze({
    id: "earlier",
    title: "更早（1）",
    expanded: false,
    items: Object.freeze([
      DEFAULT_MAIL_CARD_ITEMS[2]
    ])
  })
]);

/**
 * 渲染正式复用的「分组列表」Block（grouped-mail-list）。
 * 内部严格组合标准组件 Accordion（分组展开/收起）+ 卡片 Block 的邮件卡片变体（renderCard type="mail"）。
 */
export function renderGroupedMailList({
  groups = DEFAULT_GROUPED_MAIL_LIST,
  selectedId = "design-review",
  filled = false,
  multiSelect = false,
  checkedIds = [],
  className = ""
} = {}) {
  const checkedSet = checkedIds instanceof Set ? checkedIds : new Set(checkedIds);
  const resolvedGroups = Array.isArray(groups) && groups.length ? groups : DEFAULT_GROUPED_MAIL_LIST;
  const classes = ["tui-block-grouped-mail-list", className].filter(Boolean).join(" ");

  const markup = resolvedGroups.map((group, index) => {
    const contentId = group.contentId ?? `grouped-mail-${group.id ?? index + 1}`;
    const items = Array.isArray(group.items) ? group.items : [];
    const cardsMarkup = `<div class="tui-block-grouped-mail-list__items">${items.map((item) => renderCard({
      type: "mail",
      ...item,
      multiSelect,
      selected: !multiSelect && item.id === selectedId,
      checked: multiSelect && checkedSet.has(item.id)
    })).join("")}</div>`;
    return renderAccordionComponent({
      title: group.title ?? `分组 ${index + 1}`,
      expanded: group.expanded !== false,
      filled: (group.filled ?? filled) === true,
      contentId,
      content: cardsMarkup
    });
  }).join("");

  return `<div class="${escapeHtml(classes)}" data-block="grouped-mail-list">${markup}</div>`;
}
