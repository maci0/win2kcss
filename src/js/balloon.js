/** A balloon that points at something, such as an icon beside the clock. */

/**
 * Shows a `.win2k-balloon` over `anchor`, with its tail on it. It goes away
 * after `timeout` milliseconds, unless the pointer is on it, or with its close
 * button. A click elsewhere on it fires `win2k:activate` on `anchor`; when it
 * is gone, `anchor` gets `win2k:close`. It never takes the focus. Needs
 * extras.css.
 * @param {HTMLElement} anchor
 * @param {{ title?: string, text: string, timeout?: number, signal?: AbortSignal }} options
 *   A `timeout` of 0 keeps it open.
 * @returns {() => void} Closes it.
 */
export function balloon(anchor, { title, text, timeout = 10_000, signal }) {
  const gone = new AbortController();
  const el = document.createElement("div");
  const words = document.createElement("div");
  const close = document.createElement("button");
  el.className = "win2k-balloon win2k-balloon-over";
  el.popover = "manual";
  words.setAttribute("role", "status");
  close.type = "button";
  close.className = "win2k-balloon-close";
  close.setAttribute("aria-label", "Close");
  el.append(words, close);
  document.body.append(el);
  el.showPopover();
  if (title) {
    const heading = document.createElement("b");
    heading.textContent = title;
    words.append(heading, document.createElement("br"));
  }
  words.append(text);

  const place = () => {
    const at = anchor.getBoundingClientRect();
    const middle = at.left + at.width / 2;
    const left = Math.max(4, Math.min(middle - el.offsetWidth + 24, innerWidth - el.offsetWidth - 4));
    el.style.left = `${Math.round(left)}px`;
    el.style.bottom = `${Math.round(innerHeight - at.top + 14)}px`;
    el.style.setProperty("--_tail", `${Math.round(middle - left)}px`);
  };
  place();

  let timer = 0;
  const hide = () => {
    if (gone.signal.aborted) return;
    gone.abort();
    clearTimeout(timer);
    el.remove();
    anchor.dispatchEvent(new CustomEvent("win2k:close", { bubbles: true }));
  };
  const wait = () => {
    clearTimeout(timer);
    if (timeout) timer = window.setTimeout(hide, timeout);
  };
  wait();
  el.addEventListener("pointerenter", () => clearTimeout(timer));
  el.addEventListener("pointerleave", wait);
  el.addEventListener("click", (event) => {
    if (event.target !== close) anchor.dispatchEvent(new CustomEvent("win2k:activate", { bubbles: true }));
    hide();
  });
  window.addEventListener("resize", place, { signal: gone.signal });
  document.addEventListener("scroll", place, { signal: gone.signal, capture: true, passive: true });
  signal?.addEventListener("abort", hide, { signal: gone.signal });
  return hide;
}
