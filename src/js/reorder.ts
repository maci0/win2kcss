/** Dragging table column headers and toolbar bands into a new order. */
import { closest, el, emit } from "./dom.js";
import { track } from "./drag.js";

/**
 * Lets a `.win2k-table`'s column headers be dragged horizontally to reorder
 * columns. Reorders the header and every body row's cell; Escape cancels.
 * Emits `win2k:move` on `table` with `{ from, to }`.
 */
export function reorderColumns(table: HTMLTableElement, { signal }: { signal?: AbortSignal } = {}) {
  const head = table.tHead;
  if (!head || signal?.aborted) return;
  let suppressClick = false;
  let clearTimer = 0;

  const clearSuppressLater = () => {
    clearTimeout(clearTimer);
    clearTimer = window.setTimeout(() => {
      suppressClick = false;
    }, 0);
  };

  head.addEventListener(
    "click",
    (event) => {
      if (!suppressClick) return;
      suppressClick = false;
      clearTimeout(clearTimer);
      event.preventDefault();
      event.stopImmediatePropagation();
    },
    { signal, capture: true },
  );

  head.addEventListener(
    "pointerdown",
    (down) => {
      if (down.button !== 0) return;
      suppressClick = false;
      clearTimeout(clearTimer);
      const th = closest(down, "th");
      if (!(th instanceof HTMLTableCellElement) || th.closest("table") !== table) return;
      const row = th.parentElement;
      if (!(row instanceof HTMLTableRowElement) || row.cells.length < 2) return;

      const from = th.cellIndex;
      const boxes = [...row.cells].map((cell) => cell.getBoundingClientRect());
      const rect = boxes[from];
      if (!rect) return;

      // Capture on the sort button when pressed so a plain click is not retargeted away from it.
      const button = closest(down, "th > button");
      const capture = button instanceof HTMLElement && button.parentElement === th ? button : th;

      let ghost: HTMLElement | null = null;
      let mark: HTMLElement | null = null;
      let target = from;

      track(
        capture,
        down,
        (dx) => {
          if (!ghost) {
            suppressClick = true;
            ghost = el("div", {
              class: "win2k-header-item win2k-drag-ghost",
              text: th.textContent?.trim() ?? "",
            });
            ghost.style.width = `${rect.width}px`;
            ghost.style.height = `${rect.height}px`;
            ghost.style.top = `${rect.top}px`;
            mark = el("div", { class: "win2k-drop-mark" });
            mark.style.width = "2px";
            mark.style.height = `${rect.height}px`;
            mark.style.top = `${rect.top}px`;
            document.body.append(ghost, mark);
          }
          ghost.style.left = `${rect.left + dx}px`;
          const cx = down.clientX + dx;
          let slot = boxes.length;
          for (let i = 0; i < boxes.length; i++) {
            const b = boxes[i];
            if (b && cx < b.left + b.width / 2) {
              slot = i;
              break;
            }
          }
          target = slot > from ? slot - 1 : slot;
          const x = slot < boxes.length ? (boxes[slot]?.left ?? 0) : (boxes.at(-1)?.right ?? 0);
          if (mark) mark.style.left = `${x - 1}px`;
        },
        (keep) => {
          const dragged = ghost !== null;
          ghost?.remove();
          mark?.remove();
          if (!dragged) return;
          if (capture.hasPointerCapture(down.pointerId)) {
            capture.addEventListener("lostpointercapture", clearSuppressLater, { once: true, signal });
          } else {
            clearSuppressLater();
          }
          if (!keep || target === from) return;
          const moveCell = (r: HTMLTableRowElement) => {
            if (r.cells.length !== boxes.length) return;
            const cell = r.cells[from];
            const ref = r.cells[target];
            if (!cell || !ref || cell === ref) return;
            if (target < from) ref.before(cell);
            else ref.after(cell);
          };
          moveCell(row);
          for (const body of table.tBodies) for (const r of body.rows) moveCell(r);
          if (table.tFoot) for (const r of table.tFoot.rows) moveCell(r);
          emit(table, "move", { from, to: target });
        },
        signal,
      );
    },
    { signal },
  );

  signal?.addEventListener("abort", () => clearTimeout(clearTimer));
}

/**
 * Lets `.win2k-toolbar` bands inside a `.win2k-rebar` be reordered by dragging
 * their `.win2k-gripper`, or with Alt+Arrow keys when a gripper is focused.
 * Escape cancels a drag. Emits `win2k:move` on `rebar` with `{ band, from, to }`.
 */
