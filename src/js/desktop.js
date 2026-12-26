/**
 * A window manager for the `.win2k-window` elements in a `.win2k-desktop`:
 * stacking, title bar buttons, the system menu and the taskbar.
 */
import { closest, el, emit } from "./dom.js";
import { contextMenu, createMenu } from "./menu.js";
import { clamp, draggable, isMaximized, moveWithKeys, resizable, toggleMaximize, zoomTitle } from "./window.js";

/**
 * @typedef {object} DesktopOptions
 * @property {AbortSignal} [signal] Removes every listener, taskbar button and system menu.
 * @property {HTMLElement | null} [tasks] A `.win2k-tasks` box that gets one button per window.
 * @property {boolean | (() => boolean)} [outline] Drag a dotted frame instead of the window.
 */

/** @param {HTMLElement} win */
const titleBar = (win) => win.querySelector(":scope > .win2k-titlebar");
/** @param {HTMLElement} win @param {string} selector */
const inTitle = (win, selector) => titleBar(win)?.querySelector(selector) ?? null;

/** Width of a minimized window in a `.win2k-mdi`. */
const BAR = 160;

/**
 * Manages child `.win2k-window` elements of `root`: dragging, stacking, sizing
 * (when a maximize button exists), and `win2k-inactive` on background windows.
 *
 * Fires `win2k:open` on show and cancelable `win2k:close` before hide. Title
 * bars animate to/from taskbar buttons over `--win2k-zoom`. Optional `data-icon`
 * and `data-title` customize the taskbar button.
 *
 * In a `.win2k-mdi`, minimized windows stay as title bars at the bottom.
 * @param {HTMLElement} root @param {DesktopOptions} [options]
 */
