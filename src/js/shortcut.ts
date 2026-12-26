/** A field that records a key combination. */

const NAMES = {
  " ": "Space",
  ArrowUp: "Up",
  ArrowDown: "Down",
  ArrowLeft: "Left",
  ArrowRight: "Right",
  PageUp: "Page Up",
  PageDown: "Page Down",
  Insert: "Insert",
  Delete: "Delete",
  Home: "Home",
  End: "End",
} as Record<string, string>;

/** The key without what Shift and Alt make of it. */
function keyOf({ key, code }: KeyboardEvent) {
  if (/^F\d+$/.test(key)) return key;
  if (/^Digit\d$/.test(code)) return code.slice(5);
  if (/^Numpad\d$/.test(code) && key.length === 1) return `Num ${code.slice(6)}`;
  if (key === "Dead") return /^Key(.)$/.exec(code)?.[1] ?? "";
  if (key.length > 1 || key === " ") return NAMES[key] ?? "";
  return /[a-z]/i.test(key) ? key.toUpperCase() : (/^Key(.)$/.exec(code)?.[1] ?? key);
}

/**
 * The combination of a `keydown` event as `shortcutKey()` writes it, such as
 * "Ctrl + Alt + K". Compare it with a saved one to act on it.
 * @returns The name, or "" while only Ctrl, Shift or Alt is down.
 */
export function shortcutOf(event: KeyboardEvent): string {
  const key = keyOf(event);
  if (!key) return "";
  const { ctrlKey, shiftKey, altKey, metaKey } = event;
  return [ctrlKey && "Ctrl", shiftKey && "Shift", altKey && "Alt", metaKey && "Meta", key].filter(Boolean).join(" + ");
}

/**
 * Turns a read-only `<input class="win2k-edit">` into a shortcut key field. A letter or
 * digit without Ctrl or Alt gets both, so that typing stays possible; Backspace
 * and Delete leave "None". Tab and Escape keep their use. The input fires `change`.
 */
export function shortcutKey(input: HTMLInputElement, { signal }: { signal?: AbortSignal } = {}) {
  if (signal?.aborted) return;
  input.readOnly = true;
  input.value ||= "None";
  input.addEventListener(
    "keydown",
    (event) => {
      const { key, ctrlKey, altKey, metaKey } = event;
      if (["Tab", "Escape", "Enter"].includes(key)) return;
      const bare = !ctrlKey && !altKey && !metaKey;
      let name = shortcutOf(event);
      if (bare && !event.shiftKey && [" ", "Backspace", "Delete"].includes(key)) name = "None";
      else if (bare && key.length === 1 && name)
        name = `Ctrl + ${event.shiftKey ? "Shift + " : ""}Alt + ${name.split(" + ").at(-1)}`;
      event.preventDefault();
      if (!name || name === input.value) return;
      input.value = name;
      for (const type of ["input", "change"]) input.dispatchEvent(new Event(type, { bubbles: true }));
    },
    { signal },
  );
}
