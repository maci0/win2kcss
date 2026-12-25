/** Modal dialogs on the native `<dialog>`, and message boxes. */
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
    const button = event.target instanceof Element ? event.target.closest("button") : null;
    if (button?.closest("dialog") !== dialog) return;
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
 * Opens a `<dialog class="win2k-window win2k-dialog">` as modal. The title bar
 * moves it, Escape and the close button cancel it, Enter presses the
 * `win2k-default` button, and a button with a `value` in `.win2k-buttons`
 * closes it with that value. Focus returns to where it was.
 * @param {HTMLDialogElement} dialog
 * @returns {Promise<string>} The value of the button, or "" when cancelled.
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
  const dialog = document.createElement("dialog");
  dialog.className = "win2k-window win2k-dialog win2k-msgbox";
  dialog.setAttribute("role", "alertdialog");

  const bar = document.createElement("div");
  bar.className = "win2k-titlebar";
  const caption = document.createElement("span");
  caption.className = "win2k-titlebar-text";
  caption.id = `win2k-msgbox-title-${++ids}`;
  caption.textContent = title;
  const close = document.createElement("button");
  close.type = "button";
  close.className = "win2k-titlebar-btn win2k-close";
  close.setAttribute("aria-label", "Close");
  close.tabIndex = -1;
  bar.append(caption, close);

  const content = document.createElement("div");
  content.className = "win2k-content";
  const message = document.createElement("div");
  message.className = "win2k-msgbox-text";
  const words = document.createElement("span");
  words.id = `win2k-msgbox-text-${ids}`;
  words.textContent = text;
  if (icon) {
    const image = document.createElement("img");
    image.src = Object.hasOwn(ICONS, icon) ? ICONS[/** @type {keyof typeof ICONS} */ (icon)] : icon;
    image.alt = "";
    message.append(image);
  }
  message.append(words);
  const row = document.createElement("div");
  row.className = "win2k-buttons";
  buttons.forEach((label, i) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "win2k-button";
    button.classList.toggle("win2k-default", i === 0);
    button.autofocus = i === 0;
    button.value = label;
    button.textContent = label;
    row.append(button);
  });
  content.append(message, row);
  dialog.append(bar, content);
  dialog.setAttribute("aria-labelledby", caption.id);
  dialog.setAttribute("aria-describedby", words.id);
  document.body.append(dialog);
  try {
    return await openDialog(dialog);
  } finally {
    dialog.remove();
  }
}
