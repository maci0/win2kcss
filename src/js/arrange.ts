/** What a desktop does with its icons beyond opening them. Use it with `icons()`. */
import { track } from "./drag.js";

/**
 * Adds multi-selection (rubber band, Ctrl+click, Ctrl+A) and mouse drag-to-cell
 * placement to `.win2k-icons`. Uses `aria-selected` on `role="option"` icons and
 * `aria-pressed` otherwise. Call after `icons()`; needs `extras.css`.
 *
 * Fires `win2k:change` (`detail.items`) and cancelable `win2k:move`
 * (`detail.items`, `detail.target` = icon under pointer, if any; preventing
 * reverts the drop).
 */
export function arrange(root: HTMLElement, { signal }: { signal?: AbortSignal } = {}) {
  if (signal?.aborted) {
    const noop = () => {};
    return { select: noop, selected: () => [] as HTMLElement[], arrange: noop };
  }
  /** Cells that icons were dragged to. */
  const spots: Map<HTMLElement, { x: number; y: number }> = new Map();
  let ghosts: HTMLElement[] = [];

  const all = () =>
    ([...root.querySelectorAll(".win2k-icon")] as HTMLElement[]).filter((icon) => !icon.closest("[inert]"));
  /** The grid item an icon is in. */
  const cellOf = (icon: HTMLElement) => {
    let el = icon;
    while (el.parentElement && el.parentElement !== root) el = el.parentElement;
    return el;
  };
  const state = (icon: HTMLElement) => (icon.getAttribute("role") === "option" ? "aria-selected" : "aria-pressed");
  const chosen = (icon: HTMLElement) => icon.getAttribute(state(icon)) === "true";
  const selected = () => all().filter(chosen);

  const select = (list: HTMLElement[], icons = all()) => {
    const want = new Set(list);
    let changed = false;
    for (const icon of icons) {
      const on = want.has(icon);
      if (on !== chosen(icon)) {
        changed = true;
        icon.setAttribute(state(icon), String(on));
      }
    }
    if (changed) root.dispatchEvent(new CustomEvent("win2k:change", { bubbles: true, detail: { items: list } }));
  };

  /** Cell size and count, from the grid of the sheet. */
  const grid = () => {
    const style = getComputedStyle(root);
    const height = Number.parseFloat(style.gridTemplateRows) || 75;
    const width = Number.parseFloat(style.gridAutoColumns) || 75;
    return {
      width,
      height,
      across: Math.max(1, Math.floor(root.clientWidth / width)),
      down: Math.max(1, Math.floor(root.clientHeight / height)),
    };
  };
  const spotOf = (icon: HTMLElement) => {
    const { width, height } = grid();
    const cell = cellOf(icon);
    return { x: Math.round(cell.offsetLeft / width), y: Math.round(cell.offsetTop / height) };
  };

  /** Places icons in saved cells; out-of-bounds cells flow normally until space returns. */
  const place = () => {
    const { across, down } = grid();
    for (const [cell, { x, y }] of spots) {
      if (!cell.isConnected || !root.contains(cell)) {
        spots.delete(cell);
        continue;
      }
      const fits = x < across && y < down;
      cell.style.gridArea = fits ? `${y + 1} / ${x + 1}` : "";
    }
  };

  const drop = (moved: HTMLElement[], dx: number, dy: number) => {
    const { width, height, across, down } = grid();
    for (const cell of [...spots.keys()]) if (!cell.isConnected || !root.contains(cell)) spots.delete(cell);
    // The others stay where they are.
    for (const icon of all()) if (!spots.has(cellOf(icon))) spots.set(cellOf(icon), spotOf(icon));
    const live = moved.filter((icon) => icon.isConnected && root.contains(icon));
    const cells = live.map(cellOf);
    const taken = new Set([...spots].filter(([cell]) => !cells.includes(cell)).map(([, { x, y }]) => `${x},${y}`));
    for (const cell of cells) {
      const from = spots.get(cell);
      if (!from) continue;
      const x = Math.min(Math.max(from.x + Math.round(dx / width), 0), across - 1);
      const y = Math.min(Math.max(from.y + Math.round(dy / height), 0), down - 1);
      const to = taken.has(`${x},${y}`) ? from : { x, y };
      taken.add(`${to.x},${to.y}`);
      spots.set(cell, to);
    }
    place();
  };

  const dragIcons = (icon: HTMLElement, down: PointerEvent) => {
    let [x, y] = [0, 0];
    let moved: HTMLElement[] = [];
    const start = () => {
      moved = selected();
      ghosts = moved.map((from) => {
        const ghost = from.cloneNode(true) as HTMLElement;
        ghost.removeAttribute("id");
        ghost.classList.add("win2k-icon-ghost");
        ghost.inert = true;
        ghost.style.left = `${cellOf(from).offsetLeft}px`;
        ghost.style.top = `${cellOf(from).offsetTop}px`;
        return ghost;
      });
      root.append(...ghosts);
    };
    track(
      icon,
      down,
      (dx, dy) => {
        if (!ghosts.length) start();
        [x, y] = [dx, dy];
        for (const ghost of ghosts) ghost.style.translate = `${dx}px ${dy}px`;
      },
      (keep) => {
        for (const ghost of ghosts) ghost.remove();
        ghosts = [];
        if (!keep) return;
        if (!moved.length) {
          if (!down.ctrlKey && !down.metaKey) select([icon]);
          return;
        }
        const below = document.elementFromPoint(down.clientX + x, down.clientY + y)?.closest(".win2k-icon");
        const target = below instanceof HTMLElement && !moved.includes(below) ? below : null;
        const detail = { items: moved, target };
        const go = root.dispatchEvent(new CustomEvent("win2k:move", { bubbles: true, cancelable: true, detail }));
        if (go) drop(moved, x, y);
      },
      signal,
    );
  };

  const band = (down: PointerEvent) => {
    const box = root.getBoundingClientRect();
    const ox = box.left + root.clientLeft - root.scrollLeft;
    const oy = box.top + root.clientTop - root.scrollTop;
    const items = all();
    const rects = items.map((icon) => icon.getBoundingClientRect());
    const el = document.createElement("div");
    el.className = "win2k-rubber-band";
    const keep = down.ctrlKey || down.metaKey ? selected() : [];
    const keepSet = new Set(keep);
    const before = selected();
    if (!keep.length) select([], items);
    let focused = root.contains(document.activeElement);
    track(
      root,
      down,
      (dx, dy) => {
        if (!el.isConnected) root.append(el);
        const left = Math.max(down.clientX + Math.min(dx, 0), box.left);
        const top = Math.max(down.clientY + Math.min(dy, 0), box.top);
        const right = Math.min(down.clientX + Math.max(dx, 0), box.right);
        const bottom = Math.min(down.clientY + Math.max(dy, 0), box.bottom);
        el.style.left = `${left - ox}px`;
        el.style.top = `${top - oy}px`;
        el.style.width = `${right - left}px`;
        el.style.height = `${bottom - top}px`;
        const next: HTMLElement[] = [];
        for (let i = 0; i < items.length; i++) {
          const icon = items[i] as HTMLElement;
          const rect = rects[i] as DOMRect;
          const hit = rect.left < right && rect.right > left && rect.top < bottom && rect.bottom > top;
          if (hit || keepSet.has(icon)) next.push(icon);
        }
        select(next, items);
        // Focusing one turns selection blue and anchors keyboard navigation.
        if (!focused && next[0]) {
          next[0].focus({ preventScroll: true });
          focused = true;
        }
      },
      (done) => {
        el.remove();
        if (!done) select(before, items);
        const first = selected()[0];
        if (first) first.focus({ preventScroll: true });
        else if (document.activeElement instanceof HTMLElement && root.contains(document.activeElement)) {
          document.activeElement.blur();
        }
      },
      signal,
    );
  };

  select(selected());
  root.addEventListener(
    "pointerdown",
    (event) => {
      const icon = event.target instanceof Element ? event.target.closest(".win2k-icon") : null;
      if (!(icon instanceof HTMLElement)) {
        if (event.button === 0 && event.pointerType === "mouse") band(event);
        else if (event.button === 0) select([]);
        return;
      }
      if (event.ctrlKey || event.metaKey) {
        select(chosen(icon) ? selected().filter((other) => other !== icon) : [...selected(), icon]);
      } else if (!chosen(icon)) select([icon]);
      if (event.button === 0 && event.pointerType === "mouse" && chosen(icon)) dragIcons(icon, event);
    },
    { signal },
  );
  // Keyboard focus selects; pointer already handled it.
  root.addEventListener(
    "focusin",
    (event) => {
      const icon = event.target;
      if (icon instanceof HTMLElement && icon.matches(".win2k-icon:focus-visible") && !chosen(icon)) select([icon]);
    },
    { signal },
  );
  root.addEventListener(
    "keydown",
    (event) => {
      if (event.key.toLowerCase() !== "a" || !(event.ctrlKey || event.metaKey)) return;
      if (event.target instanceof Element && event.target.closest("input, textarea, [contenteditable]")) return;
      select(all());
      event.preventDefault();
    },
    { signal },
  );
  // Prevent native image/link drag from hijacking the pointer.
  root.addEventListener("dragstart", (event) => event.preventDefault(), { signal });
  const observer = new ResizeObserver(place);
  observer.observe(root);
  signal?.addEventListener("abort", () => observer.disconnect());

  return {
    select,
    selected,
    /** Reflows icons from top-left. With `compare`, reorders DOM and grid; without it, lines up in place. */
    arrange: (compare?: (a: HTMLElement, b: HTMLElement) => number) => {
      for (const cell of spots.keys()) cell.style.gridArea = "";
      spots.clear();
      if (!compare) return;
      const focus = document.activeElement;
      root.append(...all().sort(compare).map(cellOf));
      if (focus instanceof HTMLElement && root.contains(focus)) focus.focus({ preventScroll: true });
    },
  };
}
