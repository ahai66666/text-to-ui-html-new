import { selectSidebarItem } from "./sidebar-behavior.js";
import { toggleDisclosure } from "./disclosure-behavior.js";
import { bindInputTagEntry } from "../input/behavior.js";
import { bindTitlebarOverflow } from "../titlebar-overflow.js";
import { bindCustomAssetInspector } from "./custom-asset-inspector.js";

const alignDropdownPanel = (menu, trigger) => {
  if (!menu || menu.hidden) return;
  menu.style.left = "0";
  menu.style.right = "auto";
  menu.style.insetInlineStart = "0";
  menu.style.insetInlineEnd = "auto";
  menu.dataset.align = "start";
  const view = menu.ownerDocument?.defaultView ?? globalThis.window;
  if (!view || typeof menu.getBoundingClientRect !== "function") return;
  const rect = menu.getBoundingClientRect();
  if (rect.right > view.innerWidth - 8) {
    menu.style.left = "auto";
    menu.style.right = "0";
    menu.style.insetInlineStart = "auto";
    menu.style.insetInlineEnd = "0";
    menu.dataset.align = "end";
  }
};

const syncMenu = (trigger, menu, open) => {
  trigger?.setAttribute("aria-expanded", String(open));
  if (menu) {
    menu.hidden = !open;
    if (open) alignDropdownPanel(menu, trigger);
  }
};

const hsbToHex = (h, s, b) => {
  const hue = ((Number(h) % 360) + 360) % 360;
  const sat = Math.max(0, Math.min(1, Number(s) / 360));
  const val = Math.max(0, Math.min(1, Number(b) / 360));
  const c = val * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = val - c;
  let r = 0; let g = 0; let bl = 0;
  if (hue < 60) [r, g, bl] = [c, x, 0];
  else if (hue < 120) [r, g, bl] = [x, c, 0];
  else if (hue < 180) [r, g, bl] = [0, c, x];
  else if (hue < 240) [r, g, bl] = [0, x, c];
  else if (hue < 300) [r, g, bl] = [x, 0, c];
  else [r, g, bl] = [c, 0, x];
  const toHex = (n) => Math.round((n + m) * 255).toString(16).toUpperCase().padStart(2, "0");
  return `${toHex(r)}${toHex(g)}${toHex(bl)}`;
};

const parseCalendarYm = (calendar) => {
  if (calendar?.dataset?.year && calendar?.dataset?.month) {
    return { year: Number(calendar.dataset.year), month: Number(calendar.dataset.month) };
  }
  const heading = calendar?.querySelector("header strong")?.textContent ?? "";
  const match = heading.match(/(\d{4})\s*年\s*(\d{1,2})\s*月/);
  if (match) return { year: Number(match[1]), month: Number(match[2]) };
  return { year: 2026, month: 8 };
};

