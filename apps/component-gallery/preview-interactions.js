// Adapted from the canonical Text-to-UI HTML Gallery runtime.
// Origin and source hashes: maintenance/gallery-source.json. License: MIT.
import { bindComponentInteractions } from "../../packages/components-html/src/index.js";

export const bindPreviewInteractions = (root, setStatus = () => {}, runtimeComponents = []) => {
  const contractDialogTriggers = new Map();
  const closeContractDialog = (dialog, reason = "关闭") => {
    if (!dialog || dialog.hidden) return;
    dialog.hidden = true;
    const trigger = contractDialogTriggers.get(dialog);
    trigger?.setAttribute("aria-expanded", "false");
    trigger?.focus();
    contractDialogTriggers.delete(dialog);
    setStatus(`组件规范 · ${reason}`);
  };

  const onContractClick = (event) => {
    const contractTrigger = event.target.closest?.("[data-contract-dialog-trigger]");
    if (contractTrigger && root.contains(contractTrigger)) {
      const dialog = root.querySelector(`#${CSS.escape(contractTrigger.getAttribute("aria-controls") ?? "")}`);
      if (dialog) {
        contractDialogTriggers.set(dialog, contractTrigger);
        dialog.hidden = false;
        contractTrigger.setAttribute("aria-expanded", "true");
        queueMicrotask(() => dialog.querySelector(".tui-contract-dialog__close")?.focus());
        setStatus("组件规范 · 已打开");
      }
      event.stopPropagation();
      return;
    }
    const contractCloseControl = event.target.closest?.("[data-contract-dialog-close]");
    if (contractCloseControl && root.contains(contractCloseControl)) {
      closeContractDialog(contractCloseControl.closest("[data-contract-dialog]"));
      event.stopPropagation();
    }
  };

  const onContractKeydown = (event) => {
    if (event.key !== "Escape") return;
    const contractDialog = [...root.querySelectorAll("[data-contract-dialog]:not([hidden])")].at(-1);
    if (contractDialog) {
      event.preventDefault();
      event.stopPropagation();
      closeContractDialog(contractDialog, "已关闭");
    }
  };

  // Capture phase ensures gallery contract dialogs intercept Escape/clicks before shared overlay handlers.
  root.addEventListener("click", onContractClick, true);
  root.addEventListener("keydown", onContractKeydown, true);

  const removeSharedInteractions = bindComponentInteractions(root, {
    onStatus: setStatus,
    runtimeComponents
  });

  return () => {
    root.removeEventListener("click", onContractClick, true);
    root.removeEventListener("keydown", onContractKeydown, true);
    removeSharedInteractions();
  };
};
