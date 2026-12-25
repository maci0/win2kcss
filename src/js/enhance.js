/** One call that finds the markup below an element and gives it its behavior. */
import { arrange } from "./arrange.js";
import { clock, desktop } from "./desktop.js";
import { icons, listbox } from "./list.js";
import { menuButton, menubar } from "./menu.js";
import { spinner } from "./spinner.js";
import { splitter } from "./splitter.js";
import { sortable } from "./table.js";
import { tabs } from "./tabs.js";
import { tooltips } from "./tooltip.js";
import { tree } from "./tree.js";
import { volume } from "./volume.js";

/**
 * Runs every component below `root` that says by its class and role that it
 * wants to be run. Call it again on markup you add later, with that markup's
 * container.
 * @param {ParentNode} [root] @param {{ signal?: AbortSignal }} [options]
 */
export function enhance(root = document, options = {}) {
  /** @param {string} selector @param {(el: HTMLElement) => unknown} run */
  const each = (selector, run) => {
    for (const el of /** @type {NodeListOf<HTMLElement>} */ (root.querySelectorAll(selector))) run(el);
  };
  each('.win2k-menubar[role="menubar"]', (el) => menubar(el, options));
  each(".win2k-start[aria-haspopup]", (el) => menuButton(el, options));
  each('.win2k-tabs[role="tablist"]', (el) => tabs(el, options));
  each('.win2k-listbox[role="listbox"], .win2k-listview:has(> table)', (el) => listbox(el, options));
  each('.win2k-tree[role="tree"]', (el) => tree(el, options));
  each(".win2k-icons", (el) => icons(el, options));
  each(".win2k-desktop > .win2k-icons", (el) => arrange(el, options));
  each(".win2k-volume[id]", (el) => {
    const button = document.querySelector(`[aria-controls="${CSS.escape(el.id)}"]`);
    if (button instanceof HTMLElement) volume(button, el, options);
  });
  each(".win2k-spinner", (el) => spinner(el, options));
  each(".win2k-splitter", (el) => splitter(el, options));
  each(".win2k-table:has(th > button)", (el) => sortable(/** @type {HTMLTableElement} */ (el), options));
  each(".win2k-clock", (el) => clock(el, options));
  each(".win2k-desktop", (el) =>
    desktop(el, { ...options, tasks: el.parentElement?.querySelector(".win2k-tasks") ?? null }),
  );
  if (root === document) tooltips(document.body, options);
}
