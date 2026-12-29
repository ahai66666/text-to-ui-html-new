const STYLE_ATTR = "data-tui-asset-inspector-style";
const PANEL_ATTR = "data-tui-asset-inspector-panel";
const LAYER_ATTR = "data-tui-asset-inspector-layer";
const ACTIVE_ATTR = "data-tui-asset-inspector";

const CATEGORY_LABELS = Object.freeze({
  "block-candidate": "候选沉淀",
  "variant-gap": "变体缺口",
  "business-only": "业务特例"
});

const INSPECTOR_CSS = `
[${LAYER_ATTR}] {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 2147483640;
}
[${LAYER_ATTR}] .tui-xray-box {
  position: fixed;
  box-sizing: border-box;
  border: 2px dashed #ff6b00;
  background: rgba(255, 107, 0, 0.08);
  border-radius: 6px;
  pointer-events: none;
  transition: box-shadow 180ms ease;
}
[${LAYER_ATTR}] .tui-xray-box.is-pulse {
  box-shadow: 0 0 0 4px rgba(255, 107, 0, 0.35);
}
[${LAYER_ATTR}] .tui-xray-box--official {
  border: 1px dashed #16a34a;
  background: rgba(22, 163, 74, 0.04);
}
[${LAYER_ATTR}] .tui-xray-tag {
  position: absolute;
  top: -22px;
  left: -2px;
  max-width: 280px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  padding: 2px 8px;
  border-radius: 4px;
  background: #ff6b00;
  color: #ffffff;
  font: 600 11px/16px -apple-system, BlinkMacSystemFont, "HarmonyOS Sans SC", "PingFang SC", sans-serif;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.18);
}
[${LAYER_ATTR}] .tui-xray-box--official .tui-xray-tag {
  background: #15803d;
  font-weight: 500;
  font-size: 10px;
  top: -19px;
}
[${PANEL_ATTR}] {
  position: fixed;
  right: 16px;
  bottom: 16px;
  width: 340px;
  max-height: 70vh;
  display: flex;
  flex-direction: column;
  background: rgba(255, 255, 255, 0.96);
  backdrop-filter: blur(12px);
  color: #191919;
  border: 1px solid rgba(0, 0, 0, 0.12);
  border-radius: 12px;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.18);
  z-index: 2147483645;
  font: 400 12px/1.45 -apple-system, BlinkMacSystemFont, "HarmonyOS Sans SC", "PingFang SC", sans-serif;
  overflow: hidden;
}
[${PANEL_ATTR}] .tui-xray-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 12px;
  background: #fff7ed;
  border-bottom: 1px solid #fed7aa;
}
[${PANEL_ATTR}] .tui-xray-title {
  font-weight: 600;
  font-size: 13px;
  color: #9a3412;
}
[${PANEL_ATTR}] .tui-xray-close {
  border: 0;
  background: transparent;
  color: #7c2d12;
  cursor: pointer;
  width: 24px;
  height: 24px;
  border-radius: 6px;
  font-size: 16px;
  line-height: 1;
}
[${PANEL_ATTR}] .tui-xray-close:hover {
  background: rgba(255, 107, 0, 0.14);
}
[${PANEL_ATTR}] .tui-xray-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
  padding: 10px 12px 8px;
  border-bottom: 1px solid rgba(0, 0, 0, 0.06);
}
[${PANEL_ATTR}] .tui-xray-stat {
  padding: 6px 8px;
  border-radius: 8px;
  background: #f5f6f7;
  text-align: center;
}
[${PANEL_ATTR}] .tui-xray-stat--custom {
  background: #fff7ed;
  border: 1px solid #fdba74;
}
[${PANEL_ATTR}] .tui-xray-stat strong {
  display: block;
  font-size: 16px;
  line-height: 1.2;
}
[${PANEL_ATTR}] .tui-xray-stat--custom strong {
  color: #ea580c;
}
[${PANEL_ATTR}] .tui-xray-stat span {
  font-size: 11px;
  color: #666;
}
[${PANEL_ATTR}] .tui-xray-controls {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 12px;
  border-bottom: 1px solid rgba(0, 0, 0, 0.06);
  color: #555;
  font-size: 11px;
}
[${PANEL_ATTR}] .tui-xray-controls label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
}
[${PANEL_ATTR}] .tui-xray-list {
  overflow: auto;
  padding: 8px 10px 10px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
[${PANEL_ATTR}] .tui-xray-item {
  width: 100%;
  text-align: left;
  border: 1px solid #fed7aa;
  background: #ffffff;
  border-radius: 8px;
  padding: 8px 10px;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 3px;
}
[${PANEL_ATTR}] .tui-xray-item:hover {
  background: #fff7ed;
  border-color: #fb923c;
}
[${PANEL_ATTR}] .tui-xray-item-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
[${PANEL_ATTR}] .tui-xray-item-name {
  font-weight: 600;
  color: #191919;
}
[${PANEL_ATTR}] .tui-xray-pill {
  flex: none;
  font-size: 10px;
  padding: 1px 6px;
  border-radius: 999px;
  background: #ffedd5;
  color: #c2410c;
}
[${PANEL_ATTR}] .tui-xray-item-meta {
  font-size: 11px;
  color: #666;
  word-break: break-word;
}
[${PANEL_ATTR}] .tui-xray-empty {
  padding: 16px 8px;
  text-align: center;
  color: #666;
}
[${PANEL_ATTR}] .tui-xray-foot {
  padding: 6px 12px;
  border-top: 1px solid rgba(0, 0, 0, 0.06);
  background: #fafafa;
  color: #777;
  font-size: 11px;
}
`;

