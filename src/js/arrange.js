/** What a desktop does with its icons beyond opening them. Use it with `icons()`. */
import { track } from "./drag.js";

/**
 * Adds a selection of several icons to `.win2k-icons`: with a rubber band, Ctrl
 * and a click, or Ctrl+A. A mouse drags the selected icons to other cells. The
 * selection is `aria-selected` on icons with `role="option"` and `aria-pressed`
 * on others. Call it after `icons()`. Needs extras.css.
 *
 * Fires `win2k:change` with `detail.items` when the selection changes, and a
 * cancelable `win2k:move` with `detail.items` and `detail.target` on a drop. The
 * target is the icon below the pointer, if there is one; prevent the event when
 * you did something with it, and the icons go back.
 * @param {HTMLElement} root @param {{ signal?: AbortSignal }} [options]
 */
export function arrange(root, { signal } = {}) {
  /** Cells that icons were dragged to. @type {Map<HTMLElement, { x: number, y: number }>} */
  const spots = new Map();
  /** @type {HTMLElement[]} */
  let ghosts = [];

  const all = () =>
    /** @type {HTMLElement[]} */ ([...root.querySelectorAll(".win2k-icon")]).filter((icon) => !icon.closest("[inert]"));
  /** The grid item an icon is in. @param {HTMLElement} icon */
  const cellOf = (icon) => {
    let el = icon;
    while (el.parentElement && el.parentElement !== root) el = el.parentElement;
    return el;
  };
  /** @param {HTMLElement} icon */
  const state = (icon) => (icon.getAttribute("role") === "option" ? "aria-selected" : "aria-pressed");
  /** @param {HTMLElement} icon */
  const chosen = (icon) => icon.getAttribute(state(icon)) === "true";
  const selected = () => all().filter(chosen);

  /** @param {HTMLElement[]} list */
  const select = (list) => {
    let changed = false;
    for (const icon of all()) {
      const on = list.includes(icon);
      changed ||= on !== chosen(icon);
      icon.setAttribute(state(icon), String(on));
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
  /** @param {HTMLElement} icon */
  const spotOf = (icon) => {
    const { width, height } = grid();
    const cell = cellOf(icon);
    return { x: Math.round(cell.offsetLeft / width), y: Math.round(cell.offsetTop / height) };
  };

  /** Puts icons in their cells. One whose cell is outside flows with the rest until there is room again. */
  const place = () => {
    const { across, down } = grid();
    for (const [cell, { x, y }] of spots) {
      const fits = x < across && y < down;
      cell.style.gridArea = fits ? `${y + 1} / ${x + 1}` : "";
    }
  };

  /** @param {HTMLElement[]} moved @param {number} dx @param {number} dy */
  const drop = (moved, dx, dy) => {
    const { width, height, across, down } = grid();
    // The others stay where they are.
    for (const icon of all()) if (!spots.has(cellOf(icon))) spots.set(cellOf(icon), spotOf(icon));
    const cells = moved.map(cellOf);
    const taken = new Set([...spots].filter(([cell]) => !cells.includes(cell)).map(([, { x, y }]) => `${x},${y}`));
    for (const cell of cells) {
      const from = /** @type {{ x: number, y: number }} */ (spots.get(cell));
      const x = Math.min(Math.max(from.x + Math.round(dx / width), 0), across - 1);
      const y = Math.min(Math.max(from.y + Math.round(dy / height), 0), down - 1);
      const to = taken.has(`${x},${y}`) ? from : { x, y };
      taken.add(`${to.x},${to.y}`);
      spots.set(cell, to);
    }
    place();
  };

  /** @param {HTMLElement} icon @param {PointerEvent} down */
  const dragIcons = (icon, down) => {
    let [x, y] = [0, 0];
    /** @type {HTMLElement[]} */
    let moved = [];
    const start = () => {
      moved = selected();
      ghosts = moved.map((from) => {
        const ghost = /** @type {HTMLElement} */ (from.cloneNode(true));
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
    );
  };

  /** @param {PointerEvent} down */
  const band = (down) => {
    const box = root.getBoundingClientRect();
    const el = document.createElement("div");
    el.className = "win2k-rubber-band";
    const keep = down.ctrlKey || down.metaKey ? selected() : [];
    const before = selected();
    if (!keep.length) select([]);
    track(
      root,
      down,
      (dx, dy) => {
        if (!el.isConnected) root.append(el);
        const left = Math.max(down.clientX + Math.min(dx, 0), box.left);
        const top = Math.max(down.clientY + Math.min(dy, 0), box.top);
        const right = Math.min(down.clientX + Math.max(dx, 0), box.right);
        const bottom = Math.min(down.clientY + Math.max(dy, 0), box.bottom);
        el.style.left = `${left - box.left}px`;
        el.style.top = `${top - box.top}px`;
        el.style.width = `${right - left}px`;
        el.style.height = `${bottom - top}px`;
        select(
          all().filter((icon) => {
            const rect = icon.getBoundingClientRect();
            const hit = rect.left < right && rect.right > left && rect.top < bottom && rect.bottom > top;
            return hit || keep.includes(icon);
          }),
        );
        // Focus on one of them makes the selection blue and gives the keyboard a start.
        if (!root.contains(document.activeElement)) selected()[0]?.focus({ preventScroll: true });
      },
      (done) => {
        el.remove();
        if (!done) select(before);
        const first = selected()[0];
        if (first) first.focus({ preventScroll: true });
        else if (document.activeElement instanceof HTMLElement && root.contains(document.activeElement)) {
          document.activeElement.blur();
        }
      },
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
  // Focus from the keyboard selects; the pointer has done it already.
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
      if (event.key !== "a" || !(event.ctrlKey || event.metaKey)) return;
      select(all());
      event.preventDefault();
    },
    { signal },
  );
  // The browser's own drag of pictures and links would take the pointer away.
  root.addEventListener("dragstart", (event) => event.preventDefault(), { signal });
  const observer = new ResizeObserver(place);
  observer.observe(root);
  signal?.addEventListener("abort", () => observer.disconnect());

  return {
    select,
    selected,
    /**
     * Fills the columns from the top again. With `compare` the icons get that
     * order, on the page too; without it they keep theirs ("Line up").
     * @param {(a: HTMLElement, b: HTMLElement) => number} [compare]
     */
    arrange: (compare) => {
      for (const cell of spots.keys()) cell.style.gridArea = "";
      spots.clear();
      if (!compare) return;
      const focus = document.activeElement;
      root.append(...all().sort(compare).map(cellOf));
      if (focus instanceof HTMLElement && root.contains(focus)) focus.focus({ preventScroll: true });
    },
  };
}
