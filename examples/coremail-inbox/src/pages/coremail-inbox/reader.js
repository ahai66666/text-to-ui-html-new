import { getMessage } from "../../api/messages.js";
import { i18n, selectedMessage, subscribeSelection } from "./state.js";

export function mount(host) {
  host.innerHTML = '<h2 class="coremail-subject"></h2><p class="coremail-sender"></p><p class="coremail-body"></p>';
  const title = host.querySelector(".coremail-subject");
  const sender = host.querySelector(".coremail-sender");
  const body = host.querySelector(".coremail-body");
  let message = null;
  let revision = 0;

  function render() {
    title.textContent = message?.subject ?? i18n.t("msg.reader.empty.title");
    sender.textContent = message ? i18n.t("msg.reader.field.sender") + " " + message.sender : "";
    body.textContent = message?.body ?? "";
  }

  async function select(id) {
    const request = ++revision;
    const result = await getMessage(id);
    if (request !== revision) return;
    message = result;
    render();
  }

  const stopLocale = i18n.subscribe(render);
  const stopSelection = subscribeSelection(select);
  render();
  select(selectedMessage());
  return () => { revision++; stopLocale(); stopSelection(); };
}