export function desktop(root, { signal, tasks, outline } = {}) {
  /** Bottom to top. @type {HTMLElement[]} */
  const stack = [];
  /** @type {Map<HTMLElement, HTMLButtonElement>} */
  const buttons = new Map();
  /** @type {WeakSet<HTMLElement>} */
  const minimized = new WeakSet();

  /** Minimized windows on show as title bars, with what they were before. @type {Map<HTMLElement, { css: string, slot: number }>} */
  const bars = new Map();
  const keepsBars = root.matches(".win2k-mdi");

  const visible = () => stack.filter((win) => !win.hidden);

  /** Turns a window into a title bar in the first free place at the bottom, or back. @param {HTMLElement} win @param {boolean} on */
  const setBar = (win, on) => {
    const button = on ? inTitle(win, ".win2k-minimize") : inTitle(win, ".win2k-restore");
    if (on) {
      const taken = [...bars.values()].map(({ slot }) => slot);
      const slot = Array.from({ length: taken.length + 1 }, (_, i) => i).find((i) => !taken.includes(i)) ?? 0;
      const row = Math.max(1, Math.floor(root.clientWidth / BAR));
      bars.set(win, { css: win.style.cssText, slot });
      win.classList.add("win2k-minimized");
      win.style.cssText = `inset: auto auto 0 ${(slot % row) * BAR}px; width: ${BAR}px; height: auto`;
      win.style.bottom = `${Math.floor(slot / row) * win.offsetHeight}px`;
    } else {
      win.style.cssText = bars.get(win)?.css ?? "";
      bars.delete(win);
      win.classList.remove("win2k-minimized");
    }
    button?.classList.toggle("win2k-minimize", !on);
    button?.classList.toggle("win2k-restore", on);
    button?.setAttribute("aria-label", on ? "Restore" : "Minimize");
  };

  const paint = () => {
    const top = visible().at(-1);
    stack.forEach((win, i) => {
      win.style.zIndex = String(i + 1);
      win.classList.toggle("win2k-inactive", win !== top);
      const button = buttons.get(win);
      if (!button) return;
      button.hidden = win.hidden && !minimized.has(win);
      button.setAttribute("aria-pressed", String(win === top));
    });
  };

  /** @param {HTMLElement} win */
  const raise = (win) => {
    const i = stack.indexOf(win);
    if (i < 0 || (i === stack.length - 1 && !win.classList.contains("win2k-inactive"))) return;
    stack.push(...stack.splice(i, 1));
    paint();
  };

  /** Shows a window on top and moves focus to it. @param {HTMLElement} win */
  const open = (win) => {
    adopt(win);
    const shown = win.hidden;
    const small = bars.has(win) ? titleBar(win) : minimized.has(win) ? buttons.get(win) : undefined;
    const from = small?.getBoundingClientRect();
    if (bars.has(win)) setBar(win, false);
    minimized.delete(win);
    win.hidden = false;
    raise(win);
    paint();
    clamp(win);
    zoomTitle(from, titleBar(win)?.getBoundingClientRect());
    if (!win.contains(document.activeElement)) win.focus({ preventScroll: true });
    if (shown) emit(win, "open", undefined, true);
  };

  /** @param {HTMLElement} win */
  const hide = (win) => {
    const hadFocus = win.contains(document.activeElement);
    win.hidden = true;
    paint();
    if (hadFocus) visible().at(-1)?.focus({ preventScroll: true });
  };

  /** Hides a window and keeps its taskbar button, or its title bar. @param {HTMLElement} win */
  const minimize = (win) => {
    const from = titleBar(win)?.getBoundingClientRect();
    if (keepsBars) {
      if (bars.has(win)) return;
      const hadFocus = win.contains(document.activeElement);
      setBar(win, true);
      stack.unshift(...stack.splice(stack.indexOf(win), 1)); // The next window becomes the active one.
      paint();
      if (hadFocus) visible().at(-1)?.focus({ preventScroll: true });
    } else {
      minimized.add(win);
      hide(win);
    }
    zoomTitle(from, (keepsBars ? titleBar(win) : buttons.get(win))?.getBoundingClientRect());
  };

  /** Hides a window, unless a `win2k:close` listener prevents it. @param {HTMLElement} win */
  const close = (win) => {
    if (!emit(win, "close", undefined, true)) return;
    if (bars.has(win)) setBar(win, false);
    minimized.delete(win);
    hide(win);
  };

  /** @param {HTMLElement} win */
  const maximize = (win) => {
    if (bars.has(win)) open(win);
    toggleMaximize(win, true);
  };

  /** Restore, Move, Size and the rest: the way to do it all without dragging. @param {HTMLElement} win */
  const systemMenu = (win) => {
    const sizes = inTitle(win, ":is(.win2k-maximize, .win2k-restore)") !== null;
    const menu = createMenu([
      { label: "&Restore", action: () => (bars.has(win) ? open(win) : toggleMaximize(win, false)) },
      { label: "&Move", action: () => void moveWithKeys(win, "move", { outline }) },
      { label: "&Size", action: () => void moveWithKeys(win, "size", { outline }) },
      { label: "Mi&nimize", action: () => minimize(win) },
      { label: "Ma&ximize", action: () => maximize(win) },
      "-",
      { label: "&Close", action: () => close(win) },
    ]);
    menu.setAttribute("aria-label", "System");
    const items = [...menu.querySelectorAll(".win2k-menu-item")];
    const update = () => {
      const bar = bars.has(win);
      const max = isMaximized(win) && !bar;
      const off = [
        !max && !bar,
        max,
        max || bar || !sizes,
        bar || !inTitle(win, ".win2k-minimize"),
        max || !sizes,
        false,
      ];
      items.forEach((item, i) => {
        item.setAttribute("aria-disabled", String(off[i]));
      });
    };
    const targets = [titleBar(win), buttons.get(win)].filter((el) => el instanceof HTMLElement);
    for (const target of targets) target.addEventListener("contextmenu", update, { signal });
    contextMenu(targets, menu, { signal });
    signal?.addEventListener("abort", () => menu.remove());
  };

  /** @param {HTMLElement} win */
  const taskButton = (win) => {
    const label = win.dataset.title ?? inTitle(win, ".win2k-titlebar-text")?.textContent ?? "";
    const button = el(
      "button",
      { type: "button", class: "win2k-button win2k-task", title: label },
      win.dataset.icon ? el("img", { src: win.dataset.icon, alt: "" }) : false,
      el("span", { text: label }),
    );
    button.addEventListener("click", () => {
      if (!win.hidden && visible().at(-1) === win) minimize(win);
      else open(win);
    });
    signal?.addEventListener("abort", () => button.remove());
    return button;
  };

  /** Starts managing a window that was added later. @param {HTMLElement} win */
  const adopt = (win) => {
    if (stack.includes(win)) return;
    stack.push(win);
    win.tabIndex = -1;
    if (!win.hasAttribute("role")) win.setAttribute("role", "region");
    draggable(win, { signal, outline });
    if (inTitle(win, ".win2k-maximize")) resizable(win, { signal, outline });
    win.addEventListener("pointerdown", () => raise(win), { signal, capture: true });
    win.addEventListener("focusin", () => raise(win), { signal });
    win.addEventListener(
      "click",
      (event) => {
        const button = closest(event, ".win2k-titlebar-btn");
        if (!button || button.closest(".win2k-window") !== win) return;
        if (button.matches(".win2k-close")) close(win);
        else if (bars.has(win))
          button.matches(".win2k-maximize, .win2k-restore ~ .win2k-restore") ? maximize(win) : open(win);
        else if (button.matches(".win2k-minimize")) minimize(win);
        else if (button.matches(".win2k-maximize, .win2k-restore")) toggleMaximize(win);
      },
      { signal },
    );
    win.addEventListener(
      "dblclick",
      (event) => {
        if (!bars.has(win) || closest(event, "button")) return;
        event.stopPropagation(); // It would maximize.
        open(win);
      },
      { signal, capture: true },
    );
    if (tasks) {
      const button = taskButton(win);
      buttons.set(win, button);
      tasks.append(button);
    }
    systemMenu(win);
    paint();
  };

  for (const win of root.querySelectorAll(":scope > .win2k-window:not(dialog)"))
    adopt(/** @type {HTMLElement} */ (win));
  window.addEventListener(
    "resize",
    () => {
      for (const win of visible()) if (!bars.has(win)) clamp(win);
    },
    { signal },
  );

  return {
    open,
    close,
    minimize,
    raise,
    adopt,
    windows: () => stack.filter((win) => !win.hidden || minimized.has(win)),
  };
}

/**
 * Keeps the time of day in an element, in the reader's own format.
 * @param {HTMLElement} el @param {{ signal?: AbortSignal }} [options]
 */
export function clock(el, { signal } = {}) {
  let timer = 0;
  const tick = () => {
    const now = new Date();
    el.textContent = now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    el.title = now.toLocaleDateString([], { dateStyle: "full" });
    timer = window.setTimeout(tick, 60_000 - (now.getTime() % 60_000));
  };
  tick();
  signal?.addEventListener("abort", () => clearTimeout(timer));
}
