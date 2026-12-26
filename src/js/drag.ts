/** Dragging, for the other modules. Not part of the API. */

/** SM_CXDRAG: how far a pointer goes before it drags. */
const THRESHOLD = 4;

/**
 * Tracks a pointer from `pointerdown` until release, Escape, or browser cancel;
 * invokes `move(dx, dy)` once movement passes `THRESHOLD`.
 */
export function track(
  target: HTMLElement,
  down: PointerEvent,
  move: (dx: number, dy: number) => void,
  done: (keep: boolean) => void,
  signal?: AbortSignal,
) {
  if (!down.isPrimary || signal?.aborted) return;
  try {
    target.setPointerCapture(down.pointerId);
  } catch {
    return;
  }
  const ended = new AbortController();
  const options = { signal: ended.signal };
  let moved = false;
  let finished = false;
  const end = (keep: boolean) => {
    if (finished) return;
    finished = true;
    ended.abort();
    done(keep);
  };
  // Prevent WebKit text selection during drag (subsequent press would drag selected text).
  const pressed = new AbortController();
  for (const name of ["selectstart", "dragstart"]) {
    document.addEventListener(name, (event) => event.preventDefault(), { signal: pressed.signal });
  }
  const release = (event: PointerEvent) => {
    if (event.pointerId !== down.pointerId) return;
    pressed.abort();
    end(true);
  };
  document.addEventListener("lostpointercapture", release, { signal: pressed.signal });
  signal?.addEventListener(
    "abort",
    () => {
      pressed.abort();
      end(false);
    },
    options,
  );
  target.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerId !== down.pointerId) return;
      // The release got lost, for example over a browser dialog.
      if (event.buttons === 0) {
        if (target.hasPointerCapture(event.pointerId)) target.releasePointerCapture(event.pointerId);
        pressed.abort();
        return end(true);
      }
      const [dx, dy] = [event.clientX - down.clientX, event.clientY - down.clientY];
      moved ||= Math.hypot(dx, dy) >= THRESHOLD;
      if (moved) move(dx, dy);
    },
    options,
  );
  target.addEventListener(
    "pointercancel",
    (event) => {
      if (event.pointerId !== down.pointerId) return;
      pressed.abort();
      end(false);
    },
    options,
  );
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
