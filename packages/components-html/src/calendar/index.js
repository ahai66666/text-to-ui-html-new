import { renderMarkup } from '../shared/render-markup.js';
import { attrs } from "../shared/core-attrs.js";
import { icon } from "../shared/advanced-icon.js";
import { calendarWeekMarkup, calendarDayMarkup } from "../shared/calendar-helpers.js";

export const calendar = ({ selectedDay = "7", size = "default", eventDays, className = "" } = {}) => {
  const isSmall = size === "small";
  const titleRole = isSmall ? "body-l" : "title-s";
  const cellRole = isSmall ? "body-s" : "body-l";
  const iconSize = isSmall ? 16 : 20;
  const classes = ["tui-component", "tui-calendar", isSmall ? "tui-calendar--small" : "", className].filter(Boolean).join(" ");
  const sizeAttr = isSmall ? ' data-size="small"' : "";
  return `<section class="${classes}" ${attrs("calendar", isSmall ? "Calendar/Small" : "Calendar/Default", isSmall ? "small" : "default", "default", sizeAttr)}><header><button class="tui-icon-button tui-calendar__prev" type="button" aria-label="上个月">${icon("navigation/chevron-right", iconSize)}</button><strong data-typography-role="${titleRole}">2026 年 08 月</strong><button class="tui-icon-button tui-calendar__next" type="button" aria-label="下个月">${icon("navigation/chevron-right", iconSize)}</button></header>${calendarWeekMarkup("tui-calendar__week", cellRole)}${calendarDayMarkup("tui-calendar__days", selectedDay, cellRole, eventDays)}</section>`;
};

export const componentId = "calendar";
const renderer = calendar;
export const render = (options) => renderMarkup(componentId, options, renderer);
export default render;
