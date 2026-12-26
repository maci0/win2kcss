/** A balloon that points at something, such as an icon beside the clock. */
import { el, emit } from "./dom.js";

/**
 * Shows a non-focusing `.win2k-balloon` anchored over `anchor` (needs `extras.css`).
 * Dismisses after `timeout` ms (paused on hover) or via close button. Clicking
 * the body emits `win2k:activate` on `anchor`; closing emits `win2k:close`.
 * @param {HTMLElement} anchor
 * @param {{ title?: string, text: string, timeout?: number, signal?: AbortSignal }} options
 *   `timeout: 0` keeps it open.
 * @returns {() => void} A function that closes it.
 */
export function balloon(anchor, { title, text, timeout = 10_000, signal }) {
  const gone = new AbortController();
  const close = el("button", { type: "button", class: "win2k-balloon-close", "aria-label": "Close" });
  const words = el("div", { role: "status" }, title && el("b", { text: title }), title && el("br"), text);
  const box = el("div", { class: "win2k-balloon win2k-balloon-over", popover: "manual" }, words, close);
  document.body.append(box);
  box.showPopover();

  const place = () => {
    const at = anchor.getBoundingClientRect();
    const middle = at.left + at.width / 2;
    const left = Math.max(4, Math.min(middle - box.offsetWidth + 24, innerWidth - box.offsetWidth - 4));
    box.style.left = `${Math.round(left)}px`;
    box.style.bottom = `${Math.round(innerHeight - at.top + 14)}px`;
    box.style.setProperty("--_tail", `${Math.round(middle - left)}px`);
  };
  place();

  let timer = 0;
  const hide = () => {
    if (gone.signal.aborted) return;
    gone.abort();
    clearTimeout(timer);
    box.remove();
    emit(anchor, "close");
  };
  const wait = () => {
    clearTimeout(timer);
    if (timeout) timer = window.setTimeout(hide, timeout);
  };
  wait();
  box.addEventListener("pointerenter", () => clearTimeout(timer));
  box.addEventListener("pointerleave", wait);
  box.addEventListener("click", (event) => {
    if (event.target !== close) emit(anchor, "activate");
    hide();
  });
  window.addEventListener("resize", place, { signal: gone.signal });
  document.addEventListener("scroll", place, { signal: gone.signal, capture: true, passive: true });
  signal?.addEventListener("abort", hide, { signal: gone.signal });
  return hide;
}
