import { renderMarkup } from '../shared/render-markup.js';
import { icon } from "../shared/advanced-icon.js";
import { attrs } from "../shared/core-attrs.js";
import { escapeHtml } from "../shared/core-escapeHtml.js";
import { closeOverlayHandler, escapeOverlayHandler } from "../shared/overlay-handlers.js";

export const semiModal = ({
  id = "semi-modal",
  title = "编辑项目设置",
  description = "非模态为默认状态，可以继续操作背景内容。",
  size = "m",
  surface = "white",
  mode = "non-modal",
  open = false,
  triggerLabel = "打开半模态弹窗",
  confirmLabel = "保存",
  cancelLabel = "取消"
} = {}) => {
  const safeId = escapeHtml(id);
  const safeSize = ["s", "m", "l", "xl"].includes(size) ? size : "m";
  const safeSurface = ["white", "gray"].includes(surface) ? surface : "white";
  const safeMode = mode === "modal" ? "modal" : "non-modal";
  const fields = `<div class="tui-dialog__form"><label class="tui-field"><span data-typography-role="body-m">项目名称</span><span class="tui-input" data-field-control data-surface="${safeSurface}"><input type="text" value="客户端设计系统" data-typography-role="body-l" /></span></label><label class="tui-field"><span data-typography-role="body-m">负责人</span><span class="tui-search" data-field-control data-surface="${safeSurface}">${icon("field/search", 20)}<input type="search" value="赵博海" data-typography-role="body-l" /></span></label></div>`;
  const axisHandler = (axis) => `const l=this.closest('[data-overlay-example]').querySelector('[data-overlay-id=${safeId}]');l.dataset.${axis}=this.value;const d=l.querySelector('.tui-dialog');d.dataset.variant=l.dataset.size+'-'+l.dataset.surface+'-'+l.dataset.mode;d.setAttribute('aria-modal',String(l.dataset.mode==='modal'))`;
  const controls = `<div class="tui-specimen-controls" aria-label="半模态结构维度"><label data-typography-role="body-m">尺寸<select data-semi-axis="size" onchange="${axisHandler("size")}"><option value="s"${safeSize === "s" ? " selected" : ""}>S · 480</option><option value="m"${safeSize === "m" ? " selected" : ""}>M · 640</option><option value="l"${safeSize === "l" ? " selected" : ""}>L · 800</option><option value="xl"${safeSize === "xl" ? " selected" : ""}>XL · 1110</option></select></label><label data-typography-role="body-m">背景<select data-semi-axis="surface" onchange="${axisHandler("surface")}"><option value="white"${safeSurface === "white" ? " selected" : ""}>White</option><option value="gray"${safeSurface === "gray" ? " selected" : ""}>Gray</option></select></label><label data-typography-role="body-m">模式<select data-semi-axis="mode" onchange="${axisHandler("mode")}"><option value="non-modal"${safeMode === "non-modal" ? " selected" : ""}>Non-modal</option><option value="modal"${safeMode === "modal" ? " selected" : ""}>Modal</option></select></label></div>`;
  return `<div class="tui-overlay-example" data-overlay-example="${safeId}">${controls}<button class="tui-button" type="button" data-variant="secondary" data-overlay-trigger="${safeId}" data-typography-role="body-l" onclick="const l=this.nextElementSibling;l.hidden=false;const d=l.querySelector('.tui-dialog');d.dataset.state='open';d.focus()">${escapeHtml(triggerLabel)}</button><div class="tui-overlay-layer" id="${safeId}" data-overlay-id="${safeId}" data-size="${safeSize}" data-surface="${safeSurface}" data-mode="${safeMode}"${open ? "" : " hidden"}><div class="tui-overlay-backdrop" aria-hidden="true"></div><section class="tui-component tui-dialog tui-dialog--semi" ${attrs("semi-modal", "Semi-modal/Default", `${safeSize}-${safeSurface}-${safeMode}`, "open")} role="dialog" aria-modal="${safeMode === "modal"}" aria-labelledby="${safeId}-title" aria-describedby="${safeId}-description" tabindex="-1" onkeydown="${escapeOverlayHandler}"><header class="tui-dialog__header"><h4 id="${safeId}-title" data-typography-role="title-s">${escapeHtml(title)}</h4><button class="tui-icon-button tui-dialog__close" type="button" data-overlay-close aria-label="关闭" onclick="${closeOverlayHandler}">${icon("action/close", 20)}</button></header><div class="tui-dialog__content"><p id="${safeId}-description" data-typography-role="body-m">${escapeHtml(description)}</p>${fields}</div><footer class="tui-dialog__actions" data-action-layout="double"><button class="tui-button" type="button" data-variant="secondary" data-overlay-action="cancel" data-typography-role="body-l" onclick="${closeOverlayHandler}">${escapeHtml(cancelLabel)}</button><button class="tui-button" type="button" data-variant="primary" data-overlay-action="confirm" data-typography-role="body-l" onclick="${closeOverlayHandler}">${escapeHtml(confirmLabel)}</button></footer></section></div></div>`;
};

export const componentId = "semi-modal";
const renderer = (options = {}) => semiModal(options);
export const render = (options) => renderMarkup(componentId, options, renderer);
export default render;
