/**
 * Moving, sizing and maximizing `.win2k-window` elements.
 *
 * Geometry is written as inline left, top, width and height through the CSSOM,
 * which a `style-src 'self'` policy allows. A window moves within its offset
 * parent, or within the viewport when it is fixed or a modal dialog.
 */

/** @typedef {{ signal?: AbortSignal }} Options Aborting `signal` removes every listener the call added. */
/** @typedef {{ left: number, top: number, width: number, height: number }} Rect */

/** SM_CXMINTRACK and SM_CYMINTRACK: the smallest size Windows lets you drag to. */
const MIN_WIDTH = 112;
const MIN_HEIGHT = 27;

/** Pixels of title bar that stay reachable at the sides. */
const KEEP = 48;

const EDGES = ["n", "s", "e", "w", "nw", "ne", "sw", "se"];

/** Where a window was before it was maximized. @type {WeakMap<HTMLElement, string>} */
const normal = new WeakMap();

/** @param {HTMLElement} win */
const titlebar = (win) => /** @type {HTMLElement | null} */ (win.querySelector(":scope > .win2k-titlebar"));

/**
 * The area a window lives in, in the coordinates `left` and `top` use.
 * @param {HTMLElement} win
 */
function area(win) {
  const parent = win.offsetParent;
  if (!parent || getComputedStyle(win).position === "fixed") {
    return { x: 0, y: 0, width: document.documentElement.clientWidth, height: window.innerHeight };
  }
  const box = parent.getBoundingClientRect();
  return {
    x: box.left + parent.clientLeft - parent.scrollLeft,
    y: box.top + parent.clientTop - parent.scrollTop,
    width: parent.clientWidth,
    height: parent.clientHeight,
  };
}

/** @param {HTMLElement} win @returns {Rect} */
function rectOf(win) {
  const box = win.getBoundingClientRect();
  const { x, y } = area(win);
  return { left: box.left - x, top: box.top - y, width: box.width, height: box.height };
}

/** @param {HTMLElement} win @param {Partial<Rect>} rect */
function place(win, rect) {
  const { style } = win;
  // A centered dialog has auto margins and opposite insets, which would fight left and top.
  style.margin = "0";
  style.right = "auto";
  style.bottom = "auto";
  for (const [name, value] of Object.entries(rect)) style.setProperty(name, `${Math.round(value)}px`);
}

/** @param {HTMLElement} win @param {number} left @param {number} top */
function moveTo(win, left, top) {
  const bounds = area(win);
  const bar = titlebar(win)?.offsetHeight ?? 18;
  place(win, {
    left: Math.min(Math.max(left, KEEP - win.offsetWidth), bounds.width - KEEP),
    top: Math.min(Math.max(top, 0), Math.max(0, bounds.height - bar)),
  });
}

/** @param {HTMLElement} win @param {string} name @param {unknown} [detail] */
const emit = (win, name, detail) =>
  win.dispatchEvent(new CustomEvent(`win2k:${name}`, { bubbles: true, cancelable: true, detail }));

/**
 * Brings a window back inside its area, for when the area shrank.
 * @param {HTMLElement} win
 */
export function clamp(win) {
  if (isMaximized(win) || win.hidden) return;
  const { left, top } = rectOf(win);
  moveTo(win, left, top);
}

/**
 * Follows a pointer from `pointerdown` until it is released or cancelled.
 * @param {HTMLElement} target @param {PointerEvent} down
 * @param {(dx: number, dy: number) => void} move @param {() => void} [done]
 */
function track(target, down, move, done) {
  const ended = new AbortController();
  const options = { signal: ended.signal };
  target.setPointerCapture(down.pointerId);
  target.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerId !== down.pointerId) return;
      // The release got lost, for example over a browser dialog.
      if (event.buttons === 0) target.releasePointerCapture(event.pointerId);
      else move(event.clientX - down.clientX, event.clientY - down.clientY);
    },
    options,
  );
  target.addEventListener(
    "lostpointercapture",
    () => {
      ended.abort();
      done?.();
    },
    options,
  );
}

/**
 * Lets the title bar move the window, and a double click on it maximize.
 * Fires `win2k:move` when the drag ends.
 * @param {HTMLElement} win @param {Options} [options]
 */
