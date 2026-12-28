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
  const out: number[] = [];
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
  press: new URL("../icons/face-press.svg", import.meta.url).href,
  won: new URL("../icons/face-won.svg", import.meta.url).href,
  lost: new URL("../icons/face-lost.svg", import.meta.url).href,
};

export interface Parts {
  /** Gets the cells. */
  field: HTMLElement;
  /** Mines minus flags. */
  left: HTMLElement;
  /** Seconds. */
  time: HTMLElement;
  /** Starts over; its image is the face. */
  again: HTMLElement;
  /** Told how the game ended. */
  status: HTMLElement;
}

export function mines({ field, left, time, again, status }: Parts) {
  const cells: HTMLButtonElement[] = [];
  const index: Map<EventTarget, number> = new Map();
  const faceImg = again.querySelector("img");
  let mined: Set<number> = new Set();
  let started = 0;
  let timer = 0;
  let over = false;
  let flagCount = 0;
  let coveredCount = TOTAL;
  let focused = 0;
  let mood: keyof typeof FACES | "" = "";

  const covered = (i: number) => cells[i]?.classList.contains("covered") ?? false;

  const shown: Map<HTMLElement, number> = new Map();
  /** Three digits, or a minus and two. */
  const show = (counter: HTMLElement, n: number) => {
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

  const count = (i: number) => {
    let n = 0;
    for (const neighbor of NEIGHBORS[i] ?? []) if (mined.has(neighbor)) n++;
    return n;
  };

  const label = (i: number, what: string) =>
    cells[i]?.setAttribute("aria-label", `Row ${Math.floor(i / SIZE) + 1}, column ${(i % SIZE) + 1}, ${what}`);

  const face = (next: keyof typeof FACES) => {
    if (mood === next) return;
    mood = next;
    if (faceImg) faceImg.src = FACES[next];
  };

  const tick = () => {
    const secs = Math.min(999, Math.floor((performance.now() - started) / 1000));
    show(time, secs);
    if (secs >= 999) clearInterval(timer);
  };

  function reset() {
    clearInterval(timer);
    mined = new Set();
    started = 0;
    over = false;
    field.classList.remove("over");
    flagCount = 0;
    coveredCount = TOTAL;
    focused = 0;
    show(time, 0);
    show(left, MINES);
    status.textContent = "";
    face("play");
    for (let i = 0; i < TOTAL; i++) {
      const cell = cells[i] as HTMLButtonElement;
      cell.className = "cell covered";
      cell.textContent = "";
      delete cell.dataset.n;
      cell.tabIndex = i === 0 ? 0 : -1;
      label(i, "covered");
    }
  }

  function begin(safe: number) {
    const near = NEIGHBORS[safe] ?? [];
    const spots: number[] = [];
    for (let i = 0; i < TOTAL; i++) if (i !== safe && !near.includes(i)) spots.push(i);
    while (mined.size < MINES) {
      const [spot = 0] = spots.splice(Math.floor(Math.random() * spots.length), 1);
      mined.add(spot);
    }
    started = performance.now();
    timer = window.setInterval(tick, 1000);
  }

  function finish(won: boolean, hit?: number) {
    over = true;
    field.classList.add("over");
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
    else
      for (const [i, cell] of cells.entries()) {
        if (mined.has(i) || !cell.classList.contains("flag")) continue;
        cell.className = "cell mine wrong";
        label(i, "wrong flag");
      }
    status.textContent = won ? `Cleared in ${shown.get(time)} seconds.` : "That was a mine. The game is over.";
  }

  function dig(i: number) {
    if (over || !covered(i) || cells[i]?.classList.contains("flag")) return;
    if (!started) begin(i);
    if (mined.has(i)) {
      finish(false, i);
      return;
    }
    const queue = [i];
    for (let q = 0; q < queue.length; q++) {
      const at = queue[q] as number;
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

  /** Digs around a number whose mines are all flagged. */
  function chord(i: number) {
    if (covered(i)) return;
    const near = NEIGHBORS[i] ?? [];
    let flagged = 0;
    for (const n of near) if (cells[n]?.classList.contains("flag")) flagged++;
    if (flagged === count(i)) for (const n of near) dig(n);
  }

  function flag(i: number) {
    if (over || !covered(i)) return;
    const on = cells[i]?.classList.toggle("flag") ?? false;
    flagCount += on ? 1 : -1;
    label(i, on ? "flag" : "covered");
    show(left, MINES - flagCount);
  }

  const at = (event: Event) => (event.target ? (index.get(event.target) ?? -1) : -1);
  const go = (i: number) => {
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

  /** Sinks a covered cell, or the covered neighbors of a number, while a button is down on it. */
  let down = -1;
  const press = (i: number) => {
    if (i === down) return;
    for (const cell of field.querySelectorAll(".down")) cell.classList.remove("down");
    down = i;
    if (i < 0) return;
    for (const n of covered(i) ? [i] : (NEIGHBORS[i] ?? [])) if (covered(n)) cells[n]?.classList.add("down");
  };

  let hold = 0;
  let held = false;
  let pressed = -1;
  let lastPointer = "";
  field.addEventListener("pointerdown", (event) => {
    clearTimeout(hold);
    held = false;
    lastPointer = event.pointerType;
    const i = at(event);
    if (!over && event.button === 0) {
      face("press");
      press(i);
      pressed = i;
    }
    if (event.pointerType !== "touch") return;
    hold = window.setTimeout(() => {
      held = true;
      flag(i);
    }, HOLD);
  });
  // Dragged on, the press moves along, and the cell under the pointer counts.
  field.addEventListener("pointermove", (event) => {
    if (pressed >= 0 && event.pointerType !== "touch") press(at(event));
  });
  for (const name of ["pointerup", "pointercancel", "pointerleave"]) {
    field.addEventListener(name, (event) => {
      clearTimeout(hold);
      if (mood === "press") face("play");
      const i = at(event);
      const moved = name === "pointerup" && pressed >= 0 && i >= 0 && i !== pressed;
      press(-1);
      pressed = -1;
      if (moved) play(i); // no cell gets a click
    });
  }
  const play = (i: number) => {
    go(i);
    if (covered(i)) dig(i);
    else chord(i);
  };
  field.addEventListener("click", (event) => {
    const i = at(event);
    if (held) {
      held = false;
      return;
    }
    if (i >= 0) play(i);
  });
  field.addEventListener("contextmenu", (event) => {
    event.preventDefault();
    const i = at(event);
    // A long press has set the flag already.
    if (i >= 0 && !held && lastPointer !== "touch") {
      go(i);
      flag(i);
    }
  });
  field.addEventListener("keydown", (event) => {
    held = false;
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
  field.closest(".win2k-window")?.addEventListener("win2k:close", () => clearInterval(timer));
  again.addEventListener("click", reset);
}
