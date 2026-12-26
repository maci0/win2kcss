/** A tree view with the keys of the tree in Explorer. */
import { emit } from "./dom.js";
import { typeahead } from "./list.js";

/** Width of a check box and the gap after it, in explorer.css. */
const CHECK = 16;

/**
 * Runs a `.win2k-tree` (`role="tree"`). Items are `<li role="treeitem">` with
 * `.win2k-tree-label` (branches add `aria-expanded` and `<ul role="group">`).
 *
 * Fires `win2k:change` on selection move, `win2k:toggle` on branch expand/collapse,
 * and `win2k:activate` on Enter/double-click. `<details>` trees need no script.
 *
 * Items with `aria-checked` have a check box: Space or a click on it changes the
 * attribute and fires `win2k:check`.
 */
export function tree(
  root: HTMLElement,
  {
    cascade = false,
    signal,
  }: {
    /** A check box also changes those below it, and the ones above show a gray tick (`aria-checked="mixed"`) while their items differ. */ cascade?: boolean;
    signal?: AbortSignal;
  } = {},
) {
  if (signal?.aborted) return { select: () => {}, toggle: () => {} };
  const items = () => [...root.querySelectorAll('[role="treeitem"]')] as HTMLElement[];
  const parentItem = (item: Element) => {
    const up = item.parentElement?.closest('[role="treeitem"]');
    return up instanceof HTMLElement && root.contains(up) ? up : null;
  };
  const visible = () =>
    items().filter((item) => {
      const closed = item.parentElement?.closest('[aria-expanded="false"]');
      return !closed || !root.contains(closed);
    });
  const find = typeahead();

  const select = (item: HTMLElement | null | undefined, focus: boolean = true) => {
    if (!item || !root.contains(item)) return;
    const changed = item.getAttribute("aria-selected") !== "true";
    for (const other of items()) {
      other.setAttribute("aria-selected", String(other === item));
      other.tabIndex = other === item ? 0 : -1;
    }
    if (focus) item.focus();
    if (changed) root.dispatchEvent(new CustomEvent("win2k:change", { bubbles: true, detail: { item } }));
  };

  const toggle = (item: HTMLElement, open: boolean = item.getAttribute("aria-expanded") !== "true") => {
    if (!item.hasAttribute("aria-expanded") || (item.getAttribute("aria-expanded") === "true") === open) return;
    const focus = item.contains(document.activeElement);
    item.setAttribute("aria-expanded", String(open));
    if (!open && item.querySelector('[aria-selected="true"]')) select(item, focus);
    item.dispatchEvent(new CustomEvent("win2k:toggle", { bubbles: true, detail: { open } }));
  };

  const check = (item: HTMLElement) => {
    if (item.getAttribute("aria-disabled") === "true") return;
    const checked = item.getAttribute("aria-checked") !== "true";
    item.setAttribute("aria-checked", String(checked));
    if (cascade) {
      const below = (of: Element) => [...of.querySelectorAll('[role="treeitem"][aria-checked]')];
      for (const other of below(item)) {
        if (other.getAttribute("aria-disabled") !== "true") other.setAttribute("aria-checked", String(checked));
      }
      for (let above = parentItem(item); above; above = parentItem(above)) {
        if (!above.hasAttribute("aria-checked")) continue;
        const [state, ...others] = new Set(below(above).map((other) => other.getAttribute("aria-checked")));
        above.setAttribute("aria-checked", others.length ? "mixed" : String(state));
      }
    }
    emit(item, "check", { checked });
  };

  const shown0 = visible();
  select(shown0.find((item) => item.getAttribute("aria-selected") === "true") ?? shown0[0], false);

  const hit = (event: MouseEvent): { label: Element; item: HTMLElement } | undefined => {
    const label = event.target instanceof Element ? event.target.closest(".win2k-tree-label") : null;
    const item = label?.closest('[role="treeitem"]');
    if (label && item instanceof HTMLElement && root.contains(item)) return { label, item };
  };
  root.addEventListener(
    "click",
    (event) => {
      const on = hit(event);
      if (!on) return;
      // Check/toggle boxes paint left of the label, so clicks land outside the label rect.
      const beside = event.detail > 0 ? on.label.getBoundingClientRect().left - event.clientX : 0;
      if (beside <= 0) select(on.item);
      else if (beside <= CHECK && on.item.hasAttribute("aria-checked")) check(on.item);
      else toggle(on.item);
    },
    { signal },
  );
  root.addEventListener(
    "dblclick",
    (event) => {
      const on = hit(event);
      if (!on || (event.detail > 0 && event.clientX < on.label.getBoundingClientRect().left)) return;
      toggle(on.item);
      on.item.dispatchEvent(new CustomEvent("win2k:activate", { bubbles: true }));
    },
    { signal },
  );
  root.addEventListener(
    "keydown",
    (event) => {
      const item = event.target;
      if (!(item instanceof HTMLElement) || !item.matches('[role="treeitem"]')) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const shown = visible();
      const at = shown.indexOf(item);
      const state = item.getAttribute("aria-expanded");
      const { key } = event;
      if (key === "ArrowDown") select(shown[at + 1]);
      else if (key === "ArrowUp") select(shown[at - 1]);
      else if (key === "Home") select(shown[0]);
      else if (key === "End") select(shown.at(-1));
      else if (key === "ArrowRight" && state === "false") toggle(item, true);
      else if (key === "ArrowRight" && state === "true") {
        const next = shown[at + 1];
        if (next && item.contains(next)) select(next);
      } else if (key === "ArrowLeft" && state === "true") toggle(item, false);
      else if (key === "ArrowLeft") select(parentItem(item));
      else if (key === " " && item.hasAttribute("aria-checked")) check(item);
      else if (key === "+" || key === "-") toggle(item, key === "+");
      else if (key === "*") {
        for (const branch of [item, ...item.querySelectorAll('[role="treeitem"]')]) {
          toggle(branch as HTMLElement, true);
        }
      } else if (key === "Enter") item.dispatchEvent(new CustomEvent("win2k:activate", { bubbles: true }));
      else if (key.length === 1 && key !== " ") {
        const labels = shown.map((other) => (other.querySelector(".win2k-tree-label") as HTMLElement | null) ?? other);
        select(find(key, labels, at)?.closest('[role="treeitem"]'));
      } else return;
      event.preventDefault();
    },
    { signal },
  );
  return { select, toggle };
}