function escapeText(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function isVisibleElement(el, view) {
  if (!el || typeof el.getBoundingClientRect !== "function") return false;
  if (el.hidden) return false;
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return false;
  if (view && typeof view.getComputedStyle === "function") {
    const style = view.getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0") return false;
  }
  return true;
}

export function bindCustomAssetInspector(root) {
  const doc = root?.ownerDocument;
  const view = doc?.defaultView;
  if (!doc || !doc.body || typeof doc.createElement !== "function") return () => {};
  if (doc.documentElement?.hasAttribute?.(ACTIVE_ATTR + "-bound")) return () => {};
  doc.documentElement?.setAttribute?.(ACTIVE_ATTR + "-bound", "true");

  let active = false;
  let showOfficial = false;
  let styleEl = null;
  let layerEl = null;
  let panelEl = null;
  let observer = null;
  let rafId = 0;

  const isInsideInspector = (el) => Boolean(el?.closest?.(`[${PANEL_ATTR}], [${LAYER_ATTR}]`));

  const collectAssets = () => {
    const scope = doc.body;
    const customNodes = [...scope.querySelectorAll("[data-custom-asset]")].filter((el) => !isInsideInspector(el));
    const blockNodes = [...scope.querySelectorAll("[data-block]")].filter((el) => !isInsideInspector(el));
    const componentNodes = [...scope.querySelectorAll("[data-component]")].filter((el) => !isInsideInspector(el));
    return { customNodes, blockNodes, componentNodes };
  };

  const renderOverlay = () => {
    rafId = 0;
    if (!active || !layerEl || !panelEl) return;
    const { customNodes, blockNodes, componentNodes } = collectAssets();
    layerEl.replaceChildren();

    const makeBox = (el, label, official = false) => {
      if (!isVisibleElement(el, view)) return null;
      const rect = el.getBoundingClientRect();
      const box = doc.createElement("div");
      box.className = official ? "tui-xray-box tui-xray-box--official" : "tui-xray-box";
      box.style.left = `${Math.round(rect.left)}px`;
      box.style.top = `${Math.round(rect.top)}px`;
      box.style.width = `${Math.round(rect.width)}px`;
      box.style.height = `${Math.round(rect.height)}px`;
      const tag = doc.createElement("span");
      tag.className = "tui-xray-tag";
      tag.textContent = label;
      box.appendChild(tag);
      layerEl.appendChild(box);
      return box;
    };

    if (showOfficial) {
      for (const el of blockNodes) makeBox(el, `Block: ${el.dataset.block}`, true);
      for (const el of componentNodes) {
        if (el.closest("[data-block], [data-custom-asset]")) continue;
        makeBox(el, `组件: ${el.dataset.component}`, true);
      }
    }

    const customItems = customNodes.map((el, index) => {
      const id = el.dataset.customAsset || `custom-${index + 1}`;
      const name = el.dataset.assetName || id;
      const category = el.dataset.assetCategory || "block-candidate";
      const categoryLabel = CATEGORY_LABELS[category] || category;
      const reason = el.dataset.assetReason || "";
      const visible = isVisibleElement(el, view);
      const box = visible ? makeBox(el, `✦ 特殊资产 · ${name}`) : null;
      return { el, id, name, category, categoryLabel, reason, visible, box };
    });

    const uniqueComponents = new Set(componentNodes.map((el) => el.dataset.component).filter(Boolean));
    const uniqueBlocks = new Set(blockNodes.map((el) => el.dataset.block).filter(Boolean));

    const statsEl = panelEl.querySelector("[data-xray-stats]");
    if (statsEl) {
      statsEl.innerHTML = [
        `<div class="tui-xray-stat"><strong>${uniqueComponents.size}</strong><span>标准组件</span></div>`,
        `<div class="tui-xray-stat"><strong>${uniqueBlocks.size}</strong><span>官方 Block</span></div>`,
        `<div class="tui-xray-stat tui-xray-stat--custom"><strong>${customItems.length}</strong><span>特殊资产</span></div>`
      ].join("");
    }

    const listEl = panelEl.querySelector("[data-xray-list]");
    if (listEl) {
      if (!customItems.length) {
        listEl.innerHTML = `<div class="tui-xray-empty">当前屏幕未检测到特殊设计资产，全部为官方标准资产。</div>`;
      } else {
        listEl.replaceChildren();
        for (const item of customItems) {
          const btn = doc.createElement("button");
          btn.type = "button";
          btn.className = "tui-xray-item";
          btn.innerHTML = `
            <div class="tui-xray-item-top">
              <span class="tui-xray-item-name">${escapeText(item.name)}</span>
              <span class="tui-xray-pill">${escapeText(item.categoryLabel)}</span>
            </div>
            <div class="tui-xray-item-meta">ID: ${escapeText(item.id)}${item.visible ? "" : "（当前未展开）"}</div>
            ${item.reason ? `<div class="tui-xray-item-meta">原因: ${escapeText(item.reason)}</div>` : ""}
          `;
          btn.addEventListener("click", () => {
            item.el.scrollIntoView?.({ behavior: "smooth", block: "center" });
            scheduleRender();
            if (item.box) {
              item.box.classList.add("is-pulse");
              view?.setTimeout?.(() => item.box?.classList.remove("is-pulse"), 900);
            }
          });
          listEl.appendChild(btn);
        }
      }
    }
  };

  const scheduleRender = () => {
    if (!active || rafId) return;
    if (typeof view?.requestAnimationFrame === "function") {
      rafId = view.requestAnimationFrame(renderOverlay);
    } else {
      renderOverlay();
    }
  };

  const open = () => {
    if (active) return;
    active = true;
    doc.documentElement?.setAttribute?.(ACTIVE_ATTR, "on");

    styleEl = doc.createElement("style");
    styleEl.setAttribute(STYLE_ATTR, "true");
    styleEl.textContent = INSPECTOR_CSS;
    (doc.head || doc.body).appendChild(styleEl);

    layerEl = doc.createElement("div");
    layerEl.setAttribute(LAYER_ATTR, "true");
    doc.body.appendChild(layerEl);

    panelEl = doc.createElement("aside");
    panelEl.setAttribute(PANEL_ATTR, "true");
    panelEl.setAttribute("aria-label", "设计资产透视面板");
    panelEl.innerHTML = `
      <div class="tui-xray-head">
        <span class="tui-xray-title">✦ 设计资产透视</span>
        <button type="button" class="tui-xray-close" aria-label="关闭透视" title="关闭透视 (Esc)">×</button>
      </div>
      <div class="tui-xray-stats" data-xray-stats></div>
      <div class="tui-xray-controls">
        <label><input type="checkbox" data-xray-official /> 同时标出官方组件/Block（绿框）</label>
      </div>
      <div class="tui-xray-list" data-xray-list></div>
      <div class="tui-xray-foot">快捷键 Alt+Shift+A / Ctrl+Shift+A 切换 · Esc 关闭</div>
    `;
    panelEl.querySelector(".tui-xray-close")?.addEventListener("click", close);
    panelEl.querySelector("[data-xray-official]")?.addEventListener("change", (event) => {
      showOfficial = Boolean(event.target.checked);
      renderOverlay();
    });
    doc.body.appendChild(panelEl);

    if (typeof view?.MutationObserver === "function") {
      observer = new view.MutationObserver((records) => {
        if (records.every((r) => isInsideInspector(r.target))) return;
        scheduleRender();
      });
      observer.observe(doc.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "class", "style", "data-custom-asset"] });
    }
    view?.addEventListener?.("resize", scheduleRender);
    view?.addEventListener?.("scroll", scheduleRender, true);
    renderOverlay();
  };

  const close = () => {
    if (!active) return;
    active = false;
    doc.documentElement?.removeAttribute?.(ACTIVE_ATTR);
    if (rafId && typeof view?.cancelAnimationFrame === "function") view.cancelAnimationFrame(rafId);
    rafId = 0;
    observer?.disconnect?.();
    observer = null;
    view?.removeEventListener?.("resize", scheduleRender);
    view?.removeEventListener?.("scroll", scheduleRender, true);
    styleEl?.remove?.();
    layerEl?.remove?.();
    panelEl?.remove?.();
    styleEl = null;
    layerEl = null;
    panelEl = null;
  };

  const toggle = () => {
    if (active) close();
    else open();
  };

  const onKeydown = (event) => {
    if (event.code === "KeyA" && event.shiftKey && (event.altKey || event.ctrlKey) && !event.metaKey) {
      event.preventDefault();
      toggle();
      return;
    }
    if (active && event.key === "Escape") {
      close();
    }
  };

  doc.addEventListener?.("keydown", onKeydown, true);

  try {
    const search = view?.location?.search || "";
    if (/(?:^\?|&)inspect=assets(?:&|$)/.test(search)) {
      if (typeof view?.setTimeout === "function") view.setTimeout(open, 80);
      else open();
    }
  } catch {}

  return () => {
    close();
    doc.removeEventListener?.("keydown", onKeydown, true);
    doc.documentElement?.removeAttribute?.(ACTIVE_ATTR + "-bound");
  };
}
