/** The two small buttons next to a number. */

/** Milliseconds before a held button repeats, and between repeats. */
const HOLD = 400;
const REPEAT = 60;

/**
 * Runs a `.win2k-spinner` (`<input type="number" class="win2k-edit">` with
 * `.win2k-spin-up`/`.win2k-spin-down`). Preserves native arrow keys and
 * `min`/`max`/`step`; buttons emit `input` per step and `change` on release.
 * @param {HTMLElement} root @param {{ signal?: AbortSignal }} [options]
 */
export function spinner(root, { signal } = {}) {
  const field = root.querySelector("input");
  if (!field) return;
  for (const [name, step] of /** @type {const} */ ([
    [".win2k-spin-up", "stepUp"],
    [".win2k-spin-down", "stepDown"],
  ])) {
    const button = root.querySelector(name);
    if (!(button instanceof HTMLButtonElement)) continue;
    // Out of the tab order: the field does the same with the arrow keys.
    button.tabIndex = -1;
    let timer = 0;
    const go = () => {
      const before = field.value;
      field[step]();
      if (field.value !== before) field.dispatchEvent(new Event("input", { bubbles: true }));
    };
    const stop = () => {
      if (!timer) return;
      clearTimeout(timer);
      timer = 0;
      field.dispatchEvent(new Event("change", { bubbles: true }));
    };
    button.addEventListener(
      "pointerdown",
      (event) => {
        if (event.button !== 0 || field.disabled) return;
        event.preventDefault();
        button.setPointerCapture(event.pointerId);
        field.focus({ preventScroll: true });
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
        go();
        field.dispatchEvent(new Event("change", { bubbles: true }));
      },
      { signal },
    );
  }
}
