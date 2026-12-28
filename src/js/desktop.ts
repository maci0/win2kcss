/**
 * A window manager for the `.win2k-window` elements in a `.win2k-desktop`:
 * stacking, title bar buttons, the system menu and the taskbar.
 */
import { closest, el, emit } from "./dom.js";
import { contextMenu, createMenu } from "./menu.js";
import { clamp, draggable, isMaximized, moveWithKeys, resizable, toggleMaximize, zoomTitle } from "./window.js";

export interface DesktopOptions {
  /** Removes every listener, taskbar button and system menu. */
  signal?: AbortSignal;
  /** A `.win2k-tasks` box that gets one button per window. */
  tasks?: HTMLElement | null;
  /** Drag a dotted frame instead of the window. */
  outline?: boolean | (() => boolean);
}

const titleBar = (win: HTMLElement) => win.querySelector(":scope > .win2k-titlebar");
const inTitle = (win: HTMLElement, selector: string) => titleBar(win)?.querySelector(selector) ?? null;

/** Width of a minimized window in a `.win2k-mdi`. */
const BAR = 160;

/**
 * Manages child `.win2k-window` elements of `root`: dragging, stacking, sizing
 * (when a maximize button exists), and `win2k-inactive` on background windows,
 * or on all of them after a click on `root` itself.
 *
 * Fires `win2k:open` on show and cancelable `win2k:close` before hide. Title
 * bars animate to/from taskbar buttons over `--win2k-zoom`. Optional `data-icon`
 * and `data-title` customize the taskbar button.
 *
 * In a `.win2k-mdi`, minimized windows stay as title bars at the bottom.
 */
