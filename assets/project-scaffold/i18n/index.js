import zhCn from "./locales/zh-cn.js";
import en from "./locales/en.js";

const messages = { "zh-cn": zhCn, en };

export function createI18n({ storageKey = null, document = globalThis.document } = {}) {
  const listeners = new Set();
  let locale = "zh-cn";
  if (storageKey) {
    try {
      const saved = globalThis.localStorage.getItem(storageKey);
      if (Object.hasOwn(messages, saved)) locale = saved;
    } catch {}
  }

  function updateDocumentLanguage() {
    if (document) document.documentElement.lang = locale === "zh-cn" ? "zh-CN" : locale;
  }

  function t(key) {
    if (!Object.hasOwn(messages[locale], key)) throw new Error("Missing " + locale + " translation: " + key);
    return messages[locale][key];
  }

  function setLocale(next) {
    if (!Object.hasOwn(messages, next)) throw new Error("Unsupported locale: " + next);
    if (next === locale) return;
    locale = next;
    updateDocumentLanguage();
    if (storageKey) {
      try { globalThis.localStorage.setItem(storageKey, locale); } catch {}
    }
    for (const listener of listeners) listener(locale);
  }

  function subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  updateDocumentLanguage();
  return { t, setLocale, getLocale: () => locale, subscribe };
}