const renderCalendarMonthDays = (calendar, year, month) => {
  const daysGrid = calendar?.querySelector(".tui-calendar__days");
  const heading = calendar?.querySelector("header strong");
  if (!daysGrid) return;
  calendar.dataset.year = String(year);
  calendar.dataset.month = String(month);
  if (heading) heading.textContent = `${year} 年 ${String(month).padStart(2, "0")} 月`;

  const firstWeekday = (new Date(year, month - 1, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month, 0).getDate();
  const daysInPrevMonth = new Date(year, month - 1, 0).getDate();
  const totalCells = Math.ceil((firstWeekday + daysInMonth) / 7) * 7;
  const cellRole = calendar.dataset.size === "small" ? "body-s" : "body-l";
  const now = new Date();
  const isCurrentMonth = now.getFullYear() === year && now.getMonth() + 1 === month;
  const todayDate = now.getDate();

  const doc = calendar.ownerDocument ?? document;
  const fragment = doc.createDocumentFragment();
  for (let i = 0; i < totalCells; i += 1) {
    const btn = doc.createElement("button");
    btn.type = "button";
    btn.setAttribute("role", "gridcell");
    btn.setAttribute("data-typography-role", cellRole);
    let dayNum;
    if (i < firstWeekday) {
      dayNum = daysInPrevMonth - firstWeekday + i + 1;
      btn.classList.add("is-outside");
      btn.dataset.outsideMonth = "true";
      btn.disabled = true;
    } else if (i >= firstWeekday + daysInMonth) {
      dayNum = i - firstWeekday - daysInMonth + 1;
      btn.classList.add("is-outside");
      btn.dataset.outsideMonth = "true";
      btn.disabled = true;
    } else {
      dayNum = i - firstWeekday + 1;
      btn.dataset.day = String(dayNum);
      if (isCurrentMonth && dayNum === todayDate) {
        btn.classList.add("is-today");
        btn.dataset.today = "true";
        btn.setAttribute("aria-current", "date");
      }
    }
    btn.textContent = String(dayNum);
    fragment.appendChild(btn);
  }
  daysGrid.replaceChildren(fragment);
};

const legacyTabsText = {
  projects: "项目列表",
  members: "成员列表",
  overview: "工作空间概览"
};

const legacySubTabsText = {
  activity: "项目活动",
  settings: "项目设置",
  overview: "项目概览"
};

export const bindComponentInteractions = (root, options = {}) => {
  if (!root?.addEventListener) return () => {};
  const {
    onStatus = () => {},
    runtimeComponents = []
  } = typeof options === "function" ? { onStatus: options } : options;
  const ownerDocument = root.ownerDocument ?? (root.nodeType === 9 ? root : globalThis.document);
  const componentTitle = (id, fallback) => {
    const found = runtimeComponents.find((item) => item.id === id);
    return found?.logicalName?.split("/")[0] ?? fallback;
  };
  const escapeSelector = (val) => (globalThis.CSS?.escape ? globalThis.CSS.escape(String(val)) : String(val).replace(/["\\]/g, "\\$&"));

  root.dataset.interactionsBound = "true";
  const overlayTriggers = new Map();

  const closeOverlay = (layer, reason = "关闭") => {
    if (!layer) return;
    layer.hidden = true;
    const dialog = layer.querySelector(".tui-dialog");
    const componentId = dialog?.dataset.component ?? "dialog";
    if (dialog) dialog.dataset.state = "closed";
    overlayTriggers.get(layer)?.focus();
    overlayTriggers.delete(layer);
    onStatus(`${componentId === "alert-dialog" ? "Alert Dialog" : componentId === "semi-modal" ? "Semi-modal" : "Dialog"} · ${reason}`);
  };

  const closeMenus = () => {
    root.querySelectorAll(".tui-button-dropdown__menu, .tui-select__menu, .tui-generated__menu, .tui-generated__panel, .tui-advanced-menu__panel, .tui-advanced-menu__submenu, .tui-advanced-popover__panel, .tui-picker__panel, .tui-attachment__menu, .tui-titlebar__overflow-menu, .tui-block-collapsible-nav-rail__menu, .tui-sidebar-item__submenu").forEach((menu) => {
      menu.hidden = true;
      menu.classList.remove("is-open");
      const trigger = menu.previousElementSibling;
      const controls = trigger?.matches("button, input") ? [trigger] : [...(trigger?.querySelectorAll?.("button[aria-expanded], input[aria-expanded]") ?? [])];
      controls.forEach((control) => control.setAttribute("aria-expanded", "false"));
    });
    root.querySelectorAll('.tui-advanced-popover[data-state="open"], .tui-picker[data-state="open"]').forEach((el) => {
      el.dataset.state = "default";
    });
  };

  const closeAdvancedSubmenus = (component, except = null) => {
    component?.querySelectorAll(".tui-advanced-menu__submenu").forEach((submenu) => {
      if (submenu === except) return;
      submenu.hidden = true;
      submenu.classList.remove("is-open");
      submenu.previousElementSibling?.setAttribute("aria-expanded", "false");
    });
  };

  const openOverlay = (trigger) => {
    const layer = (trigger.closest("[data-production-preview]") || root).querySelector(`[data-overlay-id="${escapeSelector(trigger.dataset.overlayTrigger)}"]`);
    if (!layer) return;
    overlayTriggers.set(layer, trigger);
    layer.hidden = false;
    const dialog = layer.querySelector(".tui-dialog");
    if (dialog) dialog.dataset.state = "open";
    queueMicrotask(() => dialog?.focus());
    onStatus(`${dialog?.dataset.component === "alert-dialog" ? "Alert Dialog" : dialog?.dataset.component === "semi-modal" ? "Semi-modal" : "Dialog"} · 已打开`);
  };

  const syncTabsPanel = (component, target, isSubTab = false) => {
    if (!component) return;
    const tabKey = target.dataset.tab;
    const panelId = target.getAttribute("aria-controls");
    const panels = [...component.querySelectorAll('[role="tabpanel"]')];
    if (panels.length > 1) {
      let matched = panelId ? panels.find((p) => p.id === panelId) : null;
      if (!matched && tabKey) matched = panels.find((p) => p.dataset.tabPanel === tabKey);
      if (!matched) {
        const tabs = [...component.querySelectorAll('[role="tab"]')];
        matched = panels[tabs.indexOf(target)] ?? panels[0];
      }
      panels.forEach((p) => { p.hidden = p !== matched; });
      if (matched) {
        if (target.id) matched.setAttribute("aria-labelledby", target.id);
        if (tabKey) matched.dataset.tabPanel = tabKey;
      }
      return;
    }
    const panel = (panelId ? component.querySelector(`#${escapeSelector(panelId)}`) : null) ?? panels[0];
    if (!panel) return;
    if (tabKey) panel.dataset.tabPanel = tabKey;
    if (target.id) panel.setAttribute("aria-labelledby", target.id);
    if (target.dataset.panelContent !== undefined) {
      panel.textContent = target.dataset.panelContent;
    } else if (isSubTab && tabKey && Object.hasOwn(legacySubTabsText, tabKey)) {
      panel.textContent = legacySubTabsText[tabKey];
    } else if (!isSubTab && tabKey && Object.hasOwn(legacyTabsText, tabKey)) {
      panel.textContent = legacyTabsText[tabKey];
    } else {
      panel.textContent = target.textContent.trim();
    }
  };

  const onClick = (event) => {
    const collapseToggle = event.target.closest?.("[data-nav-collapse-toggle]");
    if (collapseToggle && root.contains(collapseToggle)) {
      const navBlock = collapseToggle.closest("[data-block=\"primary-navigation-sidebar\"]");
      if (navBlock) {
        const nextCollapsed = navBlock.dataset.collapsed !== "true";
        navBlock.dataset.collapsed = String(nextCollapsed);
        const label = nextCollapsed ? "展开左侧导航" : "收起左侧导航";
        collapseToggle.setAttribute("aria-label", label);
        collapseToggle.setAttribute("title", label);
        collapseToggle.setAttribute("aria-expanded", String(!nextCollapsed));
        const primaryBar = navBlock.querySelector(".tui-primary-navigation-items");
        if (primaryBar) primaryBar.dataset.orientation = nextCollapsed ? "vertical" : "horizontal";
        const actionBtn = navBlock.querySelector(".tui-block-primary-nav__action .tui-button");
        if (actionBtn) {
          actionBtn.dataset.variant = nextCollapsed ? "secondary-brand" : "secondary";
          actionBtn.dataset.mode = nextCollapsed ? "icon" : "icon-text";
          actionBtn.classList.toggle("tui-button--icon", nextCollapsed);
        }
        closeMenus();
        navBlock.dispatchEvent(new CustomEvent("primarynavcollapsechange", { bubbles: true, detail: { collapsed: nextCollapsed } }));
        onStatus(`左侧导航 · ${nextCollapsed ? "已收起（64px）" : "已展开"}`);
      }
      return;
    }
    const navGroupAvatarTrigger = event.target.closest?.("[data-nav-group-avatar-trigger]");
    if (navGroupAvatarTrigger && root.contains(navGroupAvatarTrigger)) {
      event.stopPropagation();
      const switcher = navGroupAvatarTrigger.closest(".tui-block-collapsible-nav-rail__switcher");
      const menu = switcher?.querySelector("[data-nav-group-menu]");
      if (menu) {
        const open = menu.hidden;
        closeMenus();
        menu.hidden = !open;
        navGroupAvatarTrigger.setAttribute("aria-expanded", String(open));
      }
      return;
    }
    const navGroupOption = event.target.closest?.("[data-nav-group-option]");
    if (navGroupOption && root.contains(navGroupOption)) {
      const rail = navGroupOption.closest("[data-nav-group-rail]");
      const index = Number(navGroupOption.dataset.navGroupOption);
      const label = navGroupOption.dataset.groupLabel ?? "";
      if (rail && Number.isFinite(index)) {
        rail.dataset.activeGroup = String(index);
        rail.querySelectorAll("[data-nav-group-option]").forEach((opt) => {
          const selected = opt === navGroupOption;
          opt.setAttribute("aria-checked", String(selected));
          opt.setAttribute("aria-selected", String(selected));
        });
        rail.querySelectorAll("[data-nav-group-items]").forEach((groupItems) => {
          groupItems.hidden = Number(groupItems.dataset.navGroupItems) !== index;
        });
        const avatarBtn = rail.querySelector("[data-nav-group-avatar-trigger]");
        const avatarNode = avatarBtn?.querySelector(".tui-avatar");
        if (avatarBtn && label) {
          avatarBtn.setAttribute("aria-label", `切换导航分组：${label}`);
          avatarBtn.setAttribute("title", label);
        }
        if (avatarNode && label) {
          const initial = Array.from(label.trim())[0]?.toUpperCase() || "G";
          avatarNode.textContent = initial;
          avatarNode.setAttribute("aria-label", label);
        }
        closeMenus();
        onStatus(`已切换分组 · ${label}`);
      }
      return;
    }
    const sidebarCollapsedTrigger = event.target.closest?.("[data-sidebar-collapsed-trigger]");
    if (sidebarCollapsedTrigger && root.contains(sidebarCollapsedTrigger)) {
      event.stopPropagation();
      const wrap = sidebarCollapsedTrigger.closest("[data-sidebar-collapsed-item]");
      const submenu = wrap?.querySelector(".tui-sidebar-item__submenu");
      if (submenu) {
        const open = submenu.hidden;
        closeMenus();
        submenu.hidden = !open;
        sidebarCollapsedTrigger.setAttribute("aria-expanded", String(open));
      }
      return;
    }
    const sidebarSubmenuItem = event.target.closest?.("[data-sidebar-submenu-item]");
    if (sidebarSubmenuItem && root.contains(sidebarSubmenuItem)) {
      const submenu = sidebarSubmenuItem.closest(".tui-sidebar-item__submenu");
      submenu?.querySelectorAll("[data-sidebar-submenu-item]").forEach((opt) => {
        opt.setAttribute("aria-selected", String(opt === sidebarSubmenuItem));
      });
      closeMenus();
      onStatus(`导航 · ${sidebarSubmenuItem.textContent.trim()}`);
      return;
    }
    // Dropdown triggers read the current open state before closing sibling menus.
    const isAdvancedMenuInteraction = event.target.closest?.(".tui-advanced-menu__trigger, .tui-advanced-menu__item, .tui-split-button__trigger, .tui-button-dropdown__trigger");
    const isInputTagEntryInteraction = event.target.closest?.("[data-input-tag-entry]");
    if (isInputTagEntryInteraction && !event.target.closest?.(".tui-select")) return;
    if (root.contains(event.target) && !event.target.closest(".tui-attachment__actions") && !isAdvancedMenuInteraction) closeMenus();

    const tableRow = event.target.closest?.(".tui-table tbody tr");
    if (tableRow && root.contains(tableRow) && !event.target.closest("button, a, input, select, textarea")) {
      const table = tableRow.closest(".tui-table");
      if (table?.dataset.state !== "disabled" && tableRow.getAttribute("aria-disabled") !== "true") {
        const nextSelected = !(tableRow.classList.contains("is-selected") || tableRow.getAttribute("aria-selected") === "true");
        tableRow.classList.toggle("is-selected", nextSelected);
        tableRow.setAttribute("aria-selected", String(nextSelected));
        onStatus(`Table · ${nextSelected ? "已选中行" : "取消选中行"}`);
      }
      return;
    }

    const target = event.target.closest("button, input, textarea, select, a, [role=button], .tui-combobox__trigger");
    if (!target || !root.contains(target) || target.disabled) return;
    const owner = target.closest("[data-component-card]");
    const id = owner?.dataset.componentCard;

    if (target.matches("[data-overlay-trigger]")) {
      openOverlay(target);
      return;
    }
    if (target.matches("[data-overlay-close], [data-overlay-action]")) {
      const action = target.dataset.overlayAction;
      closeOverlay(target.closest(".tui-overlay-layer"), action === "confirm" ? target.textContent.trim() : action === "cancel" ? "取消" : "关闭");
      return;
    }
    if (target.matches(".tui-split-button__trigger, .tui-button-dropdown__trigger")) {
      event.stopPropagation();
      const menu = target.closest(".tui-button-dropdown, .tui-split-button")?.querySelector(":scope > .tui-button-dropdown__menu");
      if (menu) {
        const open = menu.hidden;
        closeMenus();
        syncMenu(target, menu, open);
        onStatus(`${componentTitle(id, "Button")} · ${open ? "打开" : "收起"}`);
      }
      return;
    }
    if (target.matches(".tui-button-dropdown__item") && !target.closest(".tui-attachment__menu")) {
      const rootButton = target.closest(".tui-button-dropdown")?.querySelector("[data-slot=label]");
      if (rootButton) rootButton.textContent = target.textContent;
      closeMenus();
      onStatus(`已选择 ${target.textContent.trim()}`);
      return;
    }
    if (target.matches(".tui-attachment__menu-trigger")) {
      const component = target.closest(".tui-attachment");
      const menu = component?.querySelector(":scope > .tui-attachment__actions > .tui-attachment__menu");
      if (menu) {
        const open = menu.hidden;
        closeMenus();
        menu.hidden = !open;
        menu.classList.toggle("is-open", open);
        target.setAttribute("aria-expanded", String(open));
        if (open) {
          alignDropdownPanel(menu, target);
          menu.querySelector('[role="menuitem"]')?.focus();
        }
        onStatus(`Attachment · ${open ? "打开操作菜单" : "收起操作菜单"}`);
      }
      return;
    }
    if (target.matches('.tui-attachment__menu [role="menuitem"]')) {
      const action = target.dataset.action;
      const actionLabels = { open: "已打开", "save-as": "已另存为", copy: "已复制", preview: "已预览", download: "已下载" };
      closeMenus();
      onStatus(`Attachment · ${actionLabels[action] ?? target.textContent.trim()}`);
      return;
    }
    if (target.matches(".tui-titlebar__action, .tui-titlebar__pane-action, .tui-titlebar__pane-leading-action")) {
      if (target.dataset.action === "maximize") {
        const frame = target.closest("[data-window-frame], .tui-semi-modal__panel, .tui-dialog__panel, [role=\"dialog\"]");
        if (frame) {
          const next = frame.dataset.windowMaximized !== "true";
          frame.dataset.windowMaximized = String(next);
          target.setAttribute("aria-pressed", String(next));
          target.setAttribute("aria-label", next ? "还原" : "最大化");
          target.setAttribute("title", next ? "还原" : "最大化");
          onStatus(`Titlebar · ${next ? "已全屏最大化（无圆角）" : "已还原窗口"}`);
          return;
        }
      }
      const scope = target.matches(".tui-titlebar__pane-leading-action") ? "Main Content · " : target.matches(".tui-titlebar__pane-action") ? "Main Detail · " : "";
      onStatus(`Titlebar · ${scope}${target.dataset.action ?? "action"}`);
      return;
    }
    if (target.matches(".tui-primary-navigation-item")) {
      const container = target.closest(".tui-primary-navigation-items");
      const allItems = container ? [...container.querySelectorAll(".tui-primary-navigation-item")] : [target];
      const isSingleAction = container?.dataset.count === "1" || container?.dataset.actionMode === "open-window" || allItems.length === 1;
      if (isSingleAction) {
        if (!target.disabled) {
          target.dataset.state = "default";
          target.dataset.variant = "default";
          target.setAttribute("aria-pressed", "false");
          target.dispatchEvent(new CustomEvent("tui:primary-nav-open-window", {
            bubbles: true,
            detail: { label: target.getAttribute("aria-label") ?? "" }
          }));
          onStatus(`Primary Navigation Item · 打开新窗口（${target.getAttribute("aria-label") ?? ""}）`);
        }
        return;
      }
      allItems.forEach((item) => {
        if (!item.disabled) {
          const selected = item === target;
          item.dataset.state = selected ? "selected" : "default";
          item.dataset.variant = selected ? "selected" : "default";
          item.setAttribute("aria-pressed", String(selected));
        }
      });
      onStatus(`Primary Navigation Item · ${target.getAttribute("aria-label") ?? "已选择"}`);
      return;
    }
    if (target.matches('.tui-search [data-slot="clear"]')) {
      const search = target.closest(".tui-search");
      const input = search?.querySelector("input");
      if (input) {
        input.value = "";
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.focus();
      }
      target.hidden = true;
      onStatus("Search · 已清空");
      return;
    }
    if (target.matches('.tui-search [data-slot="advanced-search"]')) {
      onStatus("Search · 高级");
      return;
    }
    if (target.matches(".tui-snackbar .tui-snackbar__close")) {
      target.closest(".tui-snackbar")?.remove();
      onStatus("Snackbar · 已关闭");
      return;
    }
    if (target.matches(".tui-alert .tui-icon-button, .tui-toast .tui-icon-button")) {
      target.closest(".tui-alert, .tui-toast")?.remove();
      onStatus(`${id === "toast" ? "Toast" : "Alert"} · 已关闭`);
      return;
    }
    if (target.matches(".tui-chip__close")) {
      const chip = target.closest(".tui-chip");
      if (chip && chip.getAttribute("aria-disabled") !== "true" && chip.dataset.state !== "disabled") {
        const label = chip.querySelector(".tui-chip__label")?.textContent.trim() ?? "标签";
        chip.remove();
        onStatus(`Chips · 已移除 ${label}`);
      }
      return;
    }
    if (target.matches('.tui-chip[role="button"], .tui-chip[aria-pressed]')) {
      if (target.getAttribute("aria-disabled") !== "true" && target.dataset.state !== "disabled") {
        const selected = target.getAttribute("aria-pressed") !== "true" && target.dataset.state !== "selected";
        target.setAttribute("aria-pressed", String(selected));
        target.dataset.state = selected ? "selected" : "default";
        onStatus(`Chips · ${selected ? "选中" : "取消选中"}`);
      }
      return;
    }
    if (target.matches(".tui-combobox__input, .tui-combobox__trigger")) {
      const component = target.closest(".tui-combobox");
      const menu = component?.querySelector(":scope > .tui-select__menu");
      const input = component?.querySelector(".tui-combobox__input");
      if (menu && input) {
        const open = menu.hidden;
        closeMenus();
        menu.hidden = false;
        input.dataset.filterActive = "false";
        menu.querySelectorAll('[role="option"]').forEach((option) => { option.hidden = false; });
        input.setAttribute("aria-expanded", "true");
        if (target.matches(".tui-combobox__trigger")) input.focus();
        onStatus(`Combobox · ${open ? "打开" : "聚焦"}`);
      }
      return;
    }
    if (target.matches(".tui-select__trigger")) {
      const component = target.closest(".tui-select");
      const menu = component?.querySelector(":scope > .tui-select__menu");
      if (menu) {
        const open = menu.hidden;
        closeMenus();
        menu.hidden = !open;
        target.setAttribute("aria-expanded", String(open));
        if (open) menu.querySelector('[role="option"]')?.focus();
        onStatus(`${componentTitle(id, "选择控件")} · ${open ? "打开" : "收起"}`);
      }
      return;
    }
    if (target.matches('.tui-select__menu [role="option"]')) {
      const component = target.closest(".tui-select");
      const valueControl = component?.querySelector('[data-slot="value"]');
      if (valueControl instanceof HTMLInputElement) valueControl.value = target.textContent.trim();
      else valueControl?.replaceChildren(ownerDocument.createTextNode(target.textContent.trim()));
      if (valueControl instanceof HTMLInputElement) valueControl.dataset.filterActive = "false";
      component?.querySelectorAll('[role="option"]').forEach((option) => option.setAttribute("aria-selected", String(option === target)));
      closeMenus();
      onStatus(`已选择 ${target.textContent.trim()}`);
      return;
    }
    if (target.matches(".tui-disclosure__trigger")) {
      if (!toggleDisclosure(target)) return;
      const open = target.getAttribute("aria-expanded") === "true";
      onStatus(`${componentTitle(id, "披露组件")} · ${open ? "展开" : "收起"}`);
      return;
    }
    if (target.matches('.tui-tabs__list [role="tab"]')) {
      const component = target.closest(".tui-tabs");
      const tablist = target.closest('[role="tablist"]');
      tablist?.querySelectorAll('[role="tab"]').forEach((tab) => {
        const selected = tab === target;
        tab.classList.toggle("is-selected", selected);
        tab.setAttribute("aria-selected", String(selected));
      });
      syncTabsPanel(component, target, false);
      onStatus(`Tabs · ${target.textContent.trim()}`);
      return;
    }
    if (target.matches('.tui-sub-tabs__list [role="tab"]')) {
      const component = target.closest(".tui-sub-tabs");
      const isSmall = component?.dataset.size === "small";
      const tablist = target.closest('[role="tablist"]');
      tablist?.querySelectorAll('[role="tab"]').forEach((tab) => {
        const selected = tab === target;
        tab.classList.toggle("is-selected", selected);
        tab.setAttribute("aria-selected", String(selected));
        tab.setAttribute("tabindex", selected ? "0" : "-1");
        tab.setAttribute("data-typography-role", isSmall ? "body-m" : selected ? "subtitle-m" : "body-l");
      });
      syncTabsPanel(component, target, true);
      onStatus(`Sub Tabs · ${target.textContent.trim()}`);
      return;
    }
    if (target.matches(".tui-tree-view__item")) {
      const tree = target.closest(".tui-tree-view");
      const hasChildren = target.dataset.treeToggle === "true";
      if (hasChildren) {
        const open = target.getAttribute("aria-expanded") !== "true";
        target.setAttribute("aria-expanded", String(open));
        target.querySelector(".tui-tree-view__chevron")?.classList.toggle("is-expanded", open);
        const group = target.closest(".tui-tree-view__node")?.querySelector(":scope > .tui-tree-view__group");
        if (group) group.hidden = !open;
      }
      tree?.querySelectorAll('.tui-tree-view__item[aria-selected="true"]').forEach((item) => {
        item.setAttribute("aria-selected", "false");
        item.classList.remove("is-selected");
      });
      target.setAttribute("aria-selected", "true");
      target.classList.add("is-selected");
      onStatus(`Tree View · ${target.querySelector(".tui-tree-view__label")?.textContent.trim() ?? "已选择"}`);
      return;
    }
    if (target.matches(".tui-advanced-menu__trigger")) {
      const component = target.closest(".tui-advanced-menu, .tui-advanced-menubar");
      const panel = component?.querySelector(":scope > .tui-advanced-menu__panel");
      if (panel) {
        const open = panel.hidden;
        closeMenus();
        panel.hidden = !open;
        panel.classList.toggle("is-open", open);
        target.setAttribute("aria-expanded", String(open));
        onStatus(`${componentTitle(id, "菜单")} · ${open ? "打开" : "收起"}`);
      }
      return;
    }
    if (target.matches(".tui-advanced-menu__item.has-submenu")) {
      const component = target.closest(".tui-advanced-menubar");
      const submenu = target.parentElement?.querySelector(":scope > .tui-advanced-menu__submenu");
      if (component && submenu) {
        closeAdvancedSubmenus(component, submenu);
        submenu.hidden = false;
        submenu.classList.add("is-open");
        target.setAttribute("aria-expanded", "true");
        submenu.querySelector('[role="menuitem"]')?.focus();
        onStatus("Menubar · 打开子菜单");
        return;
      }
    }
    if (target.matches(".tui-search [data-scope-option]")) {
      const scope = target.closest(".tui-search__scope");
      const value = target.dataset.scopeOption ?? target.textContent.trim();
      scope?.querySelector('[data-slot="value"]')?.replaceChildren(ownerDocument.createTextNode(value));
      scope?.querySelectorAll("[data-scope-option]").forEach((option) => option.setAttribute("aria-selected", String(option === target)));
      scope?.classList.add("is-selected");
      closeMenus();
      onStatus(`Search · 范围：${value}`);
      return;
    }
    if (target.matches(".tui-advanced-menu__item")) {
      const component = target.closest(".tui-advanced-menu, .tui-advanced-menubar");
      component?.querySelector('[data-slot="value"]')?.replaceChildren(ownerDocument.createTextNode(target.textContent.trim()));
      closeMenus();
      onStatus(`已选择 ${target.textContent.trim()}`);
      return;
    }
    if (target.matches(".tui-advanced-popover > .tui-button")) {
      const component = target.closest(".tui-advanced-popover");
      const panel = component?.querySelector(":scope > .tui-advanced-popover__panel");
      if (panel) {
        const open = panel.hidden;
        closeMenus();
        panel.hidden = !open;
        target.setAttribute("aria-expanded", String(open));
        if (component) component.dataset.state = open ? "open" : "default";
        onStatus(`Popover · ${open ? "打开" : "收起"}`);
      }
      return;
    }
    if (target.matches(".tui-picker__trigger")) {
      const component = target.closest(".tui-picker");
      const panel = component?.querySelector(":scope > .tui-picker__panel");
      if (panel) {
        const open = panel.hidden;
        closeMenus();
        panel.hidden = !open;
        target.setAttribute("aria-expanded", String(open));
        if (component) component.dataset.state = open ? "open" : "default";
        onStatus(`${componentTitle(id, "选择器")} · ${open ? "打开" : "收起"}`);
      }
      return;
    }
    if (target.matches(".tui-calendar__prev, .tui-calendar__next")) {
      const calendar = target.closest(".tui-calendar");
      if (calendar) {
        const { year, month } = parseCalendarYm(calendar);
        const delta = target.matches(".tui-calendar__prev") ? -1 : 1;
        const date = new Date(year, month - 1 + delta, 1);
        renderCalendarMonthDays(calendar, date.getFullYear(), date.getMonth() + 1);
        onStatus(`Calendar · ${date.getFullYear()} 年 ${String(date.getMonth() + 1).padStart(2, "0")} 月`);
      }
      return;
    }
    if (target.matches(".tui-calendar__days button[data-day], .tui-picker__calendar button[data-day], .tui-picker__columns button[data-time-hour], .tui-picker__columns button[data-time-minute]")) {
      target.closest(".tui-calendar__days, .tui-picker__calendar, .tui-picker__columns")?.querySelectorAll("button").forEach((button) => button.classList.remove("is-selected"));
      target.classList.add("is-selected");
      const picker = target.closest(".tui-picker");
      const value = picker?.querySelector('[data-slot="value"]');
      if (value) {
        if (target.dataset.day) {
          const cal = target.closest(".tui-calendar");
          const { year, month } = cal ? parseCalendarYm(cal) : { year: 2026, month: 8 };
          value.textContent = `${year}-${String(month).padStart(2, "0")}-${target.dataset.day.padStart(2, "0")}`;
        }
        if (target.dataset.timeHour) value.textContent = `${target.dataset.timeHour}:${value.textContent.split(":")[1] ?? "30"}`;
        if (target.dataset.timeMinute) value.textContent = `${value.textContent.split(":")[0] ?? "09"}:${target.dataset.timeMinute}`;
        if (picker?.dataset) picker.dataset.state = "selected";
      }
      onStatus(`${componentTitle(id, "选择器")} · 已选择`);
      return;
    }
    if (target.matches(".tui-color-picker__tab")) {
      const picker = target.closest(".tui-color-picker");
      picker?.querySelectorAll(".tui-color-picker__tab").forEach((tab) => {
        const selected = tab === target;
        tab.classList.toggle("is-selected", selected);
        tab.setAttribute("aria-selected", String(selected));
      });
      if (picker) picker.dataset.activeTab = target.dataset.colorPickerTab ?? "color-card";
      onStatus(`ColorPicker · ${target.textContent.trim()}`);
      return;
    }
    if (target.matches(".tui-color-picker__favorite--add")) {
      const picker = target.closest(".tui-color-picker");
      const grid = picker?.querySelector(".tui-color-picker__favorites-grid");
      if (picker && grid) {
        const hex = String(picker.dataset.colorValue ?? picker.querySelector("[data-color-picker-hex]")?.value ?? "FA2A2F")
          .replace(/^#/, "").toUpperCase().replace(/[^0-9A-F]/g, "").slice(0, 6).padEnd(6, "0");
        const existing = [...grid.querySelectorAll(".tui-color-picker__favorite:not(.tui-color-picker__favorite--add)")].find((btn) => btn.dataset.colorValue?.toUpperCase() === hex);
        if (!existing) {
          const btn = ownerDocument.createElement("button");
          btn.type = "button";
          btn.className = "tui-color-picker__favorite";
          btn.dataset.colorValue = hex;
          btn.setAttribute("aria-label", `收藏色 ${hex}`);
          btn.style.setProperty("--tui-color-picker-swatch", `#${hex}`);
          btn.style.background = `#${hex}`;
          target.insertAdjacentElement("afterend", btn);
        }
        onStatus(`ColorPicker · 已收藏 #${hex}`);
      }
      return;
    }
    if (target.matches(".tui-color-picker__favorite:not(.tui-color-picker__favorite--add)")) {
      const picker = target.closest(".tui-color-picker");
      const hex = String(target.dataset.colorValue ?? "").replace(/^#/, "").toUpperCase().replace(/[^0-9A-F]/g, "").slice(0, 6);
      const normalized = hex.padEnd(6, "0");
      const input = picker?.querySelector("[data-color-picker-hex]");
      if (input) input.value = normalized;
      if (picker) {
        picker.dataset.colorValue = normalized;
        picker.style.setProperty("--tui-color-picker-color", `#${normalized}`);
      }
      onStatus(`ColorPicker · #${normalized}`);
      return;
    }
    if (target.matches(".tui-color-picker__eyedropper")) {
      onStatus("ColorPicker · 吸取颜色");
      return;
    }
    if (target.matches(".tui-dialog__form input")) {
      onStatus(`${componentTitle(id, "表单")} · 已编辑`);
      return;
    }
    if (target.matches(".tui-checkbox input, .tui-switch input, .tui-radio input, .tui-radio-group input")) {
      const choiceOwner = target.closest(".tui-checkbox, .tui-switch, .tui-radio, .tui-radio-group");
      if (choiceOwner && target.type !== "radio") choiceOwner.dataset.state = target.checked ? "selected" : "default";
      onStatus(`${componentTitle(id, "选择控件")} · ${target.checked ? "选中" : "取消"}`);
      return;
    }
    if (target.matches(".tui-generated__control")) {
      const component = target.closest(".tui-generated--menu, .tui-generated--picker");
      const panel = component?.querySelector(":scope > .tui-generated__menu, :scope > .tui-generated__panel");
      if (panel) {
        const open = panel.hidden;
        closeMenus();
        panel.hidden = !open;
        panel.classList.toggle("is-open", open);
        target.setAttribute("aria-expanded", String(open));
        onStatus(`${componentTitle(id, "组件")} · ${open ? "打开" : "收起"}`);
      }
      return;
    }
    if (target.matches(".tui-generated__disclosure")) {
      const content = target.parentElement?.querySelector(":scope > .tui-generated__disclosure-content");
      const open = target.getAttribute("aria-expanded") !== "true";
      target.setAttribute("aria-expanded", String(open));
      target.dataset.state = open ? "open" : "default";
      target.dataset.variant = open ? "open" : "default";
      if (content) content.hidden = !open;
      onStatus(`${componentTitle(id, "披露组件")} · ${open ? "展开" : "收起"}`);
      return;
    }
    if (target.matches(".tui-generated__tab")) {
      const tablist = target.closest('[role="tablist"]');
      tablist?.querySelectorAll('[role="tab"]').forEach((tab) => {
        const selected = tab === target;
        tab.classList.toggle("is-selected", selected);
        tab.setAttribute("aria-selected", String(selected));
      });
      onStatus(`Tabs · ${target.textContent.trim()}`);
      return;
    }
    if (target.matches('.tui-generated__menu [role="menuitem"]')) {
      const component = target.closest(".tui-generated--menu");
      const value = component?.querySelector('[data-slot="value"]');
      if (value) value.textContent = target.textContent.trim();
      closeMenus();
      onStatus(`已选择 ${target.textContent.trim()}`);
      return;
    }
    if (target.matches(".tui-segmented-button__item")) {
      const component = target.closest(".tui-segmented-button");
      component?.querySelectorAll(".tui-segmented-button__item").forEach((item) => {
        const selected = item === target;
        item.classList.toggle("is-selected", selected);
        item.setAttribute("aria-pressed", String(selected));
      });
      onStatus(`Segmented Button · ${target.textContent.trim()}`);
      return;
    }
    if (target.matches(".tui-number-selector__step")) {
      const component = target.closest(".tui-number-selector");
      const input = component?.querySelector('input[type="number"]');
      if (input) {
        const step = Number(input.step || 1);
        const min = Number.isFinite(Number(input.min)) ? Number(input.min) : -Infinity;
        const max = Number.isFinite(Number(input.max)) ? Number(input.max) : Infinity;
        const next = Math.min(max, Math.max(min, Number(input.value || 0) + (target.dataset.direction === "increment" ? step : -step)));
        input.value = String(next);
        input.dispatchEvent(new Event("input", { bubbles: true }));
      }
      return;
    }
    if (target.matches(".tui-sidebar-item")) {
      selectSidebarItem(target);
      onStatus(`Sidebar · ${target.textContent.trim()}`);
    } else if (target.matches(".tui-list-card")) {
      target.closest(".tui-list-card-group")?.querySelectorAll(".tui-list-card").forEach((item) => {
        const selected = item === target;
        item.dataset.state = selected ? "selected" : "default";
        item.setAttribute("aria-pressed", String(selected));
      });
      onStatus(`List Card · ${target.querySelector('[data-slot="title"]')?.textContent.trim() ?? "已选择"}`);
    } else if (target.matches(".tui-pagination button")) {
      const pagination = target.closest(".tui-pagination");
      const pages = [...(pagination?.querySelectorAll("button[data-page]") ?? [])];
      const numericPages = pages.filter((button) => !["prev", "next"].includes(button.dataset.page));
      const maxPage = numericPages.length ? Math.max(...numericPages.map((b) => Number(b.dataset.page) || 1)) : 1;
      const current = Number(pagination?.querySelector('[aria-current="page"]')?.dataset.page ?? 1);
      const raw = target.dataset.page;
      const next = raw === "prev" ? Math.max(1, current - 1) : raw === "next" ? Math.min(maxPage, current + 1) : Number(raw);
      pages.forEach((button) => button.removeAttribute("aria-current"));
      pagination?.querySelector(`button[data-page="${next}"]`)?.setAttribute("aria-current", "page");
      const prevBtn = pagination?.querySelector('button[data-page="prev"]');
      const nextBtn = pagination?.querySelector('button[data-page="next"]');
      if (prevBtn) prevBtn.disabled = next <= 1;
      if (nextBtn) nextBtn.disabled = next >= maxPage;
      onStatus(`Pagination · 第 ${next} 页`);
    } else if (target.matches(".tui-breadcrumb a")) {
      event.preventDefault();
      onStatus(`Breadcrumb · ${target.textContent.trim()}`);
    } else if (target.matches(".tui-button")) {
      onStatus(`${componentTitle(id, "组件")} · 已触发`);
    }
  };

  const onContextMenu = (event) => {
    const contextMenu = event.target.closest?.('.tui-advanced-menu[data-component="context-menu"], .tui-generated[data-component="context-menu"]');
    if (!contextMenu || !root.contains(contextMenu)) return;
    const panel = contextMenu.querySelector(":scope > .tui-advanced-menu__panel, :scope > .tui-generated__menu");
    if (!panel) return;
    event.preventDefault();
    closeMenus();
    panel.hidden = false;
    panel.classList.add("is-open");
    const trigger = contextMenu.querySelector(":scope > .tui-advanced-menu__trigger, :scope > .tui-generated__control");
    trigger?.setAttribute("aria-expanded", "true");
    panel.querySelector('[role="menuitem"]')?.focus();
    onStatus("Context Menu · 右键已打开");
  };

  const onKeydown = (event) => {
    if (event.key === "Escape") {
      const layer = [...root.querySelectorAll(".tui-overlay-layer:not([hidden])")].at(-1);
      if (layer) {
        event.preventDefault();
        closeOverlay(layer, "取消");
        return;
      }
    }
    const listCard = event.target.closest?.(".tui-list-card[role=button]");
    if (listCard && root.contains(listCard) && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      listCard.click();
      return;
    }
    const target = event.target.closest?.(".tui-combobox__input, .tui-select__trigger, .tui-select__menu [role=option], .tui-tabs__list [role=tab], .tui-sub-tabs__list [role=tab], .tui-tree-view__item, .tui-color-picker__tabs [role=tab], .tui-advanced-menu__trigger, .tui-advanced-menu__item[role=menuitem], .tui-picker__trigger, .tui-attachment__menu-trigger, .tui-attachment__menu [role=menuitem]");
    if (!target || !root.contains(target)) return;
    if (target.matches(".tui-combobox__input")) {
      const component = target.closest(".tui-combobox");
      const menu = component?.querySelector(":scope > .tui-select__menu");
      if (event.key === "Escape") {
        event.preventDefault();
        closeMenus();
        target.setAttribute("aria-expanded", "false");
        target.focus();
        return;
      }
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        if (menu) {
          menu.hidden = false;
          target.setAttribute("aria-expanded", "true");
          const opts = [...menu.querySelectorAll('[role="option"]:not([hidden])')];
          opts[event.key === "ArrowDown" ? 0 : Math.max(0, opts.length - 1)]?.focus();
        }
        return;
      }
      if (event.key === "Enter" && menu && !menu.hidden) {
        const option = menu.querySelector('[role="option"]:not([hidden])');
        if (option) {
          event.preventDefault();
          option.click();
        }
      }
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      closeMenus();
      (target.closest(".tui-select, .tui-advanced-menu, .tui-advanced-menubar, .tui-picker")?.querySelector(".tui-select__trigger, .tui-advanced-menu__trigger, .tui-picker__trigger") ?? target.closest(".tui-attachment")?.querySelector(".tui-attachment__menu-trigger"))?.focus();
      return;
    }
    if (target.matches(".tui-tree-view__item") && ["ArrowDown", "ArrowUp", "ArrowRight", "ArrowLeft"].includes(event.key)) {
      const items = [...target.closest(".tui-tree-view")?.querySelectorAll('.tui-tree-view__item[role="treeitem"]') ?? []];
      const index = Math.max(0, items.indexOf(target));
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        items[(index + (event.key === "ArrowDown" ? 1 : items.length - 1)) % items.length]?.focus();
      } else if (event.key === "ArrowRight" && target.getAttribute("aria-expanded") === "false") {
        event.preventDefault();
        target.click();
      } else if (event.key === "ArrowLeft" && target.getAttribute("aria-expanded") === "true") {
        event.preventDefault();
        target.click();
      }
      return;
    }
    if (target.matches('[role="tab"]') && ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"].includes(event.key)) {
      event.preventDefault();
      const tabs = [...target.closest('[role="tablist"]')?.querySelectorAll('[role="tab"]') ?? []];
      const index = Math.max(0, tabs.indexOf(target));
      const next = tabs[(index + (event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : tabs.length - 1)) % tabs.length];
      next?.focus();
      next?.click();
      return;
    }
    if (target.matches('.tui-advanced-menu__item[role="menuitem"]')) {
      const menu = target.closest(".tui-advanced-menu__panel, .tui-advanced-menu__submenu");
      const items = [...menu?.querySelectorAll(":scope > .tui-advanced-menu__item-wrap > .tui-advanced-menu__item") ?? []];
      if (event.key === "ArrowRight" && target.classList.contains("has-submenu")) {
        event.preventDefault();
        target.click();
        return;
      }
      if (event.key === "ArrowLeft" && menu?.classList.contains("tui-advanced-menu__submenu")) {
        event.preventDefault();
        const parent = menu.previousElementSibling;
        menu.hidden = true;
        menu.classList.remove("is-open");
        parent?.setAttribute("aria-expanded", "false");
        parent?.focus();
        return;
      }
      if (["ArrowDown", "ArrowUp"].includes(event.key) && items.length) {
        event.preventDefault();
        const index = Math.max(0, items.indexOf(target));
        items[(index + (event.key === "ArrowDown" ? 1 : items.length - 1)) % items.length]?.focus();
        return;
      }
    }
    if (target.matches('[role="menuitem"]') && ["ArrowDown", "ArrowUp"].includes(event.key)) {
      const items = [...target.closest(".tui-attachment__menu")?.querySelectorAll('[role="menuitem"]') ?? []];
      if (!items.length) return;
      event.preventDefault();
      const index = Math.max(0, items.indexOf(target));
      items[(index + (event.key === "ArrowDown" ? 1 : items.length - 1)) % items.length]?.focus();
      return;
    }
    if (!target.matches('[role="option"]')) return;
    const opts = [...target.closest(".tui-select__menu")?.querySelectorAll('[role="option"]') ?? []];
    if (!opts.length || !["ArrowDown", "ArrowUp"].includes(event.key)) return;
    event.preventDefault();
    const index = Math.max(0, opts.indexOf(target));
    opts[(index + (event.key === "ArrowDown" ? 1 : opts.length - 1)) % opts.length].focus();
  };

  const onChange = (event) => {
    const control = event.target.closest?.("[data-semi-axis]");
    if (!control || !root.contains(control)) return;
    const example = control.closest('[data-overlay-example="semi-modal"]');
    const layer = example?.querySelector('[data-overlay-id="semi-modal"]');
    if (!layer) return;
    layer.dataset[control.dataset.semiAxis] = control.value;
    const dialog = layer.querySelector(".tui-dialog--semi");
    if (dialog) {
      dialog.setAttribute("aria-modal", String(layer.dataset.mode === "modal"));
      dialog.dataset.variant = `${layer.dataset.size}-${layer.dataset.surface}-${layer.dataset.mode}`;
      dialog.querySelectorAll("[data-field-control]").forEach((field) => { field.dataset.surface = layer.dataset.surface; });
    }
    onStatus(`Semi-modal · ${layer.dataset.size.toUpperCase()} · ${layer.dataset.surface} · ${layer.dataset.mode}`);
  };

  const onInput = (event) => {
    const input = event.target.closest(".tui-search input, .tui-field__control input, .tui-textarea textarea, .tui-generated--field input, .tui-generated--field textarea, .tui-slider input, .tui-color-picker__track, .tui-color-picker__hex-input, .tui-combobox__input, .tui-number-selector input");
    if (!input || !root.contains(input)) return;
    const search = input.closest(".tui-search");
    const clear = search?.querySelector("[data-slot=clear]");
    if (clear) clear.hidden = !input.value;
    if (search?.dataset) {
      const scoped = Boolean(search.querySelector("[data-slot=scope-selector]"));
      const advanced = Boolean(search.querySelector("[data-slot=advanced-search]"));
      search.dataset.state = input.value ? "typing" : "focus";
      search.dataset.variant = scoped ? (advanced ? "scoped-advanced-search" : "scoped-search") : (advanced ? "advanced-search" : "default");
    }
    if (input.matches(".tui-combobox__input")) {
      const component = input.closest(".tui-combobox");
      const menu = component?.querySelector(":scope > .tui-select__menu");
      if (menu) {
        const query = input.value.trim().toLowerCase();
        menu.querySelectorAll('[role="option"]').forEach((option) => { option.hidden = query ? !option.textContent.trim().toLowerCase().includes(query) : false; });
        input.dataset.filterActive = "true";
        menu.hidden = false;
        input.setAttribute("aria-expanded", "true");
      }
      onStatus("Combobox · 输入中");
    }
    if (input.matches(".tui-number-selector input")) onStatus(`Number Selector · ${input.value}`);
    if (input.matches(".tui-slider input")) {
      const min = Number.isFinite(Number(input.min)) ? Number(input.min) : 0;
      const max = Number.isFinite(Number(input.max)) && Number(input.max) > min ? Number(input.max) : 100;
      const val = Number(input.value || 0);
      const pct = max === min ? 0 : Math.max(0, Math.min(100, ((val - min) / (max - min)) * 100));
      input.closest(".tui-slider__control")?.style.setProperty("--tui-slider-value", `${pct}%`);
      input.closest(".tui-slider")?.querySelector("output")?.replaceChildren(ownerDocument.createTextNode(input.value));
    }
    if (input.matches(".tui-color-picker__track")) {
      input.closest(".tui-color-picker__field")?.querySelector("[data-color-picker-value]")?.replaceChildren(ownerDocument.createTextNode(input.value));
      input.setAttribute("aria-valuetext", input.value);
      const picker = input.closest(".tui-color-picker");
      if (picker) {
        const h = picker.querySelector('[data-color-picker-axis="hue"]')?.value ?? 0;
        const s = picker.querySelector('[data-color-picker-axis="saturation"]')?.value ?? 360;
        const b = picker.querySelector('[data-color-picker-axis="brightness"]')?.value ?? 360;
        const hex = hsbToHex(h, s, b);
        picker.dataset.colorValue = hex;
        picker.style.setProperty("--tui-color-picker-color", `#${hex}`);
        const hexInput = picker.querySelector("[data-color-picker-hex]");
        if (hexInput) hexInput.value = hex;
        onStatus(`ColorPicker · #${hex}`);
      }
    }
    if (input.matches(".tui-color-picker__hex-input")) {
      const picker = input.closest(".tui-color-picker");
      const normalized = String(input.value ?? "").replace(/^#/, "").toUpperCase().replace(/[^0-9A-F]/g, "").slice(0, 6).padEnd(6, "0");
      input.value = normalized;
      if (picker) {
        picker.dataset.colorValue = normalized;
        picker.style.setProperty("--tui-color-picker-color", `#${normalized}`);
      }
    }
  };

  const onFocusin = (event) => {
    const input = event.target.closest?.(".tui-input input, .tui-search input, .tui-textarea textarea, .tui-combobox__input");
    if (!input || !root.contains(input) || input.disabled) return;
    const inputOwner = input.closest(".tui-input, .tui-search, .tui-textarea, .tui-combobox");
    if (!inputOwner || (inputOwner.matches(".tui-input") && inputOwner.dataset.state === "error")) return;
    inputOwner.dataset.state = inputOwner.matches(".tui-search") && input.value ? "typing" : "focus";
  };

  const onFocusout = (event) => {
    const input = event.target.closest?.(".tui-input input, .tui-search input, .tui-textarea textarea, .tui-combobox__input");
    if (!input || !root.contains(input)) return;
    const inputOwner = input.closest(".tui-input, .tui-search, .tui-textarea, .tui-combobox");
    if (!inputOwner || (inputOwner.matches(".tui-input") && inputOwner.dataset.state === "error") || input.disabled) return;
    inputOwner.dataset.state = input.value ? "filled" : "default";
  };

  const onMouseover = (event) => {
    const target = event.target.closest?.(".tui-advanced-menu__item");
    if (!target || !root.contains(target)) return;
    const component = target.closest(".tui-advanced-menubar");
    if (!component || target.closest(".tui-advanced-menu__submenu")) return;
    const submenu = target.classList.contains("has-submenu")
      ? target.parentElement?.querySelector(":scope > .tui-advanced-menu__submenu")
      : null;
    if (!submenu) {
      closeAdvancedSubmenus(component);
      return;
    }
    if (submenu.hidden === false) return;
    closeAdvancedSubmenus(component, submenu);
    submenu.hidden = false;
    submenu.classList.add("is-open");
    target.setAttribute("aria-expanded", "true");
    onStatus("Menubar · 打开子菜单");
  };

  const onMouseout = (event) => {
    const component = event.target.closest?.(".tui-advanced-menubar");
    if (!component || !root.contains(component) || (event.relatedTarget && component.contains(event.relatedTarget))) return;
    closeAdvancedSubmenus(component);
  };

  const onDocumentClick = (event) => {
    if (!root.contains(event.target)) closeMenus();
  };

  const directOverlayAbort = new AbortController();
  root.querySelectorAll("[data-overlay-trigger]").forEach((trigger) => trigger.addEventListener("click", (event) => {
    event.stopPropagation();
    openOverlay(trigger);
  }, { signal: directOverlayAbort.signal }));
  root.querySelectorAll("[data-overlay-close], [data-overlay-action]").forEach((control) => control.addEventListener("click", (event) => {
    event.stopPropagation();
    const action = control.dataset.overlayAction;
    closeOverlay(control.closest(".tui-overlay-layer"), action === "confirm" ? control.textContent.trim() : action === "cancel" ? "取消" : "关闭");
  }, { signal: directOverlayAbort.signal }));

  root.addEventListener("click", onClick);
  root.addEventListener("contextmenu", onContextMenu);
  root.addEventListener("input", onInput);
  root.addEventListener("focusin", onFocusin);
  root.addEventListener("focusout", onFocusout);
  root.addEventListener("keydown", onKeydown);
  root.addEventListener("change", onChange);
  root.addEventListener("mouseover", onMouseover);
  root.addEventListener("mouseout", onMouseout);
  ownerDocument?.addEventListener?.("click", onDocumentClick);

  const removeTitlebarOverflow = bindTitlebarOverflow(root, {
    onAction: (action) => onStatus(`Titlebar · Main Detail · ${action}`)
  });
  const removeInputTagEntry = bindInputTagEntry(root);
  const removeAssetInspector = bindCustomAssetInspector(root);

  return () => {
    delete root.dataset.interactionsBound;
    root.removeEventListener("click", onClick);
    root.removeEventListener("contextmenu", onContextMenu);
    root.removeEventListener("input", onInput);
    root.removeEventListener("focusin", onFocusin);
    root.removeEventListener("focusout", onFocusout);
    root.removeEventListener("keydown", onKeydown);
    root.removeEventListener("change", onChange);
    root.removeEventListener("mouseover", onMouseover);
    root.removeEventListener("mouseout", onMouseout);
    ownerDocument?.removeEventListener?.("click", onDocumentClick);
    removeTitlebarOverflow();
    removeInputTagEntry();
    removeAssetInspector();
    directOverlayAbort.abort();
  };
};
