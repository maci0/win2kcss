/**
 * Selection with the pointer and the keyboard: list boxes, list views and
 * desktop icons.
 */

import { closest, emit, idOf } from "./dom.js";

export type Options = { signal?: AbortSignal };

/** How long typed letters count as one word. */
const TYPING = 1000;

/** Finds the next item that starts with the letters typed so far. */
export function typeahead<T = HTMLElement>(
  textOf: (item: T) => string | null | undefined = (item) => (item as { textContent?: string | null }).textContent,
): (key: string, items: readonly T[], from: number) => T | undefined {
  let typed = "";
  let at = 0;
  return (key, items, from) => {
    const n = items.length;
    if (!n) return undefined;
    const now = performance.now();
    const low = key.toLowerCase();
    typed = now - at > TYPING ? low : typed + low;
    at = now;
    // Repeated single letter cycles through matching items.
    const same = [...typed].every((c) => c === typed[0]);
    const want = same ? low : typed;
    const start = same ? (from >= 0 ? (from + 1) % n : 0) : Math.max(0, from);
    for (let k = 0; k < n; k++) {
      const item = items[(start + k) % n] as T;
      if (textOf(item)?.trim().toLowerCase().startsWith(want)) return item;
    }
    return undefined;
  };
}

/**
 * Runs a `.win2k-listbox` (`role="listbox"`) or table `.win2k-listview`. Manages
 * focus via `aria-activedescendant` and selection via `aria-selected` (Ctrl/Shift
 * multi-select when `aria-multiselectable="true"`).
 *
 * Fires `win2k:change` on selection change and `win2k:activate` on the row for
 * Enter/double-click. Rows are queried dynamically so DOM updates work anytime.
 *
 * Options with `aria-checked` have a check box: Space or a click on it changes the
 * attribute and fires `win2k:check`. In a table, Space clicks the
 * `<input type="checkbox" tabindex="-1">` of the row, which fires its own `change`.
 */
export function listbox(box: HTMLElement, { signal }: Options = {}) {
  if (signal?.aborted) return { select: () => {}, selected: () => [] as HTMLElement[] };
  const items = () =>
    ([...box.querySelectorAll('[role="option"], tbody > tr')] as HTMLElement[]).filter(
      (item) => !item.hidden && item.getAttribute("aria-disabled") !== "true",
    );
  const current = () => items().find((item) => item.id !== "" && item.id === box.getAttribute("aria-activedescendant"));
  const selected = () => items().filter((item) => item.getAttribute("aria-selected") === "true");
  const multiple = () => box.getAttribute("aria-multiselectable") === "true";
  const find = typeahead();
  /** Where a Shift selection starts. */
  let anchor: HTMLElement | undefined;

  const select = (item: HTMLElement | undefined, mode: "only" | "toggle" | "range" | "none" = "only") => {
    if (!item) return;
    const all = items();
    const index = all.indexOf(item);
    if (index < 0) return;
    const before = selected();
    box.setAttribute("aria-activedescendant", idOf(item));
    item.scrollIntoView({ block: "nearest" });
    if (mode === "range" && multiple()) {
      const a = anchor ? all.indexOf(anchor) : -1;
      const ends = [a >= 0 ? a : index, index].sort((x, y) => x - y);
      all.forEach((other, i) => {
        other.setAttribute("aria-selected", String(i >= (ends[0] ?? 0) && i <= (ends[1] ?? 0)));
      });
    } else if (mode === "toggle" && multiple()) {
      item.setAttribute("aria-selected", String(item.getAttribute("aria-selected") !== "true"));
      anchor = item;
    } else if (mode !== "none" || !multiple()) {
      for (const other of all) other.setAttribute("aria-selected", String(other === item));
      anchor = item;
    } else if (!anchor || !all.includes(anchor)) {
      anchor = item;
    }
    const after = selected();
    if (after.length !== before.length || after.some((other, i) => other !== before[i])) {
      emit(box, "change", { items: after });
    }
  };
  const activate = (item: HTMLElement | undefined) => item && emit(item, "activate");
  /** Changes the check box of an item, if it has one. */
  const check = (item: HTMLElement | undefined) => {
    const input = item?.querySelector('input[type="checkbox"]') as HTMLElement | null | undefined;
    if (input) input.click();
    if (input || !item?.hasAttribute("aria-checked")) return Boolean(input);
    const checked = item.getAttribute("aria-checked") !== "true";
    item.setAttribute("aria-checked", String(checked));
    emit(item, "check", { checked });
    return true;
  };

  const hit = (event: Event) => {
    const target = event.target;
    return target instanceof Element ? items().find((item) => item.contains(target)) : undefined;
  };

  /** Whether a click is on the check box, which is drawn left of the item. */
  const beside = (event: MouseEvent, item?: HTMLElement) =>
    event.detail > 0 &&
    item?.hasAttribute("aria-checked") === true &&
    event.clientX < item.getBoundingClientRect().left;

  if (!box.hasAttribute("tabindex")) box.tabIndex = 0;
  box.addEventListener(
    "click",
    (event) => {
      const item = hit(event);
      if (closest(event, 'input[type="checkbox"]')) {
        if (item && !current()) box.setAttribute("aria-activedescendant", idOf(item));
        if (event.detail) box.focus({ preventScroll: true }); // The keys belong to the list.
      } else if (beside(event, item)) check(item);
      else select(item, event.shiftKey ? "range" : event.ctrlKey || event.metaKey ? "toggle" : "only");
    },
    { signal },
  );
  box.addEventListener(
    "dblclick",
    (event) => {
      const item = hit(event);
      if (!beside(event, item) && !closest(event, 'input[type="checkbox"]')) activate(item);
    },
    { signal },
  );
  box.addEventListener(
    "focus",
    () => {
      if (!current()) select(selected()[0] ?? items()[0], selected().length ? "none" : "only");
    },
    { signal },
  );
  box.addEventListener(
    "keydown",
    (event) => {
      if (event.target !== box || event.altKey || (event.metaKey && event.key.toLowerCase() !== "a")) return;
      const all = items();
      const now = current();
      const at = now ? all.indexOf(now) : -1;
      const page = Math.max(1, Math.floor(box.clientHeight / (all[0]?.offsetHeight || 16)) - 1);
      const last = all.length - 1;
      const { key } = event;
      const to = {
        ArrowDown: Math.min(at + 1, last),
        ArrowUp: Math.max(at - 1, 0),
        Home: 0,
        End: last,
        PageDown: Math.min(at + page, last),
        PageUp: Math.max(at - page, 0),
      }[key];
      if (to !== undefined) select(all[to], event.shiftKey ? "range" : event.ctrlKey ? "none" : "only");
      else if (key === " ") check(now) || select(now, multiple() ? "toggle" : "only");
      else if (key === "Enter") {
        if (!now) return;
        activate(now);
      } else if (key.toLowerCase() === "a" && (event.ctrlKey || event.metaKey) && multiple()) {
        anchor = all[0];
        select(all[last], "range");
      } else if (key.length === 1 && !event.ctrlKey && !event.metaKey) select(find(key, all, at));
      else return;
      event.preventDefault();
    },
    { signal },
  );

  return { select, selected };
}

