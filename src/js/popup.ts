/** Lists and calendars that drop from a field. Not part of the API. */

/** Fallback height estimate below a field before first measurement. */
const ROOM = 170;

/** Keeps an open `popover` below a field, or above it where that has more room. */
export function dropFrom(
  popup: HTMLElement,
  field: HTMLElement,
  { signal, indent = 0 }: { signal?: AbortSignal /** Pixels from the left edge of the field. */; indent?: number },
) {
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
  window.addEventListener("scroll", (event) => event.target !== popup && follow(), {
    signal,
    capture: true,
    passive: true,
  });
  window.addEventListener("resize", follow, { signal });
  return place;
}
