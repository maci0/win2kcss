/** A combo box: a field to type in, with a list of suggestions. */
import { closest, el, idOf } from "./dom.js";
import { dropFrom } from "./popup.js";

/**
 * Runs an `<input class="win2k-edit win2k-combo" list="...">` with a list like those of
 * Windows in place of the browser's. The options come from the `<datalist>`, which
 * may change at any time.
 *
 * Typing keeps the options that start with the text. Down, Alt+Down, F4 and the
 * arrow open the list; Enter and a click choose, and the input fires its own
 * `input` and `change`.
 */
export function combo(input: HTMLInputElement, { signal }: { signal?: AbortSignal } = {}) {
  const source = input.list;
  const id = input.getAttribute("list");
  if (!source || !id || signal?.aborted) return;
  const list = el("ul", { class: "win2k-listbox win2k-popup", role: "listbox" });
  list.popover = "manual";
  const label = input.getAttribute("aria-label") ?? input.labels?.[0]?.textContent?.trim();
  if (label) list.setAttribute("aria-label", label);
  input.after(list);

  const before = input.autocomplete;
  input.removeAttribute("list");
  input.autocomplete = "off";
  const states = {
    role: "combobox",
    "aria-autocomplete": "list",
    "aria-expanded": "false",
    "aria-controls": idOf(list),
  };
  for (const [name, value] of Object.entries(states)) input.setAttribute(name, value);
  signal?.addEventListener("abort", () => {
    list.remove();
    for (const name of [...Object.keys(states), "aria-activedescendant"]) input.removeAttribute(name);
    input.setAttribute("list", id);
    input.autocomplete = before;
  });
  const place = dropFrom(list, input, { signal });

  const isOpen = () => input.getAttribute("aria-expanded") === "true";
  const items = () => [...list.children] as HTMLElement[];
  const current = () => items().find((item) => item.getAttribute("aria-selected") === "true");

  const mark = (item: HTMLElement | undefined) => {
    for (const other of items()) other.setAttribute("aria-selected", String(other === item));
    if (item) {
      input.setAttribute("aria-activedescendant", idOf(item));
      item.scrollIntoView({ block: "nearest" });
    } else input.removeAttribute("aria-activedescendant");
  };
  const close = () => {
    if (!isOpen()) return;
    list.hidePopover();
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
  };
  const open = (typed: string = "") => {
    if (input.disabled || input.readOnly) return;
    const start = typed.toLowerCase();
    const options = [...source.options].filter(
      (option) => !option.disabled && [option.value, option.label].some((text) => text.toLowerCase().startsWith(start)),
    );
    list.replaceChildren(
      ...options.map((option) =>
        el("li", {
          class: "win2k-listbox-item",
          role: "option",
          "data-value": option.value,
          text: option.label || option.value,
        }),
      ),
    );
    if (!options.length) return close();
    list.style.width = `${input.getBoundingClientRect().width}px`;
    if (!isOpen()) list.showPopover();
    else place();
    input.setAttribute("aria-expanded", "true");
    mark(typed ? undefined : items().find((item) => item.dataset.value === input.value));
  };
  let choosing = false;
  const choose = (item: HTMLElement) => {
    const { value = "" } = item.dataset;
    close();
    const changed = value !== input.value;
    input.value = value;
    input.select();
    if (!changed) return;
    choosing = true; // This `input` event must not open the list again.
    try {
      for (const name of ["input", "change"]) input.dispatchEvent(new Event(name, { bubbles: true }));
    } finally {
      choosing = false;
    }
  };

  input.addEventListener(
    "input",
    () => {
      if (choosing) return;
      if (input.value) open(input.value);
      else close();
    },
    { signal },
  );
  input.addEventListener(
    "keydown",
    (event) => {
      if (event.isComposing || event.ctrlKey || event.metaKey) return;
      const { key, altKey } = event;
      if ((key === "F4" && !altKey) || (altKey && (key === "ArrowDown" || key === "ArrowUp")))
        isOpen() ? close() : open();
      else if (key === "ArrowDown" || key === "ArrowUp") {
        if (!isOpen()) open();
        else {
          const all = items();
          const now = current();
          const step = key === "ArrowDown" ? 1 : -1;
          mark(now ? (all[all.indexOf(now) + step] ?? now) : all.at(step > 0 ? 0 : -1));
        }
      } else if (key === "Escape" && isOpen()) close();
      else if (key === "Enter" && isOpen() && current()) choose(current() as HTMLElement);
      else {
        if (key === "Tab" || key === "Enter") close();
        return;
      }
      event.preventDefault();
      event.stopPropagation(); // Escape must not also close a dialog.
    },
    { signal },
  );
  input.addEventListener(
    "pointerdown",
    (event) => {
      // The arrow is painted inside the right edge.
      const arrow = input.getBoundingClientRect().right - (event.pointerType === "touch" ? 36 : 18);
      if (event.button !== 0 || event.clientX < arrow) return;
      isOpen() ? close() : open();
    },
    { signal },
  );
  input.addEventListener("blur", close, { signal });
  list.addEventListener("mousedown", (event) => event.preventDefault(), { signal }); // The field keeps the focus.
  list.addEventListener(
    "pointerover",
    (event) => {
      const item = closest(event, '[role="option"]');
      if (item instanceof HTMLElement) mark(item);
    },
    { signal },
  );
  list.addEventListener(
    "click",
    (event) => {
      const item = closest(event, '[role="option"]');
      if (item instanceof HTMLElement) choose(item);
    },
    { signal },
  );
}
