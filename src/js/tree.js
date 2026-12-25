/** A tree view with the keys of the tree in Explorer. */
import { typeahead } from "./list.js";

/**
 * Runs a `.win2k-tree` with `role="tree"`. Items are
 * `<li role="treeitem">` with a `.win2k-tree-label` and, for a branch,
 * `aria-expanded` and a `<ul role="group">`.
 *
 * Fires `win2k:change` when the selection moves, `win2k:toggle` on a branch
 * that opened or closed, and `win2k:activate` on an item for Enter or a double
 * click. Trees made of `<details>` work without this.
 * @param {HTMLElement} root @param {{ signal?: AbortSignal }} [options]
 */
export function tree(root, { signal } = {}) {
  const items = () => /** @type {HTMLElement[]} */ ([...root.querySelectorAll('[role="treeitem"]')]);
  const visible = () => items().filter((item) => !item.parentElement?.closest('[aria-expanded="false"]'));
  const find = typeahead();

  /** @param {HTMLElement | null | undefined} item @param {boolean} [focus] */
  const select = (item, focus = true) => {
    if (!item) return;
    const changed = item.getAttribute("aria-selected") !== "true";
    for (const other of items()) {
      other.setAttribute("aria-selected", String(other === item));
      other.tabIndex = other === item ? 0 : -1;
    }
    if (focus) item.focus();
    if (changed) root.dispatchEvent(new CustomEvent("win2k:change", { bubbles: true, detail: { item } }));
  };

  /** @param {HTMLElement} item @param {boolean} [open] */
  const toggle = (item, open = item.getAttribute("aria-expanded") !== "true") => {
    if (!item.hasAttribute("aria-expanded") || (item.getAttribute("aria-expanded") === "true") === open) return;
    const focus = item.contains(document.activeElement);
    item.setAttribute("aria-expanded", String(open));
    if (!open && item.querySelector('[aria-selected="true"]')) select(item, focus);
    item.dispatchEvent(new CustomEvent("win2k:toggle", { bubbles: true, detail: { open } }));
  };

  select(items().find((item) => item.getAttribute("aria-selected") === "true") ?? items()[0], false);

  /** @param {MouseEvent} event @returns {{ label: Element, item: HTMLElement } | undefined} */
  const hit = (event) => {
    const label = event.target instanceof Element ? event.target.closest(".win2k-tree-label") : null;
    const item = label?.closest('[role="treeitem"]');
    if (label && item instanceof HTMLElement) return { label, item };
  };
  root.addEventListener(
    "click",
    (event) => {
      const on = hit(event);
      if (!on) return;
      // The box is drawn left of the label, so a click on it lands outside.
      if (event.clientX < on.label.getBoundingClientRect().left) toggle(on.item);
      else select(on.item);
    },
    { signal },
  );
  root.addEventListener(
    "dblclick",
    (event) => {
      const on = hit(event);
      if (!on || event.clientX < on.label.getBoundingClientRect().left) return;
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
      else if (key === "ArrowRight" && state === "true") select(shown[at + 1]);
      else if (key === "ArrowLeft" && state === "true") toggle(item, false);
      else if (key === "ArrowLeft") select(item.parentElement?.closest('[role="treeitem"]'));
      else if (key === "+" || key === "-") toggle(item, key === "+");
      else if (key === "*") {
        for (const branch of [item, ...item.querySelectorAll('[role="treeitem"]')]) {
          toggle(/** @type {HTMLElement} */ (branch), true);
        }
      } else if (key === "Enter") item.dispatchEvent(new CustomEvent("win2k:activate", { bubbles: true }));
      else if (key.length === 1 && key !== " ") {
        const labels = shown.map((other) => /** @type {HTMLElement} */ (other.querySelector(".win2k-tree-label")));
        select(find(key, labels, at)?.closest('[role="treeitem"]'));
      } else return;
      event.preventDefault();
    },
    { signal },
  );
  return { select, toggle };
}
