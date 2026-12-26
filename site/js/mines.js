/** Mines, 9 by 9 with 10 mines. The first dig is always safe. */

const SIZE = 9;
const TOTAL = SIZE * SIZE;
const MINES = 10;
/** How long a finger rests to set a flag. */
const HOLD = 400;

/** Precomputed neighbor indices for each cell. */
const NEIGHBORS = Array.from({ length: TOTAL }, (_, i) => {
  const x = i % SIZE;
  const y = Math.floor(i / SIZE);
  /** @type {number[]} */
  const out = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue;
      const nx = x + dx;
      const ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < SIZE && ny < SIZE) out.push(ny * SIZE + nx);
    }
  }
  return out;
});

const FACES = {
  play: new URL("../icons/face-play.svg", import.meta.url).href,
  won: new URL("../icons/face-won.svg", import.meta.url).href,
  lost: new URL("../icons/face-lost.svg", import.meta.url).href,
};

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
  /** @type {Map<EventTarget, number>} */
  const index = new Map();
  const faceImg = again.querySelector("img");
  /** @type {Set<number>} */
  let mined = new Set();
  let started = 0;
  let timer = 0;
  let over = false;
  let flagCount = 0;
  let coveredCount = TOTAL;
  let focused = 0;
  /** @type {"play" | "won" | "lost" | ""} */
  let mood = "";

  const covered = (/** @type {number} */ i) => cells[i]?.classList.contains("covered") ?? false;

  /** @type {Map<HTMLElement, number>} */
  const shown = new Map();
  /** Three digits, or a minus and two. @param {HTMLElement} counter @param {number} n */
  const show = (counter, n) => {
    if (shown.get(counter) === n) return;
    shown.set(counter, n);
    const digits = n < 0 ? `-${String(-n).padStart(2, "0")}` : String(n).padStart(3, "0");
    counter.replaceChildren(
      ...[...digits].map((digit) => {
        const el = document.createElement("span");
        el.className = "digit";
        el.dataset.n = digit;
        el.textContent = digit;
        return el;
      }),
    );
  };

  /** @param {number} i */
  const count = (i) => {
    let n = 0;
    for (const neighbor of NEIGHBORS[i] ?? []) if (mined.has(neighbor)) n++;
    return n;
  };

  /** @param {number} i @param {string} what */
  const label = (i, what) =>
    cells[i]?.setAttribute("aria-label", `Row ${Math.floor(i / SIZE) + 1}, column ${(i % SIZE) + 1}, ${what}`);

  /** @param {"play" | "won" | "lost"} next */
  const face = (next) => {
    if (mood === next) return;
    mood = next;
    if (faceImg) faceImg.src = FACES[next];
  };

  const tick = () => {
    show(time, Math.min(999, Math.floor((performance.now() - started) / 1000)));
  };

  function reset() {
    clearInterval(timer);
    mined = new Set();
    started = 0;
    over = false;
    flagCount = 0;
    coveredCount = TOTAL;
    focused = 0;
    show(time, 0);
    show(left, MINES);
    status.textContent = "";
    face("play");
    for (let i = 0; i < TOTAL; i++) {
      const cell = /** @type {HTMLButtonElement} */ (cells[i]);
      cell.className = "cell covered";
      cell.textContent = "";
      delete cell.dataset.n;
      cell.tabIndex = i === 0 ? 0 : -1;
      label(i, "covered");
    }
  }

  /** @param {number} safe */
  function begin(safe) {
    const near = NEIGHBORS[safe] ?? [];
    /** @type {number[]} */
    const spots = [];
    for (let i = 0; i < TOTAL; i++) if (i !== safe && !near.includes(i)) spots.push(i);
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
    if (won) show(left, 0);
    status.textContent = won ? `Cleared in ${shown.get(time)} seconds.` : "That was a mine. The game is over.";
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
    for (let q = 0; q < queue.length; q++) {
      const at = /** @type {number} */ (queue[q]);
      const cell = cells[at];
      if (!cell?.classList.contains("covered") || cell.classList.contains("flag")) continue;
      const n = count(at);
      cell.classList.remove("covered");
      coveredCount--;
      cell.textContent = n ? String(n) : "";
      if (n) cell.dataset.n = String(n);
      label(at, n ? String(n) : "empty");
      if (!n) {
        for (const neighbor of NEIGHBORS[at] ?? []) queue.push(neighbor);
      }
    }
    if (coveredCount === MINES) finish(true);
  }

  /** Digs around a number whose mines are all flagged. @param {number} i */
  function chord(i) {
    if (covered(i)) return;
    const near = NEIGHBORS[i] ?? [];
    let flagged = 0;
    for (const n of near) if (cells[n]?.classList.contains("flag")) flagged++;
    if (flagged === count(i)) for (const n of near) dig(n);
  }

  /** @param {number} i */
  function flag(i) {
    if (over || !covered(i)) return;
    const on = cells[i]?.classList.toggle("flag") ?? false;
    flagCount += on ? 1 : -1;
    label(i, on ? "flag" : "covered");
    show(left, MINES - flagCount);
  }

  /** @param {Event} event */
  const at = (event) => (event.target ? (index.get(event.target) ?? -1) : -1);
  /** @param {number} i */
  const go = (i) => {
    if (focused !== i) {
      const prev = cells[focused];
      if (prev) prev.tabIndex = -1;
      const next = cells[i];
      if (next) next.tabIndex = 0;
      focused = i;
    }
    cells[i]?.focus();
  };

  const frag = document.createDocumentFragment();
  for (let i = 0; i < TOTAL; i++) {
    const cell = document.createElement("button");
    cell.type = "button";
    cells.push(cell);
    index.set(cell, i);
    frag.append(cell);
  }
  field.replaceChildren(frag);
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
    const x = i % SIZE;
    const y = Math.floor(i / SIZE);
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
