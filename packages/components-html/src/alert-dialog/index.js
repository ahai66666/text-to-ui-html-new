import { renderMarkup } from '../shared/render-markup.js';
import { overlayLayer } from "../shared/advanced-overlayLayer.js";

export const alertDialog = ({
  id = "alert-dialog",
  title = "删除项目？",
  description = "删除后无法恢复，请确认操作。",
  confirmLabel = "删除",
  cancelLabel = "取消",
  triggerLabel,
  open = false
} = {}) => {
  const markup = overlayLayer({
    id,
    componentId: "alert-dialog",
    triggerLabel: triggerLabel ?? title,
    role: "alertdialog",
    title,
    description,
    modifier: "tui-dialog--alert",
    actions: [
      { action: "cancel", variant: "secondary", label: cancelLabel },
      { action: "confirm", variant: "danger", label: confirmLabel }
    ]
  });
  return open ? markup.replace(' hidden>', '>') : markup;
};

export const componentId = "alert-dialog";
const renderer = (options = {}) => alertDialog(options);
export const render = (options) => renderMarkup(componentId, options, renderer);
export default render;
