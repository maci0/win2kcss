/** The » button that takes in what no longer fits on a toolbar. */
import { el } from "./dom.js";
import { createMenu, menuButton } from "./menu.js";

const nameOf = (item: Element) =>
  (item.getAttribute("aria-label") ?? item.textContent ?? "").trim().replaceAll("&", "&&");

const entryOf = (item: Element): import("./menu.js").MenuEntry => {
  const pressed = item.getAttribute("aria-pressed") ?? item.getAttribute("aria-checked");
  const menu = item.matches("[aria-haspopup]") ? item.nextElementSibling : null;
  const checked = pressed === null || menu ? undefined : pressed === "true";
  return {
    label: nameOf(item),
    icon: checked === undefined ? item.querySelector("img")?.src : undefined, // The mark takes its place.
    checked,
    radio: item.getAttribute("role") === "menuitemradio" || undefined,
    disabled: item.matches(':disabled, [aria-disabled="true"]'),
    action: () => (item as HTMLElement).click(),
    items: menu?.matches(".win2k-menu") ? [...menu.children].map(listed) : undefined,
  };
};
/** One line of a button's own menu. */
const listed = (line: Element) => {
  const item = line.querySelector(".win2k-menu-item");
  return item ? entryOf(item) : "-";
};

/**
 * Keeps a `.win2k-toolbar.win2k-overflow` in one line. Buttons that do not fit are hidden,
 * and a » button at the end shows them in a menu, where choosing one clicks it.
 * @returns An object with `update()`, to call after adding or changing buttons.
 */
export function overflow(bar: HTMLElement, { signal }: { signal?: AbortSignal } = {}) {
  if (signal?.aborted) return { update: () => {} };
  const more = el("button", {
    type: "button",
    class: "win2k-tool win2k-chevron",
    "aria-label": "More buttons",
    "aria-haspopup": "menu",
  });
  const menu = createMenu([]);
  bar.append(more, menu);
  /** What this hid, as opposed to the page. */
  const hidden: Set<HTMLElement> = new Set();

  /** Buttons, fields and separators, also those in groups. */
  const items = () =>
    [...bar.querySelectorAll(":scope > *, :scope > :is(nav, [role='group']) > *")].filter(
      (item) => item !== more && !item.matches(":is(nav, [role='group']), .win2k-menu, .win2k-gripper"),
    ) as HTMLElement[];

  const update = () => {
    if (!bar.clientWidth) return;
    if (more.getAttribute("aria-expanded") === "true") more.setAttribute("aria-expanded", "false");
    for (const item of hidden) item.hidden = false;
    hidden.clear();
    more.hidden = false;
    const shown = items().filter((item) => !item.hidden);
    const rights = shown.map((item) => item.getBoundingClientRect().right);
    const style = getComputedStyle(bar);
    const end = bar.getBoundingClientRect().right - Number.parseFloat(style.paddingRight);
    more.hidden = !shown.length || Math.max(...rights) <= end + 0.5;
    if (more.hidden) return;
    const gap = Number.parseFloat(style.columnGap) || 0;
    const first = rights.findIndex((right) => right > end - more.offsetWidth - gap);
    if (first < 0) return;
    // A line with nothing after it (added first to preserve DOM order in `hidden`).
    const last = shown[first - 1];
    if (last?.matches(".win2k-separator")) {
      last.hidden = true;
      hidden.add(last);
    }
    for (const item of shown.slice(first)) {
      item.hidden = true;
      hidden.add(item);
    }
  };
  const fill = () => {
    if (more.getAttribute("aria-expanded") === "true") return;
    const entries = [...hidden].map((item) => (item.matches(".win2k-separator") ? ("-" as const) : entryOf(item)));
    while (entries[0] === "-") entries.shift();
    while (entries.at(-1) === "-") entries.pop();
    menu.replaceChildren(...createMenu(entries).children);
    for (const item of menu.querySelectorAll(".win2k-menu-item")) (item as HTMLElement).tabIndex = -1;
  };
  for (const name of ["click", "keydown"]) more.addEventListener(name, fill, { signal });
  menuButton(more, { signal });

  const observer = new ResizeObserver(update);
  observer.observe(bar);
  signal?.addEventListener("abort", () => {
    observer.disconnect();
    for (const item of hidden) item.hidden = false;
    more.remove();
    menu.remove();
  });
  return { update };
}
