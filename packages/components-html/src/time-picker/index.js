import { renderMarkup } from '../shared/render-markup.js';
import { picker } from "../shared/advanced-picker.js";
import { escapeHtml } from "../shared/core-escapeHtml.js";

export const timePicker = ({
  label = "时间",
  value = "09:30"
} = {}) => {
  const [selectedHour = "09", selectedMinute = "30"] = String(value).split(":");
  const hours = [...new Set(["08", "09", "10", selectedHour])].sort();
  const minutes = [...new Set(["25", "30", "35", selectedMinute])].sort();
  const panel = `<div class="tui-picker__columns"><div><span data-typography-role="body-s">时</span>${hours.map((d) => `<button type="button" data-time-hour="${escapeHtml(d)}" data-typography-role="body-l" class="${d === selectedHour ? "is-selected" : ""}">${escapeHtml(d)}</button>`).join("")}</div><b data-typography-role="body-l">:</b><div><span data-typography-role="body-s">分</span>${minutes.map((d) => `<button type="button" data-time-minute="${escapeHtml(d)}" data-typography-role="body-l" class="${d === selectedMinute ? "is-selected" : ""}">${escapeHtml(d)}</button>`).join("")}</div></div><footer><button type="button" data-action="clear" data-typography-role="body-l">清除</button><button type="button" data-action="confirm" data-typography-role="body-l">确定</button></footer>`;
  return picker("time-picker", "Time Picker/Default", label, value, "field/clock", panel);
};

export const componentId = "time-picker";
const renderer = (options = {}) => timePicker(options);
export const render = (options) => renderMarkup(componentId, options, renderer);
export default render;
