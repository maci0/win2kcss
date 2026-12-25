/** The bar between two panes. */
import { track } from "./pointer.js";

/** Pixels that stay of either pane. */
const MIN = 40;

/**
 * Lets a `.win2k-splitter` in `.win2k-panes` size the pane before it, by
 * dragging or with the arrow keys; Home and End go to the limits, and Escape
 * undoes a drag. Fires `win2k:resize` on the bar, with the width of the pane as
 * `detail.width`.
 * @param {HTMLElement} bar @param {{ signal?: AbortSignal }} [options]
 */
export function splitter(bar, { signal } = {}) {
  const pane = bar.previousElementSibling;
  const box = bar.parentElement;
  if (!(pane instanceof HTMLElement) || !box) return;

  const width = () => pane.getBoundingClientRect().width;
  const report = () => bar.setAttribute("aria-valuenow", String(Math.round((100 * width()) / box.clientWidth) || 0));
  /** @param {number} next */
  const set = (next) => {
    pane.style.width = `${Math.max(MIN, Math.min(next, box.clientWidth - bar.offsetWidth - MIN))}px`;
    report();
  };
  const done = () =>
    bar.dispatchEvent(new CustomEvent("win2k:resize", { bubbles: true, detail: { width: Math.round(width()) } }));

  bar.tabIndex = 0;
  bar.setAttribute("role", "separator");
  bar.setAttribute("aria-orientation", "vertical");
  if (!bar.hasAttribute("aria-label")) bar.setAttribute("aria-label", "Resize panes");
  report();
  bar.addEventListener(
    "pointerdown",
    (event) => {
      if (event.button !== 0) return;
      const [start, before] = [width(), pane.style.width];
      track(
        bar,
        event,
        (dx) => set(start + dx),
        (keep) => {
          if (keep) return done();
          pane.style.width = before;
          report();
        },
      );
    },
    { signal },
  );
  bar.addEventListener(
    "keydown",
    (event) => {
      const step = event.ctrlKey ? 1 : 10;
      const next = { ArrowLeft: width() - step, ArrowRight: width() + step, Home: 0, End: box.clientWidth }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      set(next);
      done();
    },
    { signal },
  );
}