export function desktop(root: HTMLElement, { signal, tasks, outline }: DesktopOptions = {}) {
  if (signal?.aborted) {
    const noop = () => {};
    return { open: noop, close: noop, minimize: noop, raise: noop, adopt: noop, windows: () => [] as HTMLElement[] };
  }
  /** Bottom to top. */
  const stack: HTMLElement[] = [];
  const buttons: Map<HTMLElement, HTMLButtonElement> = new Map();
  const minimized: WeakSet<HTMLElement> = new WeakSet();

  /** Minimized MDI title bars with prior inline style, slot index, and toggled button. */
  const bars: Map<HTMLElement, { css: string; slot: number; button: Element | null }> = new Map();
  const keepsBars = root.matches(".win2k-mdi");

  const visible = () => stack.filter((win) => !win.hidden);
  /** No window is active while the desktop itself has the pointer or the focus. */
  let idle = false;

  /** Minimizes a window to the first free bottom MDI slot, or restores it. */
  const setBar = (win: HTMLElement, on: boolean) => {
    const button = on ? inTitle(win, ".win2k-minimize") : (bars.get(win)?.button ?? inTitle(win, ".win2k-restore"));
    if (on) {
      const taken = [...bars.values()].map(({ slot }) => slot);
      const slot = Array.from({ length: taken.length + 1 }, (_, i) => i).find((i) => !taken.includes(i)) ?? 0;
      const row = Math.max(1, Math.floor(root.clientWidth / BAR));
      bars.set(win, { css: win.style.cssText, slot, button });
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
    const top = idle ? undefined : visible().at(-1);
    stack.forEach((win, i) => {
      win.style.zIndex = String(i + 1);
      win.classList.toggle("win2k-inactive", win !== top);
      const button = buttons.get(win);
      if (!button) return;
      button.hidden = win.hidden && !minimized.has(win);
      button.setAttribute("aria-pressed", String(win === top));
    });
    tasks?.style.setProperty("--_n", String([...buttons.values()].filter((button) => !button.hidden).length));
  };

  const raise = (win: HTMLElement) => {
    const i = stack.indexOf(win);
    if (i < 0 || (i === stack.length - 1 && !win.classList.contains("win2k-inactive"))) return;
    idle = false;
    stack.push(...stack.splice(i, 1));
    paint();
  };

  /** Shows a window on top and moves focus to it. */
  const open = (win: HTMLElement) => {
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
    if (shown) emit(win, "open");
  };

  const hide = (win: HTMLElement) => {
    const hadFocus = win.contains(document.activeElement);
    win.hidden = true;
    paint();
    if (hadFocus) visible().at(-1)?.focus({ preventScroll: true });
  };

  /** Hides a window and keeps its taskbar button, or its title bar. */
  const minimize = (win: HTMLElement) => {
    const idx = stack.indexOf(win);
    if (idx < 0) return;
    const from = titleBar(win)?.getBoundingClientRect();
    if (keepsBars) {
      if (bars.has(win)) return;
      const hadFocus = win.contains(document.activeElement);
      setBar(win, true);
      stack.unshift(...stack.splice(idx, 1)); // The next window becomes the active one.
      paint();
      if (hadFocus) visible().at(-1)?.focus({ preventScroll: true });
    } else {
      minimized.add(win);
      hide(win);
    }
    zoomTitle(from, (keepsBars ? titleBar(win) : buttons.get(win))?.getBoundingClientRect());
  };

  /** Hides a window, unless a `win2k:close` listener prevents it. */
  const close = (win: HTMLElement) => {
    if (!emit(win, "close", undefined, true)) return;
    if (bars.has(win)) setBar(win, false);
    minimized.delete(win);
    hide(win);
  };

  const maximize = (win: HTMLElement) => {
    if (bars.has(win) || win.hidden) open(win);
    toggleMaximize(win, true);
  };

  /** Restore, Move, Size and the rest: the way to do it all without dragging. */
  const systemMenu = (win: HTMLElement) => {
    const sizes = inTitle(win, ":is(.win2k-maximize, .win2k-restore)") !== null;
    const menu = createMenu([
      {
        label: "&Restore",
        action: () => (bars.has(win) || minimized.has(win) ? open(win) : toggleMaximize(win, false)),
      },
      { label: "&Move", action: () => void moveWithKeys(win, "move", { outline, signal }) },
      { label: "&Size", action: () => void moveWithKeys(win, "size", { outline, signal }) },
      { label: "Mi&nimize", action: () => minimize(win) },
      { label: "Ma&ximize", action: () => maximize(win) },
      "-",
      { label: "&Close", action: () => close(win) },
    ]);
    menu.setAttribute("aria-label", "System");
    const items = [...menu.querySelectorAll(".win2k-menu-item")];
    const update = () => {
      const min = bars.has(win) || minimized.has(win);
      const max = isMaximized(win) && !min;
      const off = [
        !max && !min,
        max || win.hidden,
        max || min || win.hidden || !sizes,
        min || !inTitle(win, ".win2k-minimize"),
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

  const taskButton = (win: HTMLElement) => {
    const label = win.dataset.title ?? inTitle(win, ".win2k-titlebar-text")?.textContent ?? "";
    const button = el(
      "button",
      { type: "button", class: "win2k-button win2k-task", title: label },
      win.dataset.icon ? el("img", { src: win.dataset.icon, alt: "" }) : false,
      el("span", { text: label }),
    );
    button.addEventListener("click", () => {
      if (!win.hidden && !win.classList.contains("win2k-inactive")) minimize(win);
      else open(win);
    });
    signal?.addEventListener("abort", () => button.remove());
    return button;
  };

  /** Starts managing a window that was added later. */
  const adopt = (win: HTMLElement) => {
    if (stack.includes(win)) return;
    stack.push(win);
    win.tabIndex = -1;
    if (!win.hasAttribute("role")) win.setAttribute("role", "region");
    draggable(win, { signal, outline });
    if (inTitle(win, ":is(.win2k-maximize, .win2k-restore)")) resizable(win, { signal, outline });
    win.addEventListener("pointerdown", () => raise(win), { signal, capture: true });
    win.addEventListener("focusin", () => raise(win), { signal });
    win.addEventListener(
      "click",
      (event) => {
        const button = closest(event, ".win2k-titlebar-btn");
        if (!button || button.closest(".win2k-window") !== win) return;
        if (button.matches(".win2k-close")) close(win);
        else if (bars.has(win)) button === bars.get(win)?.button ? open(win) : maximize(win);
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

  for (const win of root.querySelectorAll(":scope > .win2k-window:not(dialog)")) adopt(win as HTMLElement);
  const leave = (event: Event) => {
    if (idle || closest(event, ".win2k-window")) return;
    idle = true;
    paint();
  };
  root.addEventListener("pointerdown", leave, { signal });
  root.addEventListener("focusin", leave, { signal });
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

/** Keeps the time of day in an element, in the reader's own format. */
export function clock(el: HTMLElement, { signal }: { signal?: AbortSignal } = {}) {
  if (signal?.aborted) return;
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
