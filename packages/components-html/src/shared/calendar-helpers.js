export const calendarDays = [
  "27", "28", "29", "30", "31", "1", "2",
  "3", "4", "5", "6", "7", "8", "9",
  "10", "11", "12", "13", "14", "15", "16",
  "17", "18", "19", "20", "21", "22", "23",
  "24", "25", "26", "27", "28", "29", "30",
  "31", "1", "2", "3", "4", "5", "6"
];

export const calendarWeekdays = ["一", "二", "三", "四", "五", "六", "日"];

export const calendarWeekMarkup = (className = "tui-calendar__week", typographyRole = "body-l") =>
  `<div class="${className}" data-typography-role="${typographyRole}">${calendarWeekdays.map((day) => `<span data-typography-role="${typographyRole}">${day}</span>`).join("")}</div>`;

export const DEFAULT_CALENDAR_EVENT_DAYS = ["3", "7", "12", "18", "24"];

export const calendarDayMarkup = (className = "tui-calendar__days", selectedDay = "7", typographyRole = "body-l", eventDays = DEFAULT_CALENDAR_EVENT_DAYS, todayDay = "7") => {
  const events = new Set((Array.isArray(eventDays) ? eventDays : []).map(String));
  return `<div class="${className}" role="grid">${calendarDays.map((day, i) => {
    const inCurrentMonth = i >= 5 && i <= 35;
    const isToday = inCurrentMonth && day === String(todayDay);
    const isSelected = inCurrentMonth && day === String(selectedDay);
    const hasEvent = inCurrentMonth && events.has(day);
    const classes = [
      !inCurrentMonth ? "is-outside" : "",
      isToday ? "is-today" : "",
      isSelected ? "is-selected" : "",
      hasEvent ? "has-event" : ""
    ].filter(Boolean).join(" ");
    const extra = [
      !inCurrentMonth ? ' data-outside-month="true"' : "",
      isToday ? ' data-today="true" aria-current="date"' : "",
      hasEvent ? ' data-has-event="true"' : ""
    ].join("");
    return `<button type="button" role="gridcell" class="${classes}" data-day="${day}"${extra} data-typography-role="${typographyRole}">${day}</button>`;
  }).join("")}</div>`;
};