export function reorderBands(rebar: HTMLElement, { signal }: { signal?: AbortSignal } = {}) {
  if (signal?.aborted) return;
  const bands = () => [...rebar.querySelectorAll(":scope > .win2k-toolbar")] as HTMLElement[];

  for (const band of bands()) {
    const grip = band.querySelector(":scope > .win2k-gripper");
    if (grip instanceof HTMLElement) {
      if (!grip.hasAttribute("tabindex")) grip.tabIndex = 0;
      if (!grip.hasAttribute("role")) grip.setAttribute("role", "button");
      if (!grip.hasAttribute("aria-label")) {
        grip.setAttribute("aria-label", `Move ${band.getAttribute("aria-label") ?? "toolbar"}`);
      }
    }
  }

  const place = (band: HTMLElement, from: number, to: number) => {
    const all = bands();
    const ref = all[to];
    if (!ref || ref === band) return;
    if (to < from) ref.before(band);
    else ref.after(band);
    emit(rebar, "move", { band, from, to });
  };

  rebar.addEventListener(
    "keydown",
    (event) => {
      if (!event.altKey) return;
      const grip = closest(event, ".win2k-gripper");
      const band = grip?.closest(".win2k-toolbar");
      if (!(band instanceof HTMLElement) || band.parentElement !== rebar) return;
      const all = bands();
      const from = all.indexOf(band);
      if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
        if (from <= 0) return;
        event.preventDefault();
        place(band, from, from - 1);
        if (grip instanceof HTMLElement) grip.focus();
      } else if (event.key === "ArrowRight" || event.key === "ArrowDown") {
        if (from < 0 || from >= all.length - 1) return;
        event.preventDefault();
        place(band, from, from + 1);
        if (grip instanceof HTMLElement) grip.focus();
      }
    },
    { signal },
  );

  rebar.addEventListener(
    "pointerdown",
    (down) => {
      if (down.button !== 0) return;
      const grip = closest(down, ".win2k-gripper");
      const band = grip?.closest(".win2k-toolbar");
      if (!(grip instanceof HTMLElement) || !(band instanceof HTMLElement) || band.parentElement !== rebar) return;
      const all = bands();
      if (all.length < 2) return;
      const from = all.indexOf(band);
      const boxes = all.map((b) => b.getBoundingClientRect());
      const rect = boxes[from];
      if (!rect) return;

      let ghost: HTMLElement | null = null;
      let mark: HTMLElement | null = null;
      let target = from;

      track(
        grip,
        down,
        (dx, dy) => {
          if (!ghost) {
            ghost = band.cloneNode(true) as HTMLElement;
            ghost.removeAttribute("id");
            for (const dup of ghost.querySelectorAll("[id]")) dup.removeAttribute("id");
            for (const radio of ghost.querySelectorAll('input[type="radio"][name]')) radio.removeAttribute("name");
            ghost.inert = true;
            ghost.setAttribute("aria-hidden", "true");
            ghost.classList.add("win2k-drag-ghost");
            ghost.style.width = `${rect.width}px`;
            ghost.style.height = `${rect.height}px`;
            mark = el("div", { class: "win2k-drop-mark" });
            document.body.append(ghost, mark);
          }
          ghost.style.left = `${rect.left + dx}px`;
          ghost.style.top = `${rect.top + dy}px`;
          const cx = down.clientX + dx;
          const cy = down.clientY + dy;
          let best = from;
          let bestDist = Number.POSITIVE_INFINITY;
          for (let i = 0; i < boxes.length; i++) {
            const b = boxes[i];
            if (!b) continue;
            const d = Math.hypot(cx - (b.left + b.width / 2), cy - (b.top + b.height / 2));
            if (d < bestDist) {
              bestDist = d;
              best = i;
            }
          }
          target = best;
          const tb = boxes[best];
          if (mark && tb) {
            mark.style.left = `${best > from ? tb.right - 3 : tb.left}px`;
            mark.style.top = `${tb.top}px`;
            mark.style.width = "3px";
            mark.style.height = `${tb.height}px`;
          }
        },
        (keep) => {
          ghost?.remove();
          mark?.remove();
          if (keep && target !== from) place(band, from, target);
        },
        signal,
      );
    },
    { signal },
  );
}
