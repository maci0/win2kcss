/** Cascade and Tile, for the windows of a desktop or of a window. */
import { area, isMaximized, place, toggleMaximize } from "./window.js";

/** Cascade step (title bar + frame). */
const STEP = 22;
/** Narrowest tile: icon, three touch-sized buttons, and a few letters. */
const NARROW = 160;

/** Non-maximizable windows cannot resize and only move. */
function put(win: HTMLElement, { left, top, ...size }: { left: number; top: number; width: number; height: number }) {
  const sizes = win.querySelector(":scope > .win2k-titlebar :is(.win2k-maximize, .win2k-restore)");
  place(win, sizes ? { left, top, ...size } : { left, top });
}

/** Visible restored windows paired with their container rect. */
function restored(windows: HTMLElement[]) {
  const shown = windows.filter((win) => !win.hidden && !win.matches(".win2k-minimized"));
  for (const win of shown) if (isMaximized(win)) toggleMaximize(win, false);
  const { width, height } = shown[0] ? area(shown[0]) : { width: 0, height: 0 };
  return { shown, width, height };
}

/** Lays windows over each other from the top left, so that every title bar shows. */
export function cascade(windows: HTMLElement[]) {
  const { shown, width, height } = restored(windows);
  // Starts again at the top when the next one would be too low.
  const row = Math.max(1, Math.floor((height * 0.3) / STEP));
  shown.forEach((win, i) => {
    const at = (i % row) * STEP;
    put(win, { left: at, top: at, width: width * 0.7, height: height * 0.7 });
  });
}

/** Lays windows beside each other without gaps. None is narrower than 160px, so titles stay readable. */
export function tile(windows: HTMLElement[], direction: "horizontal" | "vertical" = "horizontal") {
  const { shown, width, height } = restored(windows);
  const few = Math.floor(Math.sqrt(shown.length));
  const vertical = direction === "vertical";
  const columns = Math.max(1, Math.floor(width / NARROW));
  // Up to three windows form one row or column; more form a grid.
  const wanted = shown.length > 3 ? few : 1;
  const lines = vertical ? Math.max(wanted, Math.ceil(shown.length / columns)) : Math.min(wanted, columns);
  for (let line = 0, i = 0; line < lines; line++) {
    const count = Math.floor((shown.length + line) / lines);
    for (let n = 0; n < count; n++, i++) {
      const win = shown[i];
      if (!win) return;
      const across = [
        Math.round((line * (vertical ? height : width)) / lines),
        Math.round(((line + 1) * (vertical ? height : width)) / lines),
      ];
      const along = [
        Math.round((n * (vertical ? width : height)) / count),
        Math.round(((n + 1) * (vertical ? width : height)) / count),
      ];
      const [x, y] = vertical ? [along, across] : [across, along];
      const [left = 0, right = 0] = x;
      const [top = 0, bottom = 0] = y;
      put(win, { left, top, width: right - left, height: bottom - top });
    }
  }
}
