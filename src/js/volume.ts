/** The volume control of the tray. */

/**
 * Toggles a `.win2k-flyout` containing a `.win2k-trackbar` and optional mute
 * check box from its tray button; closes on second click, Escape, or outside press.
 *
 * Fires `win2k:change` on the flyout (`detail.volume` in 0..1, `detail.muted`),
 * including while dragging.
 */
export function volume(button: HTMLElement, flyout: HTMLElement, { signal }: { signal?: AbortSignal } = {}) {
  const track = flyout.querySelector('input[type="range"]') as HTMLInputElement | null;
  const mute = flyout.querySelector('input[type="checkbox"]') as HTMLInputElement | null;
  if (!track) return;

  const show = (open: boolean) => {
    const inside = flyout.contains(document.activeElement);
    flyout.hidden = !open;
    button.setAttribute("aria-expanded", String(open));
    if (open) track.focus();
    else if (inside) button.focus();
  };
  const state = () => ({ volume: track.valueAsNumber / (Number(track.max) || 100), muted: mute?.checked ?? false });
  const describe = () => {
    const { volume: level, muted } = state();
    track.setAttribute("aria-valuetext", muted ? "Muted" : `${Math.round(level * 100)}%`);
  };

  button.addEventListener("click", () => show(flyout.hidden === true), { signal });
  flyout.addEventListener(
    "input",
    () => {
      describe();
      flyout.dispatchEvent(new CustomEvent("win2k:change", { bubbles: true, detail: state() }));
    },
    { signal },
  );
  document.addEventListener(
    "pointerdown",
    (event) => {
      const at = event.target;
      if (!flyout.hidden && at instanceof Node && !flyout.contains(at) && !button.contains(at)) show(false);
    },
    { signal, capture: true },
  );
  for (const el of [button, flyout]) {
    el.addEventListener(
      "keydown",
      (event) => {
        if (event.key !== "Escape" || flyout.hidden) return;
        event.stopPropagation();
        show(false);
        button.focus();
      },
      { signal },
    );
  }
  flyout.hidden = true;
  button.setAttribute("aria-expanded", "false");
  describe();

  return {
    /** Shows a state that came from elsewhere. Fires nothing. */
    set: ({ volume: level, muted }: { volume?: number; muted?: boolean }) => {
      if (level !== undefined) track.valueAsNumber = level * (Number(track.max) || 100);
      if (muted !== undefined && mute) mute.checked = muted;
      describe();
    },
  };
}
