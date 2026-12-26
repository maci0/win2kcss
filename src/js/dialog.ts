/** Modal dialogs on the native `<dialog>`, and message boxes. */
import { closest, el, emit, idOf } from "./dom.js";
import { draggable } from "./window.js";

/** Found next to this module: `js/` and `icons/` are siblings in the package. */
const ICONS = {
  error: new URL("../icons/error.svg", import.meta.url).href,
  warning: new URL("../icons/warning.svg", import.meta.url).href,
  info: new URL("../icons/info.svg", import.meta.url).href,
  question: new URL("../icons/question.svg", import.meta.url).href,
};

let ids = 0;

/** Swaps `>>` / `<<` (or `»` / `«`) in a details button's caption. */
function swapArrows(button: HTMLElement, open: boolean) {
  const less = button.dataset.less;
  const more = button.dataset.more;
  if (less && more) {
    button.textContent = open ? less : more;
    return;
  }
  const text = button.textContent ?? "";
  if (open && />>/.test(text)) button.textContent = `<< ${text.replace(/\s*>>\s*$/, "").trim()}`;
  else if (!open && /^<</.test(text.trim())) button.textContent = `${text.replace(/^\s*<<\s*/, "").trim()} >>`;
  else if (open && /»/.test(text)) button.textContent = `« ${text.replace(/\s*»\s*$/, "").trim()}`;
  else if (!open && /^«/.test(text.trim())) button.textContent = `${text.replace(/^\s*«\s*/, "").trim()} »`;
}

/**
 * Toggles a `.win2k-details` panel referenced by `button`'s `aria-controls` (or
 * passed as `panel`). Flips `aria-expanded`, swaps `>>` and `<<` in the caption,
 * and emits bubbling `win2k:toggle` with `{ expanded }`.
 */
export function details(
  button: HTMLButtonElement,
  { panel, signal }: { panel?: HTMLElement | null; signal?: AbortSignal } = {},
) {
  if (signal?.aborted) return;
  const target =
    panel ??
    (button.getAttribute("aria-controls") ? document.getElementById(button.getAttribute("aria-controls") ?? "") : null);
  if (!(target instanceof HTMLElement)) return;
  button.setAttribute("aria-controls", idOf(target));
  const sync = (open: boolean) => {
    button.setAttribute("aria-expanded", String(open));
    target.hidden = !open;
    swapArrows(button, open);
  };
  if (!button.hasAttribute("aria-expanded")) button.setAttribute("aria-expanded", String(!target.hidden));
  button.addEventListener(
    "click",
    () => {
      const expanded = button.getAttribute("aria-expanded") !== "true";
      sync(expanded);
      emit(button, "toggle", { expanded });
    },
    { signal },
  );
}

/** Dialogs that already have their listeners. */
const ready: WeakSet<HTMLDialogElement> = new WeakSet();

function prepare(dialog: HTMLDialogElement) {
  if (ready.has(dialog)) return;
  ready.add(dialog);
  draggable(dialog);
  dialog.addEventListener("click", (event) => {
    const button = closest(event, "button");
    if (!(button instanceof HTMLButtonElement) || button.closest("dialog") !== dialog) return;
    if (button.matches(".win2k-titlebar .win2k-close")) dialog.close("");
    // A button in a form is the form's business.
    else if (button.matches(".win2k-buttons > .win2k-button[value]") && !button.form) dialog.close(button.value);
  });
  dialog.addEventListener("keydown", (event) => {
    const { target } = event;
    if (
      event.key !== "Enter" ||
      event.defaultPrevented ||
      event.isComposing ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      !(target instanceof HTMLElement) ||
      target.closest("dialog") !== dialog
    ) {
      return;
    }
    if (
      target.closest(
        'button, a, textarea, select, summary, [contenteditable], [role="listbox"], [role="tree"], input:is([type="button"], [type="submit"], [type="reset"], [type="image"])',
      )
    )
      return;
    const button = dialog.querySelector(".win2k-default");
    if (!(button instanceof HTMLButtonElement) || button.disabled || !button.getClientRects().length) return;
    event.preventDefault();
    button.click();
  });
}

/**
 * Opens `<dialog class="win2k-window win2k-dialog">` modally: draggable title
 * bar, Escape/close cancels, Enter triggers `win2k-default`, buttons with `value`
 * in `.win2k-buttons` close with that value, and prior focus restores.
 * @returns Button value, or "" when cancelled.
 */
export function openDialog(dialog: HTMLDialogElement): Promise<string> {
  if (dialog.open) dialog.showModal();
  prepare(dialog);
  dialog.returnValue = "";
  // Centered again, wherever it was dragged last time.
  for (const name of ["left", "top", "right", "bottom", "margin"]) dialog.style.removeProperty(name);
  dialog.showModal();
  return new Promise((resolve) => {
    dialog.addEventListener("close", () => resolve(dialog.returnValue), { once: true });
  });
}

export interface MessageBoxOptions {
  /** Line breaks are kept. */
  text: string;
  title?: string;
  /** A name, or the URL of a 32 pixel image. */
  icon?: "error" | "warning" | "info" | "question" | (string & {});
  /** Captions. The first is the default. */
  buttons?: string[];
  /** Technical text revealed by a "Details >>" button. */
  details?: string;
}

/**
 * Shows a message box, needs dialogs.css.
 * @returns The caption of the button, or "" when cancelled.
 */
export async function messageBox(options: MessageBoxOptions | string): Promise<string> {
  const {
    text,
    title = document.title,
    icon,
    buttons = ["OK"],
    details: technical,
  } = typeof options === "string" ? { text: options } : options;
  const titleId = `win2k-msgbox-title-${++ids}`;
  const textId = `win2k-msgbox-text-${ids}`;
  const detailsId = `win2k-msgbox-details-${ids}`;
  const src = icon && (Object.hasOwn(ICONS, icon) ? ICONS[icon as keyof typeof ICONS] : icon);
  const moreBtn = technical
    ? el("button", {
        type: "button",
        class: "win2k-button",
        "aria-expanded": "false",
        "aria-controls": detailsId,
        text: "Details >>",
      })
    : false;
  const detailsBox = technical
    ? el(
        "div",
        { class: "win2k-details", id: detailsId, hidden: true },
        el("textarea", { class: "win2k-edit", readonly: true, rows: 5, "aria-label": "Details", value: technical }),
      )
    : false;
  const dialog = el(
    "dialog",
    {
      class: "win2k-window win2k-dialog win2k-msgbox",
      role: "alertdialog",
      "aria-labelledby": titleId,
      "aria-describedby": textId,
    },
    el(
      "div",
      { class: "win2k-titlebar" },
      el("span", { class: "win2k-titlebar-text", id: titleId, text: title }),
      el("button", { type: "button", class: "win2k-titlebar-btn win2k-close", "aria-label": "Close", tabIndex: -1 }),
    ),
    el(
      "div",
      { class: "win2k-content" },
      el(
        "div",
        { class: "win2k-msgbox-text" },
        src ? el("img", { src, alt: "" }) : false,
        el("span", { id: textId, text }),
      ),
      el(
        "div",
        { class: "win2k-buttons" },
        ...buttons.map((label, i) =>
          el("button", {
            type: "button",
            class: i === 0 ? "win2k-button win2k-default" : "win2k-button",
            autofocus: i === 0,
            value: label,
            text: label,
          }),
        ),
        moreBtn,
      ),
      detailsBox,
    ),
  );
  if (moreBtn && detailsBox) details(moreBtn, { panel: detailsBox });
  document.body.append(dialog);
  try {
    return await openDialog(dialog);
  } finally {
    dialog.remove();
  }
}
