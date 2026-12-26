/** Initializes core win2kcss components under `root` by class and role. */
import { clock, desktop } from "./desktop.js";
import { details } from "./dialog.js";
import { icons, listbox } from "./list.js";
import { menuButton, menubar } from "./menu.js";
import { spinner } from "./spinner.js";
import { splitter } from "./splitter.js";
import { sortable } from "./table.js";
import { tabs } from "./tabs.js";
import { tooltips } from "./tooltip.js";
import { tree } from "./tree.js";

/**
 * Initializes all core components under `root` by class and role (menus, tabs,
 * lists, trees, icons, spinners, splitters, sortable tables, expandable details,
 * clocks, desktops, and tooltips). Re-run on dynamically added containers.
 */
export function enhanceCore(root: ParentNode = document, options: { signal?: AbortSignal } = {}) {
  const each = (selector: string, run: (el: HTMLElement) => unknown) => {
    for (const el of root.querySelectorAll<HTMLElement>(selector)) run(el);
  };
  each('.win2k-menubar[role="menubar"]', (el) => menubar(el, options));
  each(".win2k-start[aria-haspopup]", (el) => menuButton(el, options));
  each('.win2k-tabs[role="tablist"]', (el) => tabs(el, options));
  each('.win2k-listbox[role="listbox"], .win2k-listview:has(> table)', (el) => listbox(el, options));
  each('.win2k-tree[role="tree"]', (el) => tree(el, options));
  each(".win2k-icons, .win2k-thumbs", (el) => icons(el, options));
  each(".win2k-spinner", (el) => spinner(el, options));
  each(".win2k-splitter", (el) => splitter(el, options));
  each(".win2k-table:has(th > button)", (el) => sortable(el as HTMLTableElement, options));
  each("button[aria-controls][aria-expanded]", (el) => {
    const target = document.getElementById(el.getAttribute("aria-controls") ?? "");
    if (target?.classList.contains("win2k-details")) details(el as HTMLButtonElement, options);
  });
  each(".win2k-clock", (el) => clock(el, options));
  each(".win2k-desktop", (el) =>
    desktop(el, { ...options, tasks: el.parentElement?.querySelector(".win2k-tasks") ?? null }),
  );
  each(".win2k-mdi", (el) => desktop(el, options));
  if (root === document) tooltips(document.body, options);
}
