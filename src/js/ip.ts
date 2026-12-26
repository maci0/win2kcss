/** The four numbers of an IP address in one field. */
import { emit } from "./dom.js";

/**
 * Runs a `.win2k-ip`: four `<input>`s with dots between them. A full number, a dot
 * and a space go on to the next one, arrow keys and Backspace cross the dots, and
 * a pasted address fills all four. Numbers above 255 become 255.
 *
 * Fires `win2k:change` with the `value` when the focus leaves a changed field.
 * @returns An object whose `value` can be read and set. It is "" until all four are filled.
 */
export function ipAddress(root: HTMLElement, { signal }: { signal?: AbortSignal } = {}) {
  const parts = [...root.querySelectorAll("input")];
  const read = () => (parts.every((part) => part.value) ? parts.map((part) => part.value).join(".") : "");
  const clean = (text: string) => {
    const digits = text.replace(/\D/g, "").slice(0, 3);
    return digits && String(Math.min(255, Number(digits)));
  };
  const write = (text: string) => {
    const numbers = text.trim().split(".");
    parts.forEach((part, i) => {
      part.value = clean(numbers[i] ?? "");
    });
  };
  if (signal?.aborted) {
    return {
      get value() {
        return read();
      },
      set value(address) {
        write(address);
      },
    };
  }
  for (const part of parts) {
    part.inputMode = "decimal";
    part.maxLength = 3;
    part.autocomplete = "off";
  }
  const go = (i: number, caret?: number) => {
    const part = parts[i];
    part?.focus();
    if (caret === undefined) part?.select();
    else part?.setSelectionRange(caret, caret);
  };
  let last = read();

  root.addEventListener(
    "input",
    (event) => {
      const i = parts.indexOf(event.target as HTMLInputElement);
      const part = parts[i];
      if (!part) return;
      const raw = part.value;
      const caret = part.selectionStart ?? raw.length;
      const value = clean(raw);
      const next = /[.\s]$/.test(raw) && value.length > 0; // phones do not name the key they press
      if (value !== raw) {
        const before = raw.slice(0, caret).replace(/\D/g, "").length;
        const pos = Math.min(value.length, before);
        part.value = value;
        part.setSelectionRange(pos, pos);
      }
      if (next || (value.length === 3 && (part.selectionStart ?? 0) === 3)) go(i + 1);
    },
    { signal },
  );
  root.addEventListener(
    "keydown",
    (event) => {
      const i = parts.indexOf(event.target as HTMLInputElement);
      const part = parts[i];
      if (!part || event.ctrlKey || event.metaKey || event.altKey) return;
      const { key } = event;
      const { selectionStart: from, selectionEnd: to } = part;
      if ((key === "." || key === " ") && part.value) go(i + 1);
      else if (key === "." || key === " ") {
        // An empty number stays where it is.
      } else if (key === "ArrowLeft" && !event.shiftKey && to === 0 && i > 0) go(i - 1, 3);
      else if (key === "Backspace" && from === 0 && to === 0 && i > 0) go(i - 1, 3);
      else if (key === "ArrowRight" && !event.shiftKey && from === part.value.length && i < 3) go(i + 1, 0);
      else return;
      event.preventDefault();
    },
    { signal },
  );
  root.addEventListener(
    "paste",
    (event) => {
      if (parts.some((part) => part.disabled || part.readOnly)) return;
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
