/** Mines, 9 by 9 with 10 mines. The first dig is always safe. */

const SIZE = 9;
const MINES = 10;
/** How long a finger rests to set a flag. */
const HOLD = 400;

/**
 * @typedef {object} Parts
 * @property {HTMLElement} field Gets the cells.
 * @property {HTMLElement} left Mines minus flags.
 * @property {HTMLElement} time Seconds.
 * @property {HTMLElement} again Starts over; its image is the face.
 * @property {HTMLElement} status Told how the game ended.
 */

/** @param {Parts} parts */
export function mines({ field, left, time, again, status }) {
  /** @type {HTMLButtonElement[]} */
  const cells = [];
  /** @type {Set<number>} */
  let mined = new Set();
  let started = 0;
  let timer = 0;
  let over = false;

  const flags = () => cells.filter((cell) => cell.classList.contains("flag")).length;
  const covered = (/** @type {number} */ i) => cells[i]?.classList.contains("covered") ?? false;
  const digits = (/** @type {number} */ n) => (n < 0 ? `-${String(-n).padStart(2, "0")}` : String(n).padStart(3, "0"));

  /** @param {number} i */
  const around = (i) => {
    const [x, y] = [i % SIZE, Math.floor(i / SIZE)];
    return [-1, 0, 1]
      .flatMap((dy) => [-1, 0, 1].map((dx) => [x + dx, y + dy]))
      .filter(([a = 0, b = 0]) => a >= 0 && b >= 0 && a < SIZE && b < SIZE && (a !== x || b !== y))
      .map(([a = 0, b = 0]) => b * SIZE + a);
  };
  const count = (/** @type {number} */ i) => around(i).filter((n) => mined.has(n)).length;

  /** @param {number} i @param {string} what */
  const label = (i, what) =>
    cells[i]?.setAttribute("aria-label", `Row ${Math.floor(i / SIZE) + 1}, column ${(i % SIZE) + 1}, ${what}`);

  /** @param {"play" | "won" | "lost"} mood */
  const face = (mood) => {
    const image = again.querySelector("img");
    if (image) image.src = new URL(`../icons/face-${mood}.svg`, import.meta.url).href;
  };

  const tick = () => {
    time.textContent = digits(Math.min(999, Math.floor((performance.now() - started) / 1000)));
  };

  function reset() {
    clearInterval(timer);
    mined = new Set();
    started = 0;
    over = false;
    time.textContent = "000";
    left.textContent = digits(MINES);
    status.textContent = "";
    face("play");
    cells.forEach((cell, i) => {
      cell.className = "cell covered";
      cell.textContent = "";
      delete cell.dataset.n;
      cell.tabIndex = i === 0 ? 0 : -1;
      label(i, "covered");
    });
  }

  /** @param {number} safe */
  function begin(safe) {
    const spots = cells.map((_, i) => i).filter((i) => i !== safe && !around(safe).includes(i));
    while (mined.size < MINES) {
      const [spot = 0] = spots.splice(Math.floor(Math.random() * spots.length), 1);
      mined.add(spot);
    }
    started = performance.now();
    timer = window.setInterval(tick, 1000);
  }

  /** @param {boolean} won @param {number} [hit] */
  function finish(won, hit) {
    over = true;
    clearInterval(timer);
    face(won ? "won" : "lost");
    for (const i of mined) {
      const cell = cells[i];
      if (!cell) continue;
      if (won) {
        cell.classList.add("flag");
        label(i, "flag");
      } else if (!cell.classList.contains("flag")) {
        cell.classList.remove("covered");
        cell.classList.add("mine");
        cell.classList.toggle("hit", i === hit);
        label(i, "mine");
      }
    }
    if (won) left.textContent = "000";
    status.textContent = won ? `Cleared in ${Number(time.textContent)} seconds.` : "That was a mine. The game is over.";
  }

  /** @param {number} i */
  function dig(i) {
    if (over || !covered(i) || cells[i]?.classList.contains("flag")) return;
    if (!started) begin(i);
    if (mined.has(i)) {
      finish(false, i);
      return;
    }
    const queue = [i];
    for (const at of queue) {
      const cell = cells[at];
      if (!cell || !covered(at) || cell.classList.contains("flag")) continue;
      const n = count(at);
      cell.classList.remove("covered");
      cell.textContent = n ? String(n) : "";
      if (n) cell.dataset.n = String(n);
      label(at, n ? String(n) : "empty");
      if (!n) queue.push(...around(at));
    }
    if (cells.filter((cell) => cell.classList.contains("covered")).length === MINES) finish(true);
  }

  /** Digs around a number whose mines are all flagged. @param {number} i */
  function chord(i) {
    const near = around(i);
    const flagged = near.filter((n) => cells[n]?.classList.contains("flag")).length;
    if (!covered(i) && flagged === count(i)) for (const n of near) dig(n);
  }

  /** @param {number} i */
  function flag(i) {
    if (over || !covered(i)) return;
    const on = cells[i]?.classList.toggle("flag") ?? false;
    label(i, on ? "flag" : "covered");
    left.textContent = digits(MINES - flags());
  }

  /** @param {Event} event */
  const at = (event) => cells.indexOf(/** @type {HTMLButtonElement} */ (event.target));
  /** @param {number} i */
  const go = (i) => {
    cells.forEach((cell, n) => {
      cell.tabIndex = n === i ? 0 : -1;
    });
    cells[i]?.focus();
  };

  for (let i = 0; i < SIZE * SIZE; i++) {
    const cell = document.createElement("button");
    cell.type = "button";
    cells.push(cell);
  }
  field.replaceChildren(...cells);
  reset();

  let hold = 0;
  let held = false;
  field.addEventListener("pointerdown", (event) => {
    held = false;
    if (event.pointerType !== "touch") return;
    const i = at(event);
    hold = window.setTimeout(() => {
      held = true;
      flag(i);
    }, HOLD);
  });
  for (const name of ["pointerup", "pointercancel", "pointerleave"]) {
    field.addEventListener(name, () => clearTimeout(hold));
  }
  field.addEventListener("click", (event) => {
    const i = at(event);
    if (i < 0 || held) return;
    go(i);
    if (covered(i)) dig(i);
    else chord(i);
  });
  field.addEventListener("contextmenu", (event) => {
    event.preventDefault();
    const i = at(event);
    // A long press has set the flag already.
    if (i >= 0 && !held && !(event instanceof PointerEvent && event.pointerType === "touch")) {
      go(i);
      flag(i);
    }
  });
  field.addEventListener("keydown", (event) => {
    const i = at(event);
    if (i < 0) return;
    const [x, y] = [i % SIZE, Math.floor(i / SIZE)];
    const { key } = event;
    if (key === "ArrowLeft" && x > 0) go(i - 1);
    else if (key === "ArrowRight" && x < SIZE - 1) go(i + 1);
    else if (key === "ArrowUp" && y > 0) go(i - SIZE);
    else if (key === "ArrowDown" && y < SIZE - 1) go(i + SIZE);
    else if (key.toLowerCase() === "f") flag(i);
    else return;
    event.preventDefault();
  });
  again.addEventListener("click", reset);
}