/**
 * Runs a `.win2k-icon` or `.win2k-thumb` grid (e.g. `.win2k-icons`, `.win2k-thumbs`).
 * Click selects; double-click, Enter, or tap emits `win2k:activate` (and follows links).
 * Arrow keys move to the nearest item in that direction. On `.win2k-thumbs`, selection
 * updates `aria-selected` and emits `win2k:change`.
 */
export function icons(root: HTMLElement, { signal }: Options = {}) {
  if (signal?.aborted) return;
  const selector = ".win2k-icon, .win2k-thumb";
  const all = () =>
    ([...root.querySelectorAll(selector)] as HTMLElement[]).filter(
      (icon) => !icon.hidden && !icon.matches(':disabled, [aria-disabled="true"]') && !icon.closest("[inert]"),
    );
  const find = typeahead();
  const hit = (event: Event) => {
    const icon = closest(event, selector);
    return icon instanceof HTMLElement && all().includes(icon) ? icon : null;
  };
  const activate = (icon: Element | null) => icon && emit(icon, "activate");
  const trackSelection = root.classList.contains("win2k-thumbs");

  const go = (icon: HTMLElement | null | undefined) => {
    if (!icon) return;
    let changed = false;
    for (const other of all()) {
      other.tabIndex = other === icon ? 0 : -1;
      if (trackSelection) {
        const next = String(other === icon);
        if (other.getAttribute("aria-selected") !== next) {
          other.setAttribute("aria-selected", next);
          changed = true;
        }
      }
    }
    icon.focus();
    if (changed) emit(root, "change", { item: icon });
  };

  const list = all();
  const initial = list.find((icon) => icon.getAttribute("aria-selected") === "true") ?? list[0];
  for (const icon of list) {
    icon.tabIndex = icon === initial ? 0 : -1;
    // Icon mask for selected-state dither.
    if (icon.classList.contains("win2k-icon")) {
      const { src } = icon.querySelector("img") ?? {};
      if (src) icon.style.setProperty("--win2k-icon", `url("${CSS.escape(src)}")`);
    }
  }
  root.addEventListener(
    "click",
    (event) => {
      const icon = hit(event);
      go(icon);
      const touch = event instanceof PointerEvent && event.pointerType === "touch";
      if (touch || event.detail === 0) activate(icon);
      else if (icon) event.preventDefault(); // Single-clicking a link icon selects without navigating.
    },
    { signal },
  );
  root.addEventListener("dblclick", (event) => hit(event)?.click(), { signal });
  root.addEventListener(
    "keydown",
    (event) => {
      const icon = hit(event);
      if (!icon || event.ctrlKey || event.metaKey || event.altKey) return;
      const [x, y] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key] ?? [];
      if (x !== undefined && y !== undefined) go(nearest(icon, all(), x, y));
      else if (event.key === "Home") go(all()[0]);
      else if (event.key === "End") go(all().at(-1));
      else if (event.key.length === 1 && event.key !== " ") go(find(event.key, all(), all().indexOf(icon)));
      else return;
      event.preventDefault();
    },
    { signal },
  );
}

function nearest(from: HTMLElement, all: HTMLElement[], x: number, y: number) {
  const a = from.getBoundingClientRect();
  let best: HTMLElement | undefined;
  let distance = Number.POSITIVE_INFINITY;
  for (const icon of all) {
    const b = icon.getBoundingClientRect();
    const along = (b.left - a.left) * x + (b.top - a.top) * y;
    const across = Math.abs((b.left - a.left) * y) + Math.abs((b.top - a.top) * x);
    if (along > 1 && along + 3 * across < distance) {
      best = icon;
      distance = along + 3 * across;
    }
  }
  return best;
}
