import { renderMarkup } from '../shared/render-markup.js';
import { picker } from "../shared/advanced-picker.js";
import { calendar } from "../calendar/index.js";

export const datePicker = ({
  label = "日期",
  value = "2026-08-07"
} = {}) => picker(
  "date-picker",
  "Date Picker/Default",
  label,
  value,
  "field/calendar",
  `${calendar({ className: "tui-calendar--embedded" })}<footer><button type="button" data-action="clear" data-typography-role="body-l">清除</button><button type="button" data-action="today" data-typography-role="body-l">今天</button></footer>`
);

export const componentId = "date-picker";
const renderer = (options = {}) => datePicker(options);
export const render = (options) => renderMarkup(componentId, options, renderer);
export default render;
