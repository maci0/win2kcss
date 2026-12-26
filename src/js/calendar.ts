/** A month calendar, and a date field that drops one. Dates are strings like "2026-12-26". */
import { closest, el, emit, idOf } from "./dom.js";
import { dropFrom } from "./popup.js";

const text = (date: Date) => date.toISOString().slice(0, 10);
/** UTC midnight timestamps avoid DST length/skip glitches. */
const day = (iso: string) => new Date(`${iso}T00:00Z`);
const today = () => {
  const now = new Date();
  return text(new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())));
};
const addDays = (iso: string, days: number) => {
  const date = day(iso);
  date.setUTCDate(date.getUTCDate() + days);
  return text(date);
};
/** Same day `months` later, clamped to month end. */
const addMonths = (iso: string, months: number) => {
  const date = day(iso);
  const from = date.getUTCDate();
  date.setUTCMonth(date.getUTCMonth() + months);
  if (date.getUTCDate() !== from) date.setUTCDate(0);
  return text(date);
};

/** Names and order of days as the reader is used to. */
const format = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat([], { ...options, timeZone: "UTC" });
/** 0 for weeks that start on Sunday. */
const firstWeekday = () => {
  const locale = new Intl.Locale(format({}).resolvedOptions().locale) as Intl.Locale & {
    getWeekInfo?: () => { firstDay: number };
    weekInfo?: { firstDay: number };
  };
  return ((locale.getWeekInfo?.() ?? locale.weekInfo)?.firstDay ?? 7) % 7;
};

/**
 * Fills a `.win2k-calendar` with a month. Arrow keys, Home and End move the
 * selection; Page Up and Page Down go by month, with Ctrl by year.
 *
 * Fires `win2k:change` with the new `value` whenever it moves, and
 * `win2k:activate` when a click or Enter chooses it.
 * @returns An object whose `value`, `min` and `max` can be read and set.
 */
export function calendar(
  box: HTMLElement,
  {
    value = "",
    min = "",
    max = "",
    signal,
  }: {
    /** The selected day, if there is one. */ value?: string;
    min?: string;
    max?: string;
    signal?: AbortSignal;
  } = {},
) {
  if (signal?.aborted) {
    return {
      get value() {
        return value;
      },
      set value(iso) {
        value = iso;
      },
      get min() {
        return min;
      },
      set min(iso) {
        min = iso;
      },
      get max() {
        return max;
      },
      set max(iso) {
        max = iso;
      },
      focus: () => {},
    };
  }
  const start = firstWeekday();
  const allowed = (iso: string) => (!min || iso >= min) && (!max || iso <= max);
  const inside = (iso: string) => (min && iso < min ? min : max && iso > max ? max : iso);
  /** A day of the month on show; the one arrow keys start from. */
  let at = inside(value || today());

  const month = format({ month: "long", year: "numeric" });
  const full = format({ dateStyle: "full" });
  const date = format({ year: "numeric", month: "numeric", day: "numeric" });
  const [short, long] = [format({ weekday: "short" }), format({ weekday: "long" })];

  const title = el("span", { "aria-live": "polite" });
  const [back, next] = ["Previous month", "Next month"].map((label) =>
    el("button", { type: "button", class: "win2k-button", "aria-label": label }),
  );
  const now = el("button", { type: "button", class: "win2k-calendar-today" });
  const body = el("tbody");
  const week = Array.from({ length: 7 }, (_, i) => day(`2023-01-0${1 + ((start + i) % 7)}`)); // began on a Sunday
  const table = el(
    "table",
    { role: "grid", "aria-labelledby": idOf(title) },
    el(
      "thead",
      {},
      el("tr", {}, ...week.map((d) => el("th", { scope: "col", abbr: long.format(d) }, short.format(d)))),
    ),
    body,
  );
  box.replaceChildren(el("div", { class: "win2k-calendar-title" }, back, title, next), table, now);
  signal?.addEventListener("abort", () => box.replaceChildren());

  const draw = () => {
    const first = `${at.slice(0, -2)}01`;
    const current = today();
    const from = addDays(first, -((day(first).getUTCDay() - start + 7) % 7));
    title.textContent = month.format(day(first));
    now.textContent = `Today: ${date.format(day(current))}`;
    now.disabled = !allowed(current);
    body.replaceChildren(
      ...Array.from({ length: 6 }, (_, row) =>
        el(
          "tr",
          {},
          ...Array.from({ length: 7 }, (_, column) => {
            const iso = addDays(from, row * 7 + column);
            return el("td", {
              text: day(iso).getUTCDate(),
              tabIndex: iso === at ? 0 : -1,
              "data-date": iso,
              "data-other": iso.slice(0, -2) !== first.slice(0, -2),
              "aria-label": full.format(day(iso)),
              "aria-selected": String(iso === value),
              "aria-current": iso === current && "date",
              "aria-disabled": !allowed(iso) && "true",
            });
          }),
        ),
      ),
    );
  };

  /** Focuses another day, preserving cell focus if held. */
  const go = (iso: string) => {
    const focus = body.contains(document.activeElement);
    at = iso;
    draw();
    if (focus) focusDay();
  };
  const focusDay = () => (body.querySelector('[tabindex="0"]') as HTMLElement | null)?.focus();

  const select = (iso: string) => {
    const changed = iso !== value;
    value = iso;
    go(iso);
    if (changed) emit(box, "change", { value });
  };
  const choose = (iso: string) => {
    if (!allowed(iso)) return;
    select(iso);
    emit(box, "activate", { value });
  };

  back?.addEventListener("click", () => go(addMonths(at, -1)), { signal });
  next?.addEventListener("click", () => go(addMonths(at, 1)), { signal });
  now.addEventListener("click", () => choose(today()), { signal });
  table.addEventListener(
    "click",
    (event) => {
      const cell = closest(event, "td");
      if (cell instanceof HTMLElement && cell.dataset.date) choose(cell.dataset.date);
    },
    { signal },
  );
  table.addEventListener(
    "keydown",
    (event) => {
      if (event.altKey || event.metaKey) return;
      const months = event.ctrlKey ? 12 : 1;
      const to = {
        ArrowLeft: () => addDays(at, -1),
        ArrowRight: () => addDays(at, 1),
        ArrowUp: () => addDays(at, -7),
        ArrowDown: () => addDays(at, 7),
        Home: () => `${at.slice(0, -2)}01`,
        End: () => addDays(addMonths(`${at.slice(0, -2)}01`, 1), -1),
        PageUp: () => addMonths(at, -months),
        PageDown: () => addMonths(at, months),
      }[event.key];
      if (to) select(inside(to()));
      else if (event.key === "Enter" || event.key === " ") choose(at);
      else return;
      event.preventDefault();
    },
    { signal },
  );

  draw();
  return {
    get value() {
      return value;
    },
    set value(iso) {
      value = iso;
      go(inside(iso || today()));
    },
    get min() {
      return min;
    },
    set min(iso) {
      min = iso;
      draw();
    },
    get max() {
      return max;
    },
    set max(iso) {
      max = iso;
      draw();
    },
    /** Moves the keyboard to the selected day. */
    focus: focusDay,
  };
}

