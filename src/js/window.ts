/**
 * Moving, sizing, and maximizing `.win2k-window` elements.
 *
 * Writes `left`/`top`/`width`/`height` via CSSOM (safe under `style-src 'self'`).
 * Windows move within their offset parent, or the viewport when fixed or modal.
 */
import { closest, el, emit } from "./dom.js";
import { track } from "./drag.js";

export type Rect = { left: number; top: number; width: number; height: number };
export interface DragOptions {
  /** Removes added listeners. */
  signal?: AbortSignal;
  /** Drag a dotted frame and move the window on release (like disabling "Show window contents while dragging"); functions are called per drag. */
  outline?: boolean | (() => boolean);
}

/** SM_CXMINTRACK and SM_CYMINTRACK: the smallest size Windows lets you drag to. */
const MIN_WIDTH = 112;
const MIN_HEIGHT = 27;

/** Pixels of title bar that stay reachable at the sides. */
const KEEP = 48;

const EDGES = ["n", "s", "e", "w", "nw", "ne", "sw", "se"];

/** Where a window was before it was maximized. */
const normal: WeakMap<HTMLElement, string> = new WeakMap();

const titlebar = (win: HTMLElement) => win.querySelector(":scope > .win2k-titlebar") as HTMLElement | null;

/** The area a window lives in, in the coordinates `left` and `top` use. For tile.js. */
export function area(win: HTMLElement) {
  const parent = win.offsetParent;
  const page = document.documentElement;
  if (!parent || getComputedStyle(win).position === "fixed") {
    return { x: 0, y: 0, width: page.clientWidth, height: window.innerHeight };
  }
  // offsetParent also names a body that positions nothing.
  if (parent === document.body && getComputedStyle(parent).position === "static") {
    return { x: -window.scrollX, y: -window.scrollY, width: page.clientWidth, height: page.scrollHeight };
  }
  const box = parent.getBoundingClientRect();
  return {
    x: box.left + parent.clientLeft - parent.scrollLeft,
    y: box.top + parent.clientTop - parent.scrollTop,
    width: parent.clientWidth,
    height: parent.clientHeight,
  };
}

function rectOf(win: HTMLElement): Rect {
  const box = win.getBoundingClientRect();
  const { x, y } = area(win);
  return { left: box.left - x, top: box.top - y, width: box.width, height: box.height };
}

/** For tile.js. */
export function place(win: HTMLElement, rect: Partial<Rect>) {
  const { style } = win;
  // Centered dialogs have auto margins and opposite insets that fight left/top.
  style.margin = "0";
  style.right = "auto";
  style.bottom = "auto";
  for (const [name, value] of Object.entries(rect)) style.setProperty(name, `${Math.round(value)}px`);
}

/** The nearest position that keeps the title bar in reach. */
function reachable(
  win: HTMLElement,
  left: number,
  top: number,
  bounds = area(win),
  width = win.offsetWidth,
  bar = titlebar(win)?.offsetHeight ?? 18,
) {
  return {
    left: Math.min(Math.max(left, KEEP - width), bounds.width - KEEP),
    top: Math.min(Math.max(top, 0), Math.max(0, bounds.height - bar)),
  };
}

/** Brings a window back inside its area, for when the area shrank. */
export function clamp(win: HTMLElement) {
  if (isMaximized(win) || win.hidden) return;
  const { left, top } = rectOf(win);
  place(win, reachable(win, left, top));
}

/** The dotted frame of an outline drag, over everything the window is over. */
function frameOf(win: HTMLElement) {
  const frame = el("div", { class: "win2k-drag-frame" });
  frame.style.position = getComputedStyle(win).position;
  if (win.matches(":modal")) {
    frame.popover = "manual";
    document.body.append(frame);
    frame.showPopover();
  } else win.after(frame);
  return frame;
}

/**
 * Applies a move or resize to the window or an outline frame until committed or
 * cancelled; committing emits `name`.
 */
function change(win: HTMLElement, name: "move" | "resize", outline: DragOptions["outline"]) {
  const before = win.style.cssText;
  const start = rectOf(win);
  const framed = typeof outline === "function" ? outline() : outline;
  let frame: HTMLElement | undefined;
  let rect: Partial<Rect> | undefined;
  return {
    start,
    current: () => ({ ...start, ...rect }),
    show(next: Partial<Rect>) {
      rect = next;
      if (framed) {
        frame ??= frameOf(win);
        place(frame, { ...start, ...rect });
      } else place(win, rect);
    },
    end(keep: boolean) {
      frame?.remove();
      if (!rect) return;
      if (!keep) {
        const z = win.style.zIndex;
        win.style.cssText = before;
        if (z) win.style.zIndex = z;
      } else {
        place(win, rect);
        emit(win, name);
      }
    },
  };
}

/**
 * Lets the title bar move the window, and a double click on it maximize. Escape
 * puts the window back. Fires `win2k:move` when it has moved.
 */
export function draggable(win: HTMLElement, { signal, outline }: DragOptions = {}) {
  const bar = titlebar(win);
  if (!bar || signal?.aborted) return;
  // A finger on the title bar drags the window; elsewhere it scrolls the page.
  bar.style.touchAction = "none";
  signal?.addEventListener("abort", () => bar.style.removeProperty("touch-action"));
  bar.addEventListener(
    "pointerdown",
    (event) => {
      if (event.button !== 0 || (isMaximized(win) && !win.classList.contains("win2k-minimized")) || onButton(event)) {
        return;
      }
      const { start, show, end } = change(win, "move", outline);
      const bounds = area(win);
      const width = win.offsetWidth;
      const barH = bar.offsetHeight || 18;
      track(
        bar,
        event,
        (dx, dy) => show(reachable(win, start.left + dx, start.top + dy, bounds, width, barH)),
        end,
        signal,
      );
    },
    { signal },
  );
  bar.addEventListener(
    "dblclick",
    (event) => {
      if (!onButton(event) && win.querySelector(":scope > .win2k-titlebar :is(.win2k-maximize, .win2k-restore)")) {
        toggleMaximize(win);
      }
    },
    { signal },
  );
}

