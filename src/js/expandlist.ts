/** Expanding list rows (Add/Remove Programs style). */
import { closest, emit } from "./dom.js";

/**
 * Runs a `.win2k-expandlist`: clicking a row header or moving with ArrowUp,
 * ArrowDown, Home, or End expands that row (`aria-expanded="true"` on the header,
 * plus `aria-selected="true"` when rows carry `role="option"` or `aria-selected`),
 * collapsing all others. Controls inside the expanded body stay clickable.
 *
 * Emits bubbling `win2k:change` on `list` with `{ item }`.
 */
export function expandList(list: HTMLElement, { signal }: { signal?: AbortSignal } = {}) {
  if (signal?.aborted) return { select: () => {} };
  const items = () => [...list.querySelectorAll(":scope > .win2k-expandlist-item")] as HTMLElement[];
  const headOf = (item: HTMLElement) => item.querySelector(":scope > .win2k-expandlist-head") as HTMLElement | null;
  const isOpen = (item: HTMLElement) =>
    item.getAttribute("aria-selected") === "true" || headOf(item)?.getAttribute("aria-expanded") === "true";
  const trackSelected = (item: HTMLElement) =>
    item.getAttribute("role") === "option" || item.hasAttribute("aria-selected");

  const apply = (item: HTMLElement, selected: boolean) => {
    const changed = isOpen(item) !== selected;
    if (trackSelected(item)) item.setAttribute("aria-selected", String(selected));
    const head = headOf(item);
    if (head) {
      head.setAttribute("aria-expanded", String(selected));
      head.tabIndex = selected ? 0 : -1;
    }
    return changed;
  };

  const select = (target: HTMLElement | undefined, focus: boolean = false) => {
    if (!target) return;
    let changed = false;
    for (const item of items()) changed = apply(item, item === target) || changed;
    if (focus) headOf(target)?.focus();
    if (changed) emit(list, "change", { item: target });
  };

  const initial = items().find(isOpen) ?? items()[0];
  for (const item of items()) apply(item, item === initial);

  list.addEventListener(
    "click",
    (event) => {
      const item = closest(event, ".win2k-expandlist-item");
      if (!(item instanceof HTMLElement) || item.parentElement !== list) return;
      if (closest(event, ".win2k-expandlist-body")) return;
      select(item);
    },
    { signal },
  );

  list.addEventListener(
    "keydown",
    (event) => {
      const head = closest(event, ".win2k-expandlist-head");
      const item = head?.parentElement;
      if (!(item instanceof HTMLElement) || item.parentElement !== list) return;
      const all = items();
      const at = all.indexOf(item);
      const to = {
        ArrowDown: Math.min(at + 1, all.length - 1),
        ArrowUp: Math.max(at - 1, 0),
        Home: 0,
        End: all.length - 1,
      }[event.key];
      if (to === undefined) return;
      event.preventDefault();
      select(all[to], true);
    },
    { signal },
  );

  return { select };
}