export function draggable(win, { signal } = {}) {
  const bar = titlebar(win);
  if (!bar) return;
  bar.addEventListener(
    "pointerdown",
    (event) => {
      if (event.button !== 0 || isMaximized(win) || onButton(event)) return;
      const start = rectOf(win);
      track(
        bar,
        event,
        (dx, dy) => moveTo(win, start.left + dx, start.top + dy),
        () => emit(win, "move"),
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

/** @param {Event} event */
const onButton = (event) =>
  event.target instanceof Element && event.target.closest("button, input, select, a") !== null;

/**
 * Adds the eight sizing handles. Fires `win2k:resize` when a drag ends.
 * @param {HTMLElement} win @param {Options} [options]
 */
export function resizable(win, { signal } = {}) {
  const handles = EDGES.map((edge) => {
    const handle = document.createElement("div");
    handle.className = "win2k-resize";
    handle.dataset.edge = edge;
    handle.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 || isMaximized(win)) return;
      const start = rectOf(win);
      track(
        handle,
        event,
        (dx, dy) => sizeBy(win, start, edge, dx, dy),
        () => emit(win, "resize"),
      );
    });
    return handle;
  });
  win.append(...handles);
  signal?.addEventListener("abort", () => {
    for (const handle of handles) handle.remove();
  });
}

/** @param {HTMLElement} win @param {Rect} start @param {string} edge @param {number} dx @param {number} dy */
function sizeBy(win, start, edge, dx, dy) {
  /** @type {Partial<Rect>} */
  const rect = {};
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
  // Setting left or top alone would let a centered dialog jump.
  place(win, { left: start.left, top: start.top, ...rect });
}

/** @param {HTMLElement} win */
export const isMaximized = (win) => normal.has(win);

/**
 * Fills the area with the window, or puts it back. The maximize button changes
 * its glyph and its `aria-label` with the state. Fires `win2k:resize`.
 * @param {HTMLElement} win @param {boolean} [on] Leave out to switch.
 */
export function toggleMaximize(win, on = !isMaximized(win)) {
  if (on === isMaximized(win)) return;
  if (on) {
    normal.set(win, win.style.cssText);
    // The frame hangs over the edges, as it does in Windows.
    place(win, { left: -4, top: -4 });
    win.style.width = "calc(100% + 8px)";
    win.style.height = "calc(100% + 8px)";
    win.style.maxWidth = "none";
    win.style.maxHeight = "none";
  } else {
    win.style.cssText = normal.get(win) ?? "";
    normal.delete(win);
  }
  for (const button of win.querySelectorAll(":scope > .win2k-titlebar :is(.win2k-maximize, .win2k-restore)")) {
    button.classList.toggle("win2k-maximize", !on);
    button.classList.toggle("win2k-restore", on);
    button.setAttribute("aria-label", on ? "Restore" : "Maximize");
  }
  emit(win, "resize");
}

/**
 * Moves or sizes a window from the keyboard, like Move and Size in a system
 * menu: arrow keys act, Enter keeps the result, Escape puts it back.
 * @param {HTMLElement} win @param {"move" | "size"} mode
 * @returns {Promise<void>} Settles when the user is done.
 */
export function moveWithKeys(win, mode) {
  return new Promise((resolve) => {
    const before = win.style.cssText;
    const done = new AbortController();
    const finish = () => {
      done.abort();
      emit(win, mode === "move" ? "move" : "resize");
      resolve();
    };
    document.addEventListener(
      "keydown",
      (event) => {
        const step = event.ctrlKey ? 1 : 10;
        const dx = { ArrowLeft: -step, ArrowRight: step }[event.key] ?? 0;
        const dy = { ArrowUp: -step, ArrowDown: step }[event.key] ?? 0;
        if (dx || dy) {
          const rect = rectOf(win);
          if (mode === "move") moveTo(win, rect.left + dx, rect.top + dy);
          else sizeBy(win, rect, "se", dx, dy);
        } else if (event.key === "Escape") {
          win.style.cssText = before;
          finish();
        } else if (event.key === "Enter" || event.key === "Tab") {
          finish();
        } else return;
        event.preventDefault();
        event.stopImmediatePropagation();
      },
      { capture: true, signal: done.signal },
    );
    document.addEventListener("pointerdown", finish, { capture: true, signal: done.signal });
  });
}
