import { icon } from "../shared/core-icon.js";
import { escapeHtml } from "../shared/core-escapeHtml.js";
import { render as renderCheckboxComponent } from "../checkbox/index.js";
import { render as renderButtonComponent } from "../button/index.js";

const LOCK_ICON_SVG = '<svg class="tui-icon tui-icon--regular" data-icon-size="16" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2" ry="2" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/><path d="M7 11V7a5 5 0 0 1 10 0v4" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="16.5" r="1" fill="none" stroke="currentColor"/></svg>';

export const DEFAULT_MAIL_CARD_ITEMS = Object.freeze([
  Object.freeze({
    id: "meeting-notice",
    sender: "zhuyucheng",
    subject: "【会议通知】陕西代表处2026年工作计划评审会",
    preview: "会议空间 WeMeeting",
    time: "09:42",
    unread: true,
    selected: false,
    encrypted: true,
    important: true,
    hasAttachment: false
  }),
  Object.freeze({
    id: "design-review",
    sender: "linna@company.com",
    subject: "HarmonyOS PC 组件规范评审纪要",
    preview: "请查收最新按钮尺寸与左侧导航 Block 复用说明附件。",
    time: "昨天",
    unread: false,
    selected: true,
    encrypted: false,
    important: false,
    hasAttachment: true,
    forwarded: true
  }),
  Object.freeze({
    id: "release-ready",
    sender: "release-bot@company.com",
    subject: "【版本通知】v0.1.1 离线原型包已就绪",
    preview: "包含 49 个动态组件及全部交互运行时，可直接双击打开。",
    time: "周一",
    unread: false,
    selected: false,
    encrypted: false,
    important: false,
    starred: true,
    hasAttachment: false
  })
]);

/**
 * 渲染「卡片」Block 中的邮件卡片变体（card / variant="mail"）。
 * 保持标准组件 ID（checkbox、icon）不变，默认三行结构，基准高度 92px。
 */
