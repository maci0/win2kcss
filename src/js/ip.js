/** The four numbers of an IP address in one field. */
import { emit } from "./dom.js";

/**
 * Runs a `.win2k-ip`: four `<input>`s with dots between them. A full number, a dot
 * and a space go on to the next one, arrow keys and Backspace cross the dots, and
 * a pasted address fills all four. Numbers above 255 become 255.
 *
 * Fires `win2k:change` with the `value` when the focus leaves a changed field.
 * @param {HTMLElement} root @param {{ signal?: AbortSignal }} [options]
 * @returns An object whose `value` can be read and set. It is "" until all four are filled.
 */
export function ipAddress(root, { signal } = {}) {
  const parts = [...root.querySelectorAll("input")];
  for (const part of parts) {
    part.inputMode = "decimal";
    part.maxLength = 3;
    part.autocomplete = "off";
  }
  const read = () => (parts.every((part) => part.value) ? parts.map((part) => part.value).join(".") : "");
  /** @param {string} text */
  const write = (text) => {
    const numbers = text.trim().split(".");
    parts.forEach((part, i) => {
      part.value = clean(numbers[i] ?? "");
    });
  };
  const clean = (/** @type {string} */ text) => {
    const digits = text.replace(/\D/g, "").slice(0, 3);
    return digits && String(Math.min(255, Number(digits)));
  };
  /** @param {number} i @param {number} [caret] Leave out to select all. */
  const go = (i, caret) => {
    const part = parts[i];
    part?.focus();
    if (caret === undefined) part?.select();
    else part?.setSelectionRange(caret, caret);
  };
  let last = read();

  root.addEventListener(
    "input",
    (event) => {
      const i = parts.indexOf(/** @type {HTMLInputElement} */ (event.target));
      const part = parts[i];
      if (!part) return;
      const next = /[.\s]$/.test(part.value) && part.value.length > 1; // phones do not name the key they press
      const caret = part.selectionStart;
      const value = clean(part.value);
      if (value !== part.value) {
        part.value = value;
        part.setSelectionRange(caret, caret);
      }
      if (next || (value.length === 3 && caret === 3)) go(i + 1);
    },
    { signal },
  );
  root.addEventListener(
    "keydown",
    (event) => {
      const i = parts.indexOf(/** @type {HTMLInputElement} */ (event.target));
      const part = parts[i];
      if (!part || event.ctrlKey || event.metaKey || event.altKey) return;
      const { key } = event;
      const { selectionStart: from, selectionEnd: to } = part;
      if ((key === "." || key === " ") && part.value) go(i + 1);
      else if (key === "." || key === " ") {
        // An empty number stays where it is.
      } else if (key === "ArrowLeft" && to === 0 && i > 0) go(i - 1, 3);
      else if (key === "Backspace" && to === 0 && i > 0) go(i - 1, 3);
      else if (key === "ArrowRight" && from === part.value.length && i < 3) go(i + 1, 0);
      else return;
      event.preventDefault();
    },
    { signal },
  );
  root.addEventListener(
    "paste",
    (event) => {
      const text = event.clipboardData?.getData("text") ?? "";
      if (!/^\s*\d{1,3}(\.\d{1,3}){3}\s*$/.test(text)) return;
      event.preventDefault();
      write(text);
      go(3, 3);
    },
    { signal },
  );
  root.addEventListener(
    "focusout",
    (event) => {
      if (event.relatedTarget instanceof Node && root.contains(event.relatedTarget)) return;
      const value = read();
      if (value !== last) emit(root, "change", { value });
      last = value;
    },
    { signal },
  );
  // The dots belong to the field as well.
  root.addEventListener("click", (event) => event.target === root && go(3, 3), { signal });

  return {
    get value() {
      return read();
    },
    set value(address) {
      write(address);
      last = read();
    },
  };
}
