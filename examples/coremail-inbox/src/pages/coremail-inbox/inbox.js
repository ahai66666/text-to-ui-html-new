import { listMessages } from "../../api/messages.js";
import { i18n, selectedMessage, selectMessage, subscribeSelection } from "./state.js";

export function mount(host, { renderComponent }) {
  host.innerHTML = '<div class="coremail-search"></div><div class="coremail-language"></div><p class="coremail-list-status" role="status"></p><div class="coremail-message-list"></div>';
  const search = host.querySelector(".coremail-search");
  const language = host.querySelector(".coremail-language");
  const status = host.querySelector(".coremail-list-status");
  const rows = host.querySelector(".coremail-message-list");
  let messages = [];
  let request = 0;
  let keyword = "";
  let total = null;

  function updateLabels() {
    const placeholder = i18n.t("msg.inbox.search.placeholder");
    const input = search.querySelector("input");
    if (input) {
      input.placeholder = placeholder;
      input.setAttribute("aria-label", placeholder);
    } else {
      search.innerHTML = renderComponent("search", { placeholder }, "search-standard");
    }
    language.innerHTML = renderComponent("button", { label: i18n.t("msg.inbox.action.language"), icon: "action/settings" }, "toolbar-action");
    status.textContent = i18n.t(total === null ? "msg.inbox.list.loading" : total === 0 ? "msg.inbox.list.empty" : "msg.inbox.list.mock");
  }

  function renderRows() {
    const doc = host.ownerDocument;
    const items = messages.map(message => {
      const row = doc.createElement("div");
      row.dataset.messageId = message.id;
      row.innerHTML = renderComponent("list-card", {
        title: message.subject, description: message.sender, meta: message.receivedAt,
        selected: selectedMessage() === message.id
      }, "repeated-list-row");
      return row;
    });
    rows.replaceChildren(...items);
  }

  async function load() {
    const version = ++request;
    total = null;
    updateLabels();
    const response = await listMessages({ keyword });
    if (version !== request) return;
    messages = response.list;
    total = response.total;
    if (selectedMessage() === null && messages.length) selectMessage(messages[0].id);
    renderRows();
    updateLabels();
  }

  function onInput(event) {
    if (!event.target.matches('input[type="search"]')) return;
    keyword = event.target.value;
    load();
  }

  function onClick(event) {
    if (event.target.closest(".coremail-language button")) {
      i18n.setLocale(i18n.getLocale() === "zh-cn" ? "en" : "zh-cn");
      language.querySelector("button").focus();
      return;
    }
    const row = event.target.closest("[data-message-id]");
    if (row) {
      selectMessage(row.dataset.messageId);
      rows.querySelector('[data-message-id="' + row.dataset.messageId + '"] [role="button"]')?.focus();
    }
  }

  function onKeyDown(event) {
    if (["Enter", " "].includes(event.key) && event.target.matches('[role="button"]') && rows.contains(event.target)) {
      event.preventDefault();
      onClick(event);
    }
  }

  host.addEventListener("input", onInput);
  host.addEventListener("click", onClick);
  host.addEventListener("keydown", onKeyDown);
  const stopLocale = i18n.subscribe(updateLabels);
  const stopSelection = subscribeSelection(renderRows);
  load();

  return () => {
    request++;
    stopLocale();
    stopSelection();
    host.removeEventListener("input", onInput);
    host.removeEventListener("click", onClick);
    host.removeEventListener("keydown", onKeyDown);
  };
}
