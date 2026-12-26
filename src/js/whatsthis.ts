/** "What's This?" context help for the title bar's `?` button and Shift+F1. */
import { closest, el, emit, idOf } from "./dom.js";

/**
 * Wires the `.win2k-help` title bar button and `Shift+F1` inside `win`.
 * Clicking `?` enters help mode (`aria-pressed="true"` on the button); the next
 * click or Enter on a control shows its `data-help` (or `data-tooltip`) text in a
 * `.win2k-whatsthis` box. Click anywhere or press Escape to dismiss.
 *
 * Emits `win2k:open` and `win2k:close` on the inspected element.
 */
export function whatsThis(win: HTMLElement, { signal }: { signal?: AbortSignal } = {}) {
  const button = win.querySelector(":scope > .win2k-titlebar .win2k-help") as HTMLButtonElement | null;
  if (!button || signal?.aborted) return;

  const box = el("div", { class: "win2k-whatsthis", role: "tooltip", "aria-live": "polite", hidden: true });
  const boxId = idOf(box);
  let armed = false;
  let shownFor: Element | null = null;
  let blockTimer = 0;

  const dismiss = () => {
    if (box.hidden) return;
    box.hidden = true;
    const prev = shownFor;
    shownFor = null;
    if (prev) {
      const rest = (prev.getAttribute("aria-describedby") ?? "").split(/\s+/).filter((id) => id && id !== boxId);
      if (rest.length) prev.setAttribute("aria-describedby", rest.join(" "));
      else prev.removeAttribute("aria-describedby");
      emit(prev, "close", { box });
    }
  };

  const setArmed = (on: boolean) => {
    armed = on;
    button.setAttribute("aria-pressed", String(on));
  };

  const showFor = (target: Element, x: number, y: number) => {
    const found = target.closest("[data-help], [data-tooltip]");
    const owner = found && win.contains(found) ? found : null;
    const text =
      owner?.getAttribute("data-help") ??
      owner?.getAttribute("data-tooltip") ??
      "No help topic is associated with this item.";
    setArmed(false);
    dismiss();
    box.textContent = text;
    (win.closest("dialog") ?? document.body).append(box);
    box.hidden = false;
    const { clientWidth, clientHeight } = document.documentElement;
    const left = Math.max(4, Math.min(x + 8, clientWidth - box.offsetWidth - 4));
    const top = y + 18 + box.offsetHeight > clientHeight ? Math.max(4, y - box.offsetHeight - 6) : Math.max(4, y + 18);
    box.style.left = `${left}px`;
    box.style.top = `${top}px`;
    shownFor = owner ?? target;
    const ids = (shownFor.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(Boolean);
    if (!ids.includes(boxId)) ids.push(boxId);
    shownFor.setAttribute("aria-describedby", ids.join(" "));
    emit(shownFor, "open", { box, text });
  };

  button.setAttribute("aria-pressed", "false");
  button.addEventListener(
    "click",
    (event) => {
      event.stopPropagation();
      dismiss();
      setArmed(!armed);
    },
    { signal },
  );

  let blockClick = false;
  const clearBlock = () => {
    clearTimeout(blockTimer);
    blockTimer = window.setTimeout(() => {
      blockClick = false;
    }, 0);
  };
  // Capture clicks while armed or while a note is showing.
  document.addEventListener(
    "pointerdown",
    (event) => {
      if (!box.hidden) {
        dismiss();
        return;
      }
      if (!armed) return;
      if (event.target instanceof Node && button.contains(event.target)) return;
      if (event.button !== 0) {
        setArmed(false);
        return;
      }
      blockClick = true;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (event.target instanceof Element && win.contains(event.target)) {
        showFor(event.target, event.clientX, event.clientY);
      } else {
        setArmed(false);
      }
    },
    { signal, capture: true },
  );
  document.addEventListener("pointerup", clearBlock, { signal, capture: true });
  document.addEventListener("pointercancel", clearBlock, { signal, capture: true });
  document.addEventListener(
    "click",
    (event) => {
      if (!blockClick) return;
      blockClick = false;
      clearTimeout(blockTimer);
      event.preventDefault();
      event.stopImmediatePropagation();
    },
    { signal, capture: true },
  );

  document.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Escape") {
        if (!box.hidden) {
          event.preventDefault();
          event.stopImmediatePropagation();
          dismiss();
        } else if (armed) {
          event.preventDefault();
          event.stopImmediatePropagation();
          setArmed(false);
          button.focus();
        }
        return;
      }
      if (event.key === "F1" && event.shiftKey && win.contains(document.activeElement)) {
        event.preventDefault();
        const active = document.activeElement;
        if (active instanceof Element && active !== button) {
          const rect = active.getBoundingClientRect();
          showFor(active, rect.left, rect.bottom);
        } else {
          setArmed(true);
        }
      } else if (armed && (event.key === "Enter" || event.key === " ") && win.contains(document.activeElement)) {
        const active = document.activeElement;
        if (active instanceof Element && active !== button && !closest(event, ".win2k-help")) {
          event.preventDefault();
          event.stopImmediatePropagation();
          const rect = active.getBoundingClientRect();
          showFor(active, rect.left, rect.bottom);
        }
      }
    },
    { signal, capture: true },
  );

  signal?.addEventListener("abort", () => {
    clearTimeout(blockTimer);
    setArmed(false);
    dismiss();
    box.remove();
  });
}