export function renderMailCard(options = {}) {
  const {
    id = "mail-card-item",
    sender = "zhuyucheng",
    subject = "【会议通知】陕西代表处2026年工作计划评审会",
    preview = "会议空间 WeMeeting",
    time = "09:42",
    unread = false,
    selected = false,
    multiSelect = false,
    checked = false,
    encrypted = false,
    hasAttachment = false,
    forwarded = false,
    important = false,
    starred = false,
    disabled = false,
    className = ""
  } = options;

  const statusIcons = [];
  if (encrypted) statusIcons.push(`<span class="tui-block-mail-card__status-icon" title="加密邮件" aria-label="加密邮件">${LOCK_ICON_SVG}</span>`);
  if (hasAttachment) statusIcons.push(`<span class="tui-block-mail-card__status-icon" title="包含附件" aria-label="包含附件">${icon("object/attachment", "", { size: 16 })}</span>`);
  if (forwarded) statusIcons.push(`<span class="tui-block-mail-card__status-icon" title="已转发" aria-label="已转发">${icon("action/forward", "", { size: 16 })}</span>`);
  if (starred) statusIcons.push(`<span class="tui-block-mail-card__status-icon" title="星标邮件" aria-label="星标邮件">${icon("navigation/starred", "", { size: 16 })}</span>`);
  if (important) statusIcons.push(`<span class="tui-block-mail-card__status-icon is-important" title="重要邮件" aria-label="重要邮件">${icon("action/mark-important", "", { size: 16 })}</span>`);

  const selectionMarkup = multiSelect
    ? `<div class="tui-block-mail-card__selection">${renderCheckboxComponent({ label: "", checked: Boolean(checked), disabled: Boolean(disabled) })}</div>`
    : "";

  const subjectLeadingCjkBracket = /^[【\[（]/.test(String(subject));
  const classes = [
    "tui-block-card",
    "tui-block-mail-card",
    unread ? "is-unread" : "",
    selected ? "is-selected" : "",
    checked ? "is-checked" : "",
    multiSelect ? "is-multi-select" : "",
    disabled ? "is-disabled" : "",
    className
  ].filter(Boolean).join(" ");

  const subjectClass = `tui-block-mail-card__subject${subjectLeadingCjkBracket ? " has-leading-bracket" : ""}`;
  const previewMarkup = preview
    ? `<p class="tui-block-mail-card__preview" data-typography-role="body-m">${escapeHtml(preview)}</p>`
    : "";

  return `<article class="${escapeHtml(classes)}" data-block="card" data-card-type="mail" data-message-id="${escapeHtml(id)}" data-selection-mode="${multiSelect ? "multi" : "single"}"${unread ? ' data-unread="true"' : ""}${selected ? ' data-state="selected" aria-selected="true"' : ' aria-selected="false"'}${disabled ? ' aria-disabled="true"' : ' tabindex="0"'}>${selectionMarkup}<div class="tui-block-mail-card__top"><span class="tui-block-mail-card__sender" data-typography-role="${unread ? "subtitle-m" : "body-l"}">${escapeHtml(sender)}</span>${statusIcons.length ? `<span class="tui-block-mail-card__status-icons">${statusIcons.join("")}</span>` : ""}</div><div class="tui-block-mail-card__subject-row"><strong class="${subjectClass}" data-typography-role="${unread ? "subtitle-m" : "body-l"}">${escapeHtml(subject)}</strong><time class="tui-block-mail-card__time" data-typography-role="body-s">${escapeHtml(time)}</time></div>${previewMarkup}</article>`;
}

export const DEFAULT_CHECKBOX_CARD_ITEMS = Object.freeze([
  Object.freeze({ id: "my-calendar", label: "我的日历", checked: true }),
  Object.freeze({ id: "team-schedule", label: "团队日程", checked: true }),
  Object.freeze({ id: "project-milestone", label: "项目里程碑", checked: false })
]);

/**
 * 渲染「卡片」Block 中的复选卡片变体（card / type="checkbox"）。
 * 内容：Checkbox + body-l 文本 + hover 右侧小尺寸删除图标按钮。
 * 高度 40px，上下左右内间距 8px，gap 8px，默认无底色，hover 背景 --color-neutral-dark-05。
 */
export function renderCheckboxCard(options = {}) {
  const {
    id = "checkbox-card-item",
    label = "我的日历",
    checked = false,
    disabled = false,
    checkedColor,
    className = ""
  } = options;

  const checkboxMarkup = renderCheckboxComponent({
    label: "",
    checked: Boolean(checked),
    disabled: Boolean(disabled),
    ...(checkedColor ? { checkedColor } : {})
  });
  const deleteButtonMarkup = renderButtonComponent({
    mode: "icon",
    variant: "ghost",
    size: "small",
    iconName: "action/delete",
    label: `删除 ${label}`,
    disabled: Boolean(disabled),
    extraAttrs: ` data-checkbox-card-delete="${escapeHtml(id)}"`
  });

  const classes = [
    "tui-block-card",
    "tui-block-checkbox-card",
    checked ? "is-checked" : "",
    disabled ? "is-disabled" : "",
    className
  ].filter(Boolean).join(" ");

  return `<div class="${escapeHtml(classes)}" data-block="card" data-card-type="checkbox" data-checkbox-card-id="${escapeHtml(id)}"${disabled ? ' aria-disabled="true"' : ""}><span class="tui-block-checkbox-card__control">${checkboxMarkup}</span><span class="tui-block-checkbox-card__label" data-typography-role="body-l">${escapeHtml(label)}</span><span class="tui-block-checkbox-card__actions">${deleteButtonMarkup}</span></div>`;
}

export const DEFAULT_SCHEDULE_CARD_ITEMS = Object.freeze([
  Object.freeze({
    id: "schedule-organized",
    title: "陕西代表处2026年Q1工作计划评审会与重点项目排期对齐",
    location: "西安高新园区 A5-02 会议室",
    organizer: "赵博海",
    status: "organized",
    colorIndex: 0
  }),
  Object.freeze({
    id: "schedule-shared",
    title: "重点客户回访与交付批次确认会",
    location: "WeMeeting · 883-241-902",
    organizer: "吴盼盼",
    status: "shared",
    colorIndex: 1
  }),
  Object.freeze({
    id: "schedule-cancelled",
    title: "原定周四供应商对账沟通会",
    location: "西安经开园区 B2-104",
    organizer: "朱宇成",
    status: "cancelled",
    colorIndex: 2
  }),
  Object.freeze({
    id: "schedule-expired",
    title: "上周五版本发布复盘会议",
    location: "宝鸡数据中心远程会议",
    organizer: "陈佳",
    status: "expired",
    colorIndex: 3
  })
]);

/**
 * 渲染「卡片」Block 中的日程卡片变体（card / type="schedule"）。
 * 内容：日程标题（最多 3 行，随高度逐级折叠至 2 行 → 1 行）、会议地址、发起会议人。
 * Gap 4px，内边距上下 4px、左右 8px；外边距左/上/下 2px、右 12px；无左侧竖线。
 * 状态：organized（我发起）| shared（别人分享）| cancelled（已取消）| expired（已过期），支持 8 色循环（colorIndex 0–7，默认 0 浅蓝）。
 */
export function renderScheduleCard(options = {}) {
  const {
    id = "schedule-card-item",
    title = "日程标题",
    location = "",
    organizer = "",
    status = "organized",
    colorIndex = 0,
    timeLabel = "",
    startTime = "",
    view = "default",
    compact = false,
    className = "",
    extraAttrs = ""
  } = options;

  const isMonth = view === "month";
  const validStatus = ["organized", "shared", "cancelled", "expired"].includes(status) ? status : "organized";
  const resolvedColor = ((Number(colorIndex) || 0) % 8 + 8) % 8;
  const classes = [
    "tui-block-card",
    "tui-block-schedule-card",
    `is-${validStatus}`,
    isMonth ? "is-month" : "",
    compact ? "is-compact" : "",
    className
  ].filter(Boolean).join(" ");

  const titleAttr = [title, location, organizer, timeLabel || startTime].filter(Boolean).join(" · ");

  if (isMonth) {
    const timeText = startTime || (timeLabel ? String(timeLabel).split(/[–\-]/)[0].trim() : "");
    const timeMarkup = timeText
      ? `<span class="tui-block-schedule-card__time" data-typography-role="body-m">${escapeHtml(timeText)}</span>`
      : "";
    return `<button type="button" class="${escapeHtml(classes)}" data-block="card" data-card-type="schedule" data-schedule-view="month" data-schedule-id="${escapeHtml(id)}" data-schedule-status="${escapeHtml(validStatus)}" data-color-index="${resolvedColor}" title="${escapeHtml(titleAttr)}"${extraAttrs}><span class="tui-block-schedule-card__inner">${timeMarkup}<strong class="tui-block-schedule-card__title" data-typography-role="subtitle-m">${escapeHtml(title)}</strong></span></button>`;
  }

  const locationMarkup = location
    ? `<span class="tui-block-schedule-card__location" data-typography-role="body-m">${escapeHtml(location)}</span>`
    : "";
  const organizerMarkup = organizer
    ? `<span class="tui-block-schedule-card__organizer" data-typography-role="body-m">${escapeHtml(organizer)}</span>`
    : "";

  return `<button type="button" class="${escapeHtml(classes)}" data-block="card" data-card-type="schedule" data-schedule-id="${escapeHtml(id)}" data-schedule-status="${escapeHtml(validStatus)}" data-color-index="${resolvedColor}" title="${escapeHtml(titleAttr)}"${extraAttrs}><span class="tui-block-schedule-card__inner"><strong class="tui-block-schedule-card__title" data-typography-role="subtitle-m">${escapeHtml(title)}</strong>${locationMarkup}${organizerMarkup}</span></button>`;
}

/**
 * 统一「卡片」Block 入口。
 * 内置变体：type = "mail"（邮件卡片）| "checkbox"（复选卡片）| "schedule"（日程卡片）。
 */
export function renderCard(options = {}) {
  const { type = "mail", ...rest } = options;
  if (type === "mail") return renderMailCard(rest);
  if (type === "checkbox" || type === "checkbox-card") return renderCheckboxCard(rest);
  if (type === "schedule" || type === "schedule-card") return renderScheduleCard(rest);
  throw new Error(`Unsupported card block type: ${type}`);
}
