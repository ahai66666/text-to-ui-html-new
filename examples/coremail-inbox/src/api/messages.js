import { messages } from "./mock/messages-data.js";

export async function listMessages({ keyword = "", page = 1, pageSize = 30 } = {}) {
  const query = keyword.trim().toLowerCase();
  const matches = messages.filter(message =>
    [message.subject, message.sender].some(text => text.toLowerCase().includes(query))
  );
  const start = (page - 1) * pageSize;
  return { list: structuredClone(matches.slice(start, start + pageSize)), total: matches.length };
}

export async function getMessage(id) {
  return structuredClone(messages.find(message => message.id === id) ?? null);
}
