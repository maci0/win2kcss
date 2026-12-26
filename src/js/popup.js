/** Lists and calendars that drop from a field. Not part of the API. */

/** Space below a field that is enough for a popup not measured yet. */
const ROOM = 170;

/**
 * Keeps an open `popover` below a field, or above it where that has more room.
 * @param {HTMLElement} popup @param {HTMLElement} field
 * @param {object} options
 * @param {AbortSignal} [options.signal]
 * @param {number} [options.indent] Pixels from the left edge of the field.
 */
export function dropFrom(popup, field, { signal, indent = 0 }) {
  const place = () => {
    const box = field.getBoundingClientRect();
    const { clientWidth, clientHeight } = document.documentElement;
    const below = clientHeight - box.bottom;
    const up = below < (popup.offsetHeight || ROOM) && box.top > below;
    const left = Math.max(0, Math.min(box.left + indent, clientWidth - popup.offsetWidth));
    popup.style.left = `${left}px`;
    popup.style.top = up ? "auto" : `${box.bottom}px`;
    popup.style.bottom = up ? `${clientHeight - box.top}px` : "auto";
  };
  const follow = () => popup.matches(":popover-open") && place();
  popup.addEventListener("beforetoggle", (event) => event.newState === "open" && place(), { signal });
  popup.addEventListener("toggle", follow, { signal }); // now with its real size
  window.addEventListener("scroll", follow, { signal, capture: true, passive: true });
  window.addEventListener("resize", follow, { signal });
}
