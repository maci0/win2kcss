/** The two small buttons next to a number. */

/** Milliseconds before a held button repeats, and between repeats. */
const HOLD = 400;
const REPEAT = 60;

/**
 * Runs a `.win2k-spinner` (`<input type="number" class="win2k-edit">` with
 * `.win2k-spin-up`/`.win2k-spin-down`). Preserves native arrow keys and
 * `min`/`max`/`step`; buttons emit `input` per step and `change` on release.
 */
export function spinner(root: HTMLElement, { signal }: { signal?: AbortSignal } = {}) {
  const field = root.querySelector("input");
  if (!field || signal?.aborted) return;
  for (const [name, step] of [
    [".win2k-spin-up", "stepUp"],
    [".win2k-spin-down", "stepDown"],
  ] as const) {
    const button = root.querySelector(name);
    if (!(button instanceof HTMLButtonElement)) continue;
    // Out of the tab order: the field does the same with the arrow keys.
    button.tabIndex = -1;
    let timer = 0;
    let start = "";
    const go = () => {
      if (field.disabled || field.readOnly) return false;
      const before = field.value;
      try {
        field[step]();
      } catch {
        return false;
      }
      if (field.value !== before) {
        field.dispatchEvent(new Event("input", { bubbles: true }));
        return true;
      }
      return false;
    };
    const clear = () => {
      if (!timer) return false;
      clearTimeout(timer);
      timer = 0;
      return true;
    };
    const stop = () => {
      if (!clear()) return;
      if (field.value !== start) field.dispatchEvent(new Event("change", { bubbles: true }));
    };
    signal?.addEventListener("abort", clear);
    button.addEventListener(
      "pointerdown",
      (event) => {
        if (event.button !== 0 || field.disabled || field.readOnly) return;
        event.preventDefault();
        clear();
        try {
          button.setPointerCapture(event.pointerId);
        } catch {
          return;
        }
        field.focus({ preventScroll: true });
        start = field.value;
        go();
        const again = () => {
          go();
          timer = window.setTimeout(again, REPEAT);
        };
        timer = window.setTimeout(again, HOLD);
      },
      { signal },
    );
    button.addEventListener("lostpointercapture", stop, { signal });
    // A click without a pointer comes from a screen reader or a script.
    button.addEventListener(
      "click",
      (event) => {
        if (event.detail !== 0) return;
        if (go()) field.dispatchEvent(new Event("change", { bubbles: true }));
      },
      { signal },
    );
  }
}
