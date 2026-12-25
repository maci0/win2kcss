/** Modal dialogs on the native `<dialog>`, and message boxes. */
import { closest, el } from "./dom.js";
import { draggable } from "./window.js";

/** Found next to this module: `js/` and `icons/` are siblings in the package. */
const ICONS = {
  error: new URL("../icons/error.svg", import.meta.url).href,
  warning: new URL("../icons/warning.svg", import.meta.url).href,
  info: new URL("../icons/info.svg", import.meta.url).href,
  question: new URL("../icons/question.svg", import.meta.url).href,
};

let ids = 0;

/** Dialogs that already have their listeners. @type {WeakSet<HTMLDialogElement>} */
const ready = new WeakSet();

/** @param {HTMLDialogElement} dialog */
function prepare(dialog) {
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
    if (event.key !== "Enter" || event.defaultPrevented || !(target instanceof HTMLElement)) return;
    if (target.closest('button, a, textarea, select, summary, [contenteditable], [role="listbox"], [role="tree"]'))
      return;
    const button = dialog.querySelector(".win2k-default");
    if (!(button instanceof HTMLButtonElement) || button.disabled) return;
    event.preventDefault();
    button.click();
  });
}

/**
 * Opens `<dialog class="win2k-window win2k-dialog">` modally: draggable title
 * bar, Escape/close cancels, Enter triggers `win2k-default`, buttons with `value`
 * in `.win2k-buttons` close with that value, and prior focus restores.
 * @param {HTMLDialogElement} dialog
 * @returns {Promise<string>} Button value, or "" when cancelled.
 */
export function openDialog(dialog) {
  prepare(dialog);
  dialog.returnValue = "";
  // Centered again, wherever it was dragged last time.
  for (const name of ["left", "top", "right", "bottom", "margin"]) dialog.style.removeProperty(name);
  dialog.showModal();
  return new Promise((resolve) => {
    dialog.addEventListener("close", () => resolve(dialog.returnValue), { once: true });
  });
}

/**
 * @typedef {object} MessageBoxOptions
 * @property {string} text Line breaks are kept.
 * @property {string} [title]
 * @property {"error" | "warning" | "info" | "question" | (string & {})} [icon] A name, or the URL of a 32 pixel image.
 * @property {string[]} [buttons] Captions. The first is the default.
 */

/**
 * Shows a message box, needs dialogs.css.
 * @param {MessageBoxOptions | string} options
 * @returns {Promise<string>} The caption of the button, or "" when cancelled.
 */
export async function messageBox(options) {
  const {
    text,
    title = document.title,
    icon,
    buttons = ["OK"],
  } = typeof options === "string" ? { text: options } : options;
  const titleId = `win2k-msgbox-title-${++ids}`;
  const textId = `win2k-msgbox-text-${ids}`;
  const src = icon && (Object.hasOwn(ICONS, icon) ? ICONS[/** @type {keyof typeof ICONS} */ (icon)] : icon);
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
      ),
    ),
  );
  document.body.append(dialog);
  try {
    return await openDialog(dialog);
  } finally {
    dialog.remove();
  }
}
