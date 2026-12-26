/** Expanding list rows (Add/Remove Programs style). */
import { closest, emit } from "./dom.js";

/**
 * Runs a `.win2k-expandlist`: clicking a row header or moving with ArrowUp,
 * ArrowDown, Home, or End selects and expands that row (`aria-selected="true"`),
 * collapsing all others. Controls inside the expanded body stay clickable.
 *
 * Emits bubbling `win2k:change` on `list` with `{ item }`.
 */
export function expandList(list: HTMLElement, { signal }: { signal?: AbortSignal } = {}) {
  if (signal?.aborted) return { select: () => {} };
  const items = () => [...list.querySelectorAll(":scope > .win2k-expandlist-item")] as HTMLElement[];
  const headOf = (item: HTMLElement) => item.querySelector(":scope > .win2k-expandlist-head") as HTMLElement | null;

  const select = (target: HTMLElement | undefined, focus: boolean = false) => {
    if (!target) return;
    let changed = false;
    for (const item of items()) {
      const selected = item === target;
      if (item.getAttribute("aria-selected") !== String(selected)) {
        item.setAttribute("aria-selected", String(selected));
        changed = true;
      }
      const head = headOf(item);
      if (head) {
        head.setAttribute("aria-expanded", String(selected));
        head.tabIndex = selected ? 0 : -1;
      }
    }
    if (focus) headOf(target)?.focus();
    if (changed) emit(list, "change", { item: target });
  };

  const initial = items().find((i) => i.getAttribute("aria-selected") === "true") ?? items()[0];
  items().forEach((item) => {
    const selected = item === initial;
    item.setAttribute("aria-selected", String(selected));
    const head = headOf(item);
    if (head) {
      head.setAttribute("aria-expanded", String(selected));
      head.tabIndex = selected ? 0 : -1;
    }
  });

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
