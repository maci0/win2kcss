/** Tooltips in the style of the period, for the pointer and for the keyboard. */
import { closest, el, idOf } from "./dom.js";

const DELAY = 500;

/**
 * Displays `data-tooltip` text under `root` on hover delay or immediately on
 * keyboard focus (Escape hides) and links it as the element's accessible description.
 */
export function tooltips(root: HTMLElement = document.body, { signal }: { signal?: AbortSignal } = {}) {
  if (signal?.aborted) return;
  const tip = el("div", { class: "win2k-tooltip", role: "tooltip", hidden: true });
  const tipId = idOf(tip);
  tip.style.position = "fixed";
  tip.style.pointerEvents = "none";
  document.body.append(tip);
  let timer = 0;
  let owner: Element | null = null;

  const hide = () => {
    clearTimeout(timer);
    tip.hidden = true;
    if (owner) {
      const rest = (owner.getAttribute("aria-describedby") ?? "").split(/\s+/).filter((id) => id && id !== tipId);
      if (rest.length) owner.setAttribute("aria-describedby", rest.join(" "));
      else owner.removeAttribute("aria-describedby");
    }
    owner = null;
  };
  const show = (el: Element, x: number, y: number) => {
    hide();
    const text = el.getAttribute("data-tooltip");
    if (!el.isConnected || !text) return;
    owner = el;
    tip.textContent = text;
    (el.closest("dialog") ?? document.body).append(tip); // Above a modal dialog's page.
    tip.hidden = false;
    const ids = (el.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(Boolean);
    if (!ids.includes(tipId)) ids.push(tipId);
    el.setAttribute("aria-describedby", ids.join(" "));
    const { clientWidth, clientHeight } = document.documentElement;
    const top = y + tip.offsetHeight > clientHeight ? el.getBoundingClientRect().top - tip.offsetHeight - 2 : y;
    tip.style.left = `${Math.max(0, Math.min(x, clientWidth - tip.offsetWidth))}px`;
    tip.style.top = `${Math.max(0, top)}px`;
  };
  const target = (event: Event) => closest(event, "[data-tooltip]");

  root.addEventListener(
    "pointerover",
    (event) => {
      if (owner && !owner.isConnected) hide();
      const el = target(event);
      if (!el || el === owner || event.pointerType === "touch") return;
      hide();
      timer = window.setTimeout(() => show(el, event.clientX, event.clientY + 20), DELAY);
    },
    { signal },
  );
  root.addEventListener(
    "pointerout",
    (event) => {
      const el = target(event);
      if (el && !(event.relatedTarget instanceof Node && el.contains(event.relatedTarget))) hide();
    },
    { signal },
  );
  root.addEventListener(
    "focusin",
    (event) => {
      const el = target(event);
      if (!el?.matches(":focus-visible")) {
        if (owner) hide();
        return;
      }
      // Focus can scroll the element into view, and scrolling hides. WebKit scrolls after the callbacks of the
      // next frame, so the scroll event can come a frame later.
      const open = () => {
        if (signal?.aborted || !el.matches(":focus-visible")) return;
        const box = el.getBoundingClientRect();
        show(el, box.left, box.bottom + 2);
      };
      requestAnimationFrame(() => requestAnimationFrame(open));
    },
    { signal },
  );
  root.addEventListener("focusout", hide, { signal });
  root.addEventListener("pointerdown", hide, { signal });
  document.addEventListener("scroll", hide, { capture: true, passive: true, signal });
  document.addEventListener("keydown", (event) => event.key === "Escape" && hide(), { signal });
  signal?.addEventListener("abort", () => {
    hide();
    tip.remove();
  });
}