/**
 * Runs a `.win2k-datefield`: an `<input type="date" class="win2k-edit">` followed by
 * a `<button>`. The button, Alt+Down and F4 drop a calendar within the `min`
 * and `max` of the input, which fires its own `input` and `change`.
 */
export function dateField(root: HTMLElement, { signal }: { signal?: AbortSignal } = {}) {
  const input = root.querySelector("input");
  const button = root.querySelector("button");
  if (!input || !button || signal?.aborted) return;
  const popup = el("div", { class: "win2k-calendar win2k-popup", role: "dialog", "aria-label": "Calendar" });
  popup.popover = "auto";
  root.append(popup);
  const prevTab = button.getAttribute("tabindex");
  signal?.addEventListener("abort", () => {
    popup.remove();
    button.popoverTargetElement = null;
    if (prevTab === null) button.removeAttribute("tabindex");
    else button.setAttribute("tabindex", prevTab);
  });
  const days = calendar(popup, { signal });
  dropFrom(popup, input, { signal, indent: 4 });

  button.popoverTargetElement = popup;
  button.tabIndex = -1; // The field does the same with the keyboard.
  popup.addEventListener(
    "beforetoggle",
    (event) => {
      if (event.newState !== "open") return;
      if (input.disabled || input.readOnly) return event.preventDefault();
      [days.min, days.max, days.value] = [input.min, input.max, input.value];
    },
    { signal },
  );
  popup.addEventListener("toggle", (event) => event.newState === "open" && days.focus(), { signal });
  popup.addEventListener(
    "keydown",
    (event) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      popup.hidePopover();
      input.focus();
    },
    { signal },
  );
  popup.addEventListener(
    "win2k:activate",
    (event) => {
      event.stopPropagation();
      popup.hidePopover();
      input.focus();
      if (input.value === days.value) return;
      input.value = days.value;
      for (const name of ["input", "change"]) input.dispatchEvent(new Event(name, { bubbles: true }));
    },
    { signal },
  );
  popup.addEventListener("win2k:change", (event) => event.stopPropagation(), { signal });
  root.addEventListener(
    "keydown",
    (event) => {
      if (event.key !== "F4" && !(event.altKey && ["ArrowDown", "ArrowUp"].includes(event.key))) return;
      event.preventDefault();
      popup.togglePopover();
      if (!popup.matches(":popover-open")) input.focus();
    },
    { signal },
  );
  // Safari and Firefox open their own calendar on a click. Fingers keep it.
  input.addEventListener(
    "click",
    (event) => {
      if (!(event instanceof PointerEvent && event.pointerType === "touch")) event.preventDefault();
    },
    { signal },
  );
}
