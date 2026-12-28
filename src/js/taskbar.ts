/** Resizable multi-row and auto-hiding taskbar behavior. */
import { el, emit } from "./dom.js";
import { track } from "./drag.js";

/** Height of the bar beyond its rows. */
const PAD = 3;

/**
 * Adds top-edge resizing (snapping to row multiples) and optional auto-hiding to
 * a `.win2k-taskbar`. Resizing emits bubbling `win2k:resize` with `{ rows, height }`.
 * @returns Controls for rows and auto-hide.
 */
export function taskbar(
  bar: HTMLElement,
  {
    autohide = false,
    resizable = true,
    maxRows = 4,
    signal,
  }: { autohide?: boolean; resizable?: boolean; maxRows?: number; signal?: AbortSignal } = {},
): { setAutoHide: (on: boolean) => void; setRows: (rows: number) => void; rows: () => number } {
  let rowCount = Math.max(1, Number(bar.dataset.rows) || 1);
  if (signal?.aborted) return { setAutoHide: () => {}, setRows: () => {}, rows: () => rowCount };
  let auto = autohide || bar.hasAttribute("data-autohide");
  let hideTimer = 0;

  const setRows = (n: number, fire: boolean = false) => {
    const next = Math.max(1, Math.min(maxRows, Math.round(n)));
    rowCount = next;
    if (next > 1) {
      bar.dataset.rows = String(next);
      bar.style.setProperty("--win2k-taskbar-rows", String(next));
    } else {
      delete bar.dataset.rows;
      bar.style.removeProperty("--win2k-taskbar-rows");
    }
    if (fire) emit(bar, "resize", { rows: next, height: bar.offsetHeight });
  };

  const keepOpen = () =>
    bar.matches(":hover") || bar.matches(":focus-within") || bar.querySelector('[aria-expanded="true"]') !== null;

  const show = () => {
    clearTimeout(hideTimer);
    delete bar.dataset.hidden;
  };
  const scheduleHide = () => {
    clearTimeout(hideTimer);
    if (!auto) return;
    hideTimer = window.setTimeout(() => {
      if (auto && !keepOpen()) bar.dataset.hidden = "true";
    }, 350);
  };

  const setAutoHide = (on: boolean) => {
    auto = on;
    clearTimeout(hideTimer);
    if (on) {
      bar.setAttribute("data-autohide", "");
      scheduleHide();
    } else {
      bar.removeAttribute("data-autohide");
      delete bar.dataset.hidden;
    }
  };

  let handle: HTMLElement | null = null;
  if (resizable) {
    handle = el("div", { class: "win2k-taskbar-handle", "aria-hidden": "true" });
    bar.prepend(handle);
    handle.addEventListener(
      "pointerdown",
      (down) => {
        if (down.button !== 0) return;
        const startRows = rowCount;
        const startHeight = bar.offsetHeight;
        const row = (startHeight - PAD) / startRows;
        let current = startRows;
        track(
          handle as HTMLElement,
          down,
          (_dx, dy) => {
            const limit = Math.max(1, Math.min(maxRows, Math.floor((window.innerHeight / 2 - PAD) / row)));
            const snapped = Math.max(1, Math.min(limit, startRows - Math.round(dy / row)));
            if (snapped !== current) {
              current = snapped;
              setRows(snapped, true);
            }
          },
          (keep) => {
            if (!keep) setRows(startRows, true);
          },
          signal,
        );
      },
      { signal },
    );
  }

  bar.addEventListener("pointerenter", show, { signal });
  bar.addEventListener("pointerleave", scheduleHide, { signal });
  bar.addEventListener("focusin", show, { signal });
  bar.addEventListener("focusout", scheduleHide, { signal });
  document.addEventListener(
    "pointermove",
    (event) => {
      if (!auto) return;
      if (event.clientY >= window.innerHeight - 4) {
        show();
        scheduleHide();
      }
    },
    { signal, passive: true },
  );

  setRows(rowCount, false);
  if (auto) setAutoHide(true);

  signal?.addEventListener("abort", () => {
    clearTimeout(hideTimer);
    handle?.remove();
    delete bar.dataset.hidden;
  });

  return {
    setAutoHide,
    setRows: (n) => setRows(n, true),
    rows: () => rowCount,
  };
}
