import { createI18n } from "../../i18n/index.js";

export const i18n = createI18n({ storageKey: "text-to-ui:coremail-inbox:locale" });
const listeners = new Set();
let selectedId = null;

export function selectMessage(id) {
  if (selectedId === id) return;
  selectedId = id;
  listeners.forEach(listener => listener(id));
}

export function selectedMessage() {
  return selectedId;
}

export function subscribeSelection(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