const onButton = (event: Event) => closest(event, "button, input, select, a") !== null;

/**
 * Adds the eight sizing handles. Escape puts the size back. Fires
 * `win2k:resize` when a drag has changed it.
 */
export function resizable(win: HTMLElement, { signal, outline }: DragOptions = {}) {
  if (signal?.aborted) return;
  const handles = EDGES.map((edge) => {
    const handle = el("div", { class: "win2k-resize", "data-edge": edge });
    handle.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 || isMaximized(win)) return;
      const { start, show, end } = change(win, "resize", outline);
      track(handle, event, (dx, dy) => show(sized(start, edge, dx, dy)), end, signal);
    });
    return handle;
  });
  win.append(...handles);
  signal?.addEventListener("abort", () => {
    for (const handle of handles) handle.remove();
  });
}

/** `start` with one edge or corner moved. */
function sized(start: Rect, edge: string, dx: number, dy: number) {
  const rect = { ...start };
  if (edge.includes("e")) rect.width = Math.max(MIN_WIDTH, start.width + dx);
  if (edge.includes("s")) rect.height = Math.max(MIN_HEIGHT, start.height + dy);
  if (edge.includes("w")) {
    rect.width = Math.max(MIN_WIDTH, start.width - dx);
    rect.left = start.left + start.width - rect.width;
  }
  if (edge.includes("n")) {
    const height = Math.min(start.height - dy, start.top + start.height);
    rect.height = Math.max(MIN_HEIGHT, height);
    rect.top = start.top + start.height - rect.height;
  }
  return rect;
}

/**
 * Animates a flying title bar between viewport rects (minimize, restore, maximize).
 * Duration comes from `--win2k-zoom`; `0s` or `prefers-reduced-motion` disables it.
 */
export function zoomTitle(from: DOMRect | undefined, to: DOMRect | undefined) {
  if (!from?.width || !to?.width) return;
  const bar = el("div", { class: "win2k-zoom" });
  document.body.append(bar);
  // Duration in seconds, regardless of CSS unit.
  const duration = Number.parseFloat(getComputedStyle(bar).animationDuration) * 1000;
  if (!duration) return bar.remove();
  const frames = [from, to].map(({ left, top, width }) => ({
    left: `${left}px`,
    top: `${top}px`,
    width: `${width}px`,
  }));
  bar.animate(frames, { duration, easing: "steps(10, end)" }).onfinish = () => bar.remove();
}

/** Whether the window fills its area. */
export function isMaximized(win: HTMLElement) {
  return normal.has(win);
}

/**
 * Fills the area with the window, or puts it back. The maximize button changes
 * its glyph and its `aria-label` with the state. Fires `win2k:resize`.
 */
export function toggleMaximize(win: HTMLElement, on: boolean = !isMaximized(win)) {
  if (on === isMaximized(win)) return;
  const from = titlebar(win)?.getBoundingClientRect();
  if (on) {
    normal.set(win, win.style.cssText);
    // Frame overhangs edges, matching Windows.
    place(win, { left: -4, top: -4 });
    win.style.width = "calc(100% + 8px)";
    win.style.height = "calc(100% + 8px)";
    win.style.maxWidth = "none";
    win.style.maxHeight = "none";
  } else {
    const z = win.style.zIndex;
    win.style.cssText = normal.get(win) ?? "";
    if (z) win.style.zIndex = z;
    normal.delete(win);
  }
  for (const button of win.querySelectorAll(":scope > .win2k-titlebar :is(.win2k-maximize, .win2k-restore)")) {
    button.classList.toggle("win2k-maximize", !on);
    button.classList.toggle("win2k-restore", on);
    button.setAttribute("aria-label", on ? "Restore" : "Maximize");
  }
  zoomTitle(from, titlebar(win)?.getBoundingClientRect());
  emit(win, "resize");
}

/**
 * Moves or sizes a window via keyboard (system menu Move/Size): arrow keys adjust,
 * Enter commits, Escape cancels.
 * @returns A promise that settles when done.
 */
export function moveWithKeys(
  win: HTMLElement,
  mode: "move" | "size",
  { outline, signal }: DragOptions = {},
): Promise<void> {
  if (signal?.aborted) return Promise.resolve();
  return new Promise((resolve) => {
    const { current, show, end } = change(win, mode === "move" ? "move" : "resize", outline);
    const done = new AbortController();
    const finish = (keep: boolean) => {
      done.abort();
      end(keep);
      resolve();
    };
    signal?.addEventListener("abort", () => finish(false), { signal: done.signal });
    document.addEventListener(
      "keydown",
      (event) => {
        const step = event.ctrlKey ? 1 : 10;
        const dx = { ArrowLeft: -step, ArrowRight: step }[event.key] ?? 0;
        const dy = { ArrowUp: -step, ArrowDown: step }[event.key] ?? 0;
        if (dx || dy) {
          const rect = current();
          show(mode === "move" ? reachable(win, rect.left + dx, rect.top + dy) : sized(rect, "se", dx, dy));
        } else if (event.key === "Enter" || event.key === "Tab") finish(true);
        else if (event.key === "Escape") finish(false);
        else return;
        event.preventDefault();
        event.stopImmediatePropagation();
      },
      { capture: true, signal: done.signal },
    );
    document.addEventListener("pointerdown", () => finish(true), { capture: true, signal: done.signal });
  });
}
