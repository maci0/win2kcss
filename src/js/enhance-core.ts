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

const wired: WeakMap<Element, Set<string>> = new WeakMap();

const claim = (el: Element, key: string, signal?: AbortSignal) => {
  let set = wired.get(el);
  if (set?.has(key)) return false;
  if (!set) {
    set = new Set();
    wired.set(el, set);
  }
  set.add(key);
  signal?.addEventListener("abort", () => wired.get(el)?.delete(key));
  return true;
};

/**
 * Initializes all core components under `root` by class and role (menus, tabs,
 * lists, trees, icons, spinners, splitters, sortable tables, expandable details,
 * clocks, desktops, and tooltips). Re-run on dynamically added containers.
 */
export function enhanceCore(root: ParentNode = document, options: { signal?: AbortSignal } = {}) {
  if (options.signal?.aborted) return;
  const each = (selector: string, key: string, run: (el: HTMLElement) => unknown) => {
    const list: HTMLElement[] = [];
    if (root instanceof HTMLElement && root.matches(selector)) list.push(root);
    for (const el of root.querySelectorAll<HTMLElement>(selector)) list.push(el);
    for (const el of list) if (claim(el, key, options.signal)) run(el);
  };
  each('.win2k-menubar[role="menubar"]', "menubar", (el) => menubar(el, options));
  each(".win2k-start[aria-haspopup], .win2k-split-arrow[aria-haspopup]", "menuButton", (el) => menuButton(el, options));
  each('.win2k-tabs[role="tablist"]', "tabs", (el) => tabs(el, options));
  each('.win2k-listbox[role="listbox"], .win2k-listview:has(> table:not(.win2k-perms))', "listbox", (el) =>
    listbox(el, options),
  );
  each('.win2k-tree[role="tree"]', "tree", (el) => tree(el, options));
  each(".win2k-icons, .win2k-thumbs", "icons", (el) => icons(el, options));
  each(".win2k-spinner", "spinner", (el) => spinner(el, options));
  each(".win2k-splitter", "splitter", (el) => splitter(el, options));
  each(".win2k-table:has(th > button)", "sortable", (el) => sortable(el as HTMLTableElement, options));
  each("button[aria-controls][aria-expanded]", "details", (el) => {
    const target = document.getElementById(el.getAttribute("aria-controls") ?? "");
    if (target?.classList.contains("win2k-details")) details(el as HTMLButtonElement, options);
  });
  each(".win2k-clock", "clock", (el) => clock(el, options));
  each(".win2k-desktop", "desktop", (el) =>
    desktop(el, { ...options, tasks: el.parentElement?.querySelector(".win2k-tasks") ?? null }),
  );
  each(".win2k-mdi", "mdi", (el) => desktop(el, options));
  if (root === document && document.body && claim(document.body, "tooltips", options.signal)) {
    tooltips(document.body, options);
  }
}
