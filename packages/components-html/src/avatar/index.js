import { renderMarkup } from '../shared/render-markup.js';
import { attrs } from "../shared/core-attrs.js";
import { escapeHtml } from "../shared/core-escapeHtml.js";

const getAvatarInitial = (name, email = "") => {
  const trimmedName = String(name ?? "").trim();
  const firstNameChar = trimmedName ? Array.from(trimmedName)[0] : "";
  if (/^[A-Za-z]$/.test(firstNameChar)) return firstNameChar.toUpperCase();
  const trimmedEmail = String(email ?? "").trim();
  const firstEmailChar = trimmedEmail ? Array.from(trimmedEmail)[0] : "";
  if (/^[A-Za-z]$/.test(firstEmailChar)) return firstEmailChar.toUpperCase();
  return firstNameChar ? firstNameChar.toUpperCase() : "H";
};

export const avatarState = ({ initials, name = "HarmonyOS", email = "", size = 40, tone = "brand" } = {}) => {
  const resolvedSize = Number(size) === 32 ? 32 : 40;
  const resolvedTone = tone === "green" || tone === "success"
    ? "green"
    : tone === "neutral" || tone === "gray"
      ? "neutral"
      : "brand";
  const typographyRole = resolvedSize === 40 ? "title-s" : "body-s";
  const resolvedInitials = initials ?? getAvatarInitial(name, email);
  return `<div class="tui-component tui-avatar" ${attrs("avatar", `Avatar/${resolvedSize}/Fallback`, `size-${resolvedSize}`, "default", ` data-size="${resolvedSize}" data-tone="${resolvedTone}"`)} aria-label="${escapeHtml(name)}" data-typography-role="${typographyRole}">${escapeHtml(resolvedInitials)}</div>`;
};

export const componentId = "avatar";
const renderer = (options = {}) => avatarState(options);
export const render = (options) => renderMarkup(componentId, options, renderer);
export default render;
