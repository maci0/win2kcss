/** A pointer from press to release. */

/** SM_CXDRAG: how far a pointer goes before it drags. */
const THRESHOLD = 4;

/**
 * Follows a pointer from `pointerdown` until it is released, or Escape or the
 * browser cancels it.
 * @param {HTMLElement} target @param {PointerEvent} down
 * @param {(dx: number, dy: number) => void} move @param {(keep: boolean) => void} done
 */
export function track(target, down, move, done) {
  const ended = new AbortController();
  const options = { signal: ended.signal };
  let moved = false;
  // Capture is released with the next pointer event, too late for Escape, so
  // the drag does not wait for that.
  const end = (/** @type {boolean} */ keep) => {
    ended.abort();
    if (target.hasPointerCapture(down.pointerId)) target.releasePointerCapture(down.pointerId);
    done(keep);
  };
  target.setPointerCapture(down.pointerId);
  // WebKit selects the text a captured pointer passes, and drags it with the next press.
  for (const name of ["selectstart", "dragstart"]) {
    document.addEventListener(name, (event) => event.preventDefault(), options);
  }
  target.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerId !== down.pointerId) return;
      // The release got lost, for example over a browser dialog.
      if (event.buttons === 0) return end(true);
      const [dx, dy] = [event.clientX - down.clientX, event.clientY - down.clientY];
      moved ||= Math.hypot(dx, dy) >= THRESHOLD;
      if (moved) move(dx, dy);
    },
    options,
  );
  target.addEventListener("pointercancel", () => end(false), options);
  target.addEventListener("lostpointercapture", () => end(true), options);
  window.addEventListener(
    "keydown",
    (event) => {
      if (event.key !== "Escape") return;
      event.preventDefault(); // It must not also close a dialog.
      event.stopImmediatePropagation();
      end(false);
    },
    { ...options, capture: true },
  );
}
