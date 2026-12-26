/** Renaming in place: icons, tree items and rows of a list. */
import { el, emit } from "./dom.js";

const LABELS = ".win2k-icon-label, .win2k-tree-label, .win2k-listview-label, .win2k-listbox-item";
const ITEMS = '.win2k-icon, [role="treeitem"], [role="option"], tr';
/** Milliseconds after which a second click is not half of a double click. */
const SLOW = 500;

/** The text of a label, after its picture. @param {Element} label */
const nameOf = (label) =>
  [...label.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE && node.nodeValue?.trim()).at(-1);

/**
 * Puts a field over the name in a label, such as a `.win2k-tree-label`. Enter and
 * leaving the field keep the new name, Escape does not.
 *
 * Fires a cancelable `win2k:rename` with `name` and `old` at the item, and then
 * changes the text. Prevent it to refuse a name, or to wait for a server.
 * @param {HTMLElement} label
 */
export function rename(label) {
  const node = nameOf(label);
  const item = /** @type {HTMLElement | null} */ (label.closest(ITEMS)) ?? label;
  if (!node) return;
  const old = node.nodeValue?.trim() ?? "";
  const range = document.createRange();
  range.selectNodeContents(node);
  const box = range.getBoundingClientRect();
  const centered = label.matches(".win2k-icon-label");
  const back = /** @type {HTMLElement | null} */ (document.activeElement);

  const field = el("input", { class: "win2k-rename", value: old, "aria-label": "New name", spellcheck: false });
  field.popover = "manual"; // Above everything that would clip it.
  (label.closest(".win2k-icons, .win2k-tree, .win2k-listview, .win2k-listbox") ?? item).after(field);
  field.showPopover();
  /** As wide as the text, around the middle of an icon. */
  const fit = () => {
    field.style.width = "0";
    const width = field.scrollWidth + (centered ? 6 : 14);
    field.style.width = `${width}px`;
    field.style.left = `${Math.max(0, centered ? box.left + (box.width - width) / 2 : box.left - 3)}px`;
  };
  field.style.top = `${Math.round(centered ? box.top - 2 : box.top + (box.height - field.offsetHeight) / 2)}px`;
  if (centered) label.style.visibility = "hidden";
  fit();
  field.focus({ preventScroll: true });
  field.select();

  const ended = new AbortController();
  const { signal } = ended;
  /** @param {boolean} keep */
  const end = (keep) => {
    if (signal.aborted) return;
    ended.abort();
    const name = field.value.trim();
    const focused = document.activeElement === field;
    field.remove();
    label.style.removeProperty("visibility");
    if (focused) back?.focus({ preventScroll: true });
    if (keep && name && name !== old && emit(item, "rename", { name, old }, true)) node.nodeValue = name;
  };
  field.addEventListener("input", fit, { signal });
  field.addEventListener("blur", () => end(true), { signal });
  field.addEventListener(
    "keydown",
    (event) => {
      event.stopPropagation();
      if (event.key !== "Enter" && event.key !== "Escape") return;
      event.preventDefault();
      end(event.key === "Enter");
    },
    { signal },
  );
  window.addEventListener("scroll", (event) => event.target !== field && end(true), { signal, capture: true });
  window.addEventListener("resize", () => end(true), { signal });
}

/**
 * Renames items of a `.win2k-icons`, `.win2k-tree`, `.win2k-listview` or `.win2k-listbox` with
 * F2, or with a click on the name of the selected item. See `rename()` for the event.
 * @param {HTMLElement} root
 * @param {object} [options]
 * @param {(item: HTMLElement) => boolean} [options.allow] Whether an item has a name to change.
 * @param {AbortSignal} [options.signal]
 */
export function renamable(root, { allow = () => true, signal } = {}) {
  let timer = 0;
  /** The label whose item was selected before the pointer went down. @type {HTMLElement | null} */
  let ready = null;
  let from = { x: 0, y: 0 };

  const current = () => {
    const active = root.getAttribute("aria-activedescendant");
    const item = active ? document.getElementById(active) : document.activeElement?.closest(ITEMS);
    return item instanceof HTMLElement && root.contains(item) ? item : null;
  };
  /** @param {HTMLElement | null} label */
  const start = (label) => {
    const item = label?.closest(ITEMS);
    if (label && item instanceof HTMLElement && allow(item)) rename(label);
  };

  root.addEventListener(
    "keydown",
    (event) => {
      clearTimeout(timer);
      const item = event.key === "F2" ? current() : null;
      if (!item) return;
      event.preventDefault();
      start(item.matches(LABELS) ? item : item.querySelector(LABELS));
    },
    { signal },
  );
  root.addEventListener(
    "pointerdown",
    ({ target, button, pointerType, clientX: x, clientY: y }) => {
      clearTimeout(timer);
      from = { x, y };
      const label = target instanceof Element && !target.matches("img, svg") ? target.closest(LABELS) : null;
      const item = label?.closest(ITEMS);
      const selected = root.contains(document.activeElement) && item === current();
      ready = selected && button === 0 && pointerType !== "touch" ? /** @type {HTMLElement} */ (label) : null;
    },
    { signal },
  );
  root.addEventListener(
    "click",
    ({ detail, ctrlKey, shiftKey, clientX, clientY }) => {
      clearTimeout(timer);
      const label = ready;
      const dragged = Math.hypot(clientX - from.x, clientY - from.y) > 3;
      if (label && detail === 1 && !dragged && !ctrlKey && !shiftKey)
        timer = window.setTimeout(() => start(label), SLOW);
    },
    { signal },
  );
  root.addEventListener("dblclick", () => clearTimeout(timer), { signal });
  root.addEventListener("focusout", () => clearTimeout(timer), { signal });
}
