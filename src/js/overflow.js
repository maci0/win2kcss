/** The » button that takes in what no longer fits on a toolbar. */
import { el } from "./dom.js";
import { createMenu, menuButton } from "./menu.js";

/** @param {Element} item */
const nameOf = (item) => (item.getAttribute("aria-label") ?? item.textContent ?? "").trim().replaceAll("&", "&&");

/** @param {Element} item @returns {import("./menu.js").MenuEntry} */
const entryOf = (item) => {
  const pressed = item.getAttribute("aria-pressed") ?? item.getAttribute("aria-checked");
  const menu = item.matches("[aria-haspopup]") ? item.nextElementSibling : null;
  const checked = pressed === null || menu ? undefined : pressed === "true";
  return {
    label: nameOf(item),
    icon: checked === undefined ? item.querySelector("img")?.src : undefined, // The mark takes its place.
    checked,
    disabled: item.matches(':disabled, [aria-disabled="true"]'),
    action: () => /** @type {HTMLElement} */ (item).click(),
    items: menu?.matches(".win2k-menu") ? [...menu.children].map(listed) : undefined,
  };
};
/** One line of a button's own menu. @param {Element} line */
const listed = (line) => {
  const item = line.querySelector(".win2k-menu-item");
  return item ? entryOf(item) : "-";
};

/**
 * Keeps a `.win2k-toolbar.win2k-overflow` in one line. Buttons that do not fit are hidden,
 * and a » button at the end shows them in a menu, where choosing one clicks it.
 * @param {HTMLElement} bar @param {{ signal?: AbortSignal }} [options]
 * @returns An object with `update()`, to call after adding or changing buttons.
 */
export function overflow(bar, { signal } = {}) {
  const more = el("button", {
    type: "button",
    class: "win2k-tool win2k-chevron",
    "aria-label": "More buttons",
    "aria-haspopup": "menu",
  });
  const menu = createMenu([]);
  bar.append(more, menu);
  /** What this hid, as opposed to the page. @type {Set<HTMLElement>} */
  const hidden = new Set();

  /** Buttons, fields and separators, also those in groups. */
  const items = () =>
    /** @type {HTMLElement[]} */ (
      [...bar.querySelectorAll(":scope > *, :scope > :is(nav, [role='group']) > *")].filter(
        (item) => item !== more && !item.matches(":is(nav, [role='group']), .win2k-menu, .win2k-gripper"),
      )
    );

  const update = () => {
    for (const item of hidden) item.hidden = false;
    hidden.clear();
    more.hidden = false;
    const shown = items().filter((item) => !item.hidden);
    const rights = shown.map((item) => item.getBoundingClientRect().right);
    const end = bar.getBoundingClientRect().right - Number.parseFloat(getComputedStyle(bar).paddingRight);
    more.hidden = Math.max(...rights) <= end + 0.5;
    if (more.hidden) return;
    const first = rights.findIndex((right) => right > end - more.offsetWidth);
    for (const item of shown.slice(first)) {
      item.hidden = true;
      hidden.add(item);
    }
    // A line with nothing after it.
    const last = shown[first - 1];
    if (last?.matches(".win2k-separator")) {
      last.hidden = true;
      hidden.add(last);
    }
  };
  const fill = () => {
    if (more.getAttribute("aria-expanded") === "true") return;
    const entries = [...hidden].map((item) =>
      item.matches(".win2k-separator") ? /** @type {const} */ ("-") : entryOf(item),
    );
    while (entries[0] === "-") entries.shift();
    menu.replaceChildren(...createMenu(entries).children);
    for (const item of menu.querySelectorAll(".win2k-menu-item")) /** @type {HTMLElement} */ (item).tabIndex = -1;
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
