/** Windows 2000 Klondike Solitaire logic and UI. */

export type Suit = "S" | "H" | "D" | "C";
export type Card = { suit: Suit; rank: number; up: boolean };

const SUITS = ["S", "H", "D", "C"] as const;
const SYMBOLS = { S: "♠", H: "♥", D: "♦", C: "♣" } as Record<Suit, string>;
const RANKS = ["", "A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];

export const isRed = (suit: Suit) => suit === "H" || suit === "D";

/** Whether `card` can be placed onto `foundation` pile. */
export function canStackFoundation(card: Card, pile: Card[]) {
  const top = pile.at(-1);
  if (!top) return card.rank === 1;
  return top.suit === card.suit && card.rank === top.rank + 1;
}

/** Whether `card` can be placed onto `tableau` pile. */
export function canStackTableau(card: Card, pile: Card[]) {
  const top = pile.at(-1);
  if (!top) return card.rank === 13;
  return top.up && isRed(top.suit) !== isRed(card.suit) && card.rank === top.rank - 1;
}

/** Pure Klondike Solitaire engine (exported for unit tests). */
export function createSolitaire(rng: () => number = Math.random) {
  let stock: Card[] = [];
  let waste: Card[] = [];
  let foundations: Card[][] = [[], [], [], []];
  let tableau: Card[][] = [[], [], [], [], [], [], []];
  let score = 0;
  let drawCount = 1;
  const undoStack: string[] = [];

  const snapshot = () => JSON.stringify({ stock, waste, foundations, tableau, score });
  const pushUndo = () => {
    undoStack.push(snapshot());
    if (undoStack.length > 50) undoStack.shift();
  };

  const deal = () => {
    const deck: Card[] = [];
    for (const suit of SUITS) {
      for (let rank = 1; rank <= 13; rank++) deck.push({ suit, rank, up: false });
    }
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const a = deck[i];
      const b = deck[j];
      if (a && b) {
        deck[i] = b;
        deck[j] = a;
      }
    }
    stock = [];
    waste = [];
    foundations = [[], [], [], []];
    tableau = [[], [], [], [], [], [], []];
    for (let col = 0; col < 7; col++) {
      for (let r = 0; r <= col; r++) {
        const card = deck.pop();
        if (card) {
          card.up = r === col;
          tableau[col]?.push(card);
        }
      }
    }
    stock = deck;
    score = 0;
    undoStack.length = 0;
  };

  const draw = () => {
    pushUndo();
    if (stock.length === 0) {
      if (waste.length === 0) {
        undoStack.pop();
        return false;
      }
      stock = waste.reverse().map((c) => ({ ...c, up: false }));
      waste = [];
      score = Math.max(0, score - (drawCount === 1 ? 100 : 20));
      return true;
    }
    const n = Math.min(drawCount, stock.length);
    for (let i = 0; i < n; i++) {
      const card = stock.pop();
      if (card) {
        card.up = true;
        waste.push(card);
      }
    }
    return true;
  };

  /** Moves card(s) from source (`"waste"`, `"f0".."f3"`, `"t0".."t6"`) starting at `index` to destination. */
  const move = (from: string, index: number, to: string) => {
    if (from === to) return false;
    const getPile = (id: string) => {
      if (id === "waste") return waste;
      if (id.startsWith("f")) return foundations[Number(id.slice(1))];
      if (id.startsWith("t")) return tableau[Number(id.slice(1))];
      return undefined;
    };
    const src = getPile(from);
    const dst = getPile(to);
    if (!src || !dst || index < 0 || index >= src.length) return false;
    const moving = src.slice(index);
    const lead = moving[0];
    if (!lead?.up) return false;
    if ((from === "waste" || from.startsWith("f")) && moving.length !== 1) return false;
    if (to.startsWith("f")) {
      if (moving.length !== 1 || !canStackFoundation(lead, dst)) return false;
    } else if (to.startsWith("t")) {
      if (!canStackTableau(lead, dst)) return false;
    } else {
      return false;
    }

    pushUndo();
    src.splice(index);
    dst.push(...moving);
    // Flip newly exposed tableau card.
    const exposed = src.at(-1);
    if (from.startsWith("t") && exposed && !exposed.up) {
      exposed.up = true;
      score += 5;
    }
    if (to.startsWith("f")) score += 10;
    else if (from === "waste" && to.startsWith("t")) score += 5;
    else if (from.startsWith("f") && to.startsWith("t")) score = Math.max(0, score - 15);
    return true;
  };

  /** Attempts to auto-move the top card of `from` to any matching foundation. */
  const autoFoundation = (from: string) => {
    const pile = from === "waste" ? waste : from.startsWith("t") ? tableau[Number(from.slice(1))] : undefined;
    if (!pile || pile.length === 0) return false;
    for (let f = 0; f < 4; f++) {
      if (move(from, pile.length - 1, `f${f}`)) return true;
    }
    return false;
  };

  const undo = () => {
    const prev = undoStack.pop();
    if (!prev) return false;
    const parsed = JSON.parse(prev);
    stock = parsed.stock;
    waste = parsed.waste;
    foundations = parsed.foundations;
    tableau = parsed.tableau;
    score = parsed.score;
    return true;
  };

  const won = () => foundations.every((p) => p.length === 13);
  const state = () => ({ stock, waste, foundations, tableau, score, drawCount, won: won() });

  deal();
  return {
    deal,
    draw,
    move,
    autoFoundation,
    undo,
    won,
    state,
    setDrawCount: (n: number) => {
      drawCount = n === 3 ? 3 : 1;
    },
  };
}

/** Wires the Solitaire window in the demo desktop. */
export function solitaire(win: HTMLElement, helpers: { about: () => unknown; close: () => unknown }) {
  const board = win.querySelector("#sol-board");
  const scoreEl = win.querySelector("#sol-score");
  const timeEl = win.querySelector("#sol-time");
  if (!(board instanceof HTMLElement) || !(scoreEl instanceof HTMLElement) || !(timeEl instanceof HTMLElement)) return;

  const game = createSolitaire();
  let picked: { pile: string; index: number } | null = null;
  let seconds = 0;
  let timer = 0;

  const stopClock = () => {
    clearInterval(timer);
    timer = 0;
  };
  const startClock = () => {
    if (timer || game.won()) return;
    timer = window.setInterval(() => {
      if (win.hidden || game.won()) {
        if (game.won()) stopClock();
        return;
      }
      seconds++;
      timeEl.textContent = `Time: ${seconds}`;
    }, 1000);
  };

  const resetGame = () => {
    stopClock();
    game.deal();
    picked = null;
    seconds = 0;
    timeEl.textContent = "Time: 0";
    render();
  };

  const syncPicked = () => {
    for (const el of board.querySelectorAll<HTMLElement>(".sol-card[data-pile]")) {
      const pile = el.dataset.pile ?? "";
      const idx = Number(el.dataset.index);
      const on =
        picked !== null && picked.pile === pile && (pile.startsWith("t") ? idx >= picked.index : idx === picked.index);
      el.classList.toggle("picked", on);
    }
  };

  const cardEl = (card: Card, selected: boolean, pile: string, index: number) => {
    const el = document.createElement("button");
    el.type = "button";
    el.className = card.up ? `sol-card${isRed(card.suit) ? " red" : ""}${selected ? " picked" : ""}` : "sol-card back";
    el.dataset.pile = pile;
    el.dataset.index = String(index);
    if (card.up) {
      const label = `${RANKS[card.rank] ?? ""}${SYMBOLS[card.suit]}`;
      el.setAttribute("aria-label", label);
      const top = document.createElement("span");
      top.className = "sol-corner";
      top.textContent = label;
      const mid = document.createElement("span");
      mid.className = "sol-pip";
      mid.textContent = SYMBOLS[card.suit];
      el.append(top, mid);
    } else {
      el.setAttribute("aria-label", "Face-down card");
    }
    return el;
  };

  const render = () => {
    const { stock, waste, foundations, tableau, score, won } = game.state();
    if (won) stopClock();
    scoreEl.textContent = `Score: ${score}`;
    board.replaceChildren();

    const topRow = document.createElement("div");
    topRow.className = "sol-top";

    // Stock
    const stockSlot = document.createElement("div");
    stockSlot.className = "sol-slot";
    const stockBtn = document.createElement("button");
    stockBtn.type = "button";
    stockBtn.className = stock.length ? "sol-card back" : "sol-card empty";
    stockBtn.textContent = stock.length ? "" : "↻";
    stockBtn.setAttribute("aria-label", stock.length ? `Draw from stock (${stock.length})` : "Restock deck");
    stockBtn.addEventListener("click", () => {
      picked = null;
      startClock();
      game.draw();
      render();
    });
    stockSlot.append(stockBtn);
    topRow.append(stockSlot);

    // Waste
    const wasteSlot = document.createElement("div");
    wasteSlot.className = "sol-slot";
    const topWaste = waste.at(-1);
    if (topWaste) {
      const btn = cardEl(topWaste, picked?.pile === "waste", "waste", waste.length - 1);
      btn.addEventListener("click", () => {
        startClock();
        if (picked?.pile === "waste") {
          picked = null;
        } else {
          picked = { pile: "waste", index: waste.length - 1 };
        }
        syncPicked();
      });
      btn.addEventListener("dblclick", () => {
        startClock();
        picked = null;
        if (game.autoFoundation("waste")) render();
        else syncPicked();
      });
      wasteSlot.append(btn);
    }
    topRow.append(wasteSlot);

    // Spacer
    const spacer = document.createElement("div");
    spacer.className = "sol-spacer";
    topRow.append(spacer);

    // Four Foundations
    for (let f = 0; f < 4; f++) {
      const pile = foundations[f] ?? [];
      const slot = document.createElement("div");
      slot.className = "sol-slot";
      const top = pile.at(-1);
      const btn = top
        ? cardEl(top, picked?.pile === `f${f}`, `f${f}`, pile.length - 1)
        : document.createElement("button");
      if (!top) {
        btn.type = "button";
        btn.className = "sol-card empty";
        btn.textContent = "A";
        btn.setAttribute("aria-label", `Foundation ${f + 1}`);
      }
      btn.addEventListener("click", () => {
        startClock();
        if (picked) {
          if (picked.pile === `f${f}`) {
            picked = null;
            syncPicked();
            return;
          }
          const moved = game.move(picked.pile, picked.index, `f${f}`);
          picked = null;
          if (moved) {
            render();
            return;
          }
        }
        if (top) picked = { pile: `f${f}`, index: pile.length - 1 };
        syncPicked();
      });
      slot.append(btn);
      topRow.append(slot);
    }

    board.append(topRow);

    // Seven Tableau Columns
    const tabRow = document.createElement("div");
    tabRow.className = "sol-tableau";
    for (let col = 0; col < 7; col++) {
      const pile = tableau[col] ?? [];
      const colEl = document.createElement("div");
      colEl.className = "sol-col";
      if (pile.length === 0) {
        const empty = document.createElement("button");
        empty.type = "button";
        empty.className = "sol-card empty";
        empty.textContent = "K";
        empty.setAttribute("aria-label", `Empty column ${col + 1}`);
        empty.addEventListener("click", () => {
          if (picked && game.move(picked.pile, picked.index, `t${col}`)) {
            picked = null;
            render();
          }
        });
        colEl.append(empty);
      } else {
        let offset = 0;
        pile.forEach((card, i) => {
          const isPicked = picked?.pile === `t${col}` && i >= picked.index;
          const btn = cardEl(card, isPicked, `t${col}`, i);
          btn.style.top = `${offset}px`;
          offset += card.up ? 18 : 8;
          btn.addEventListener("click", () => {
            startClock();
            if (!card.up) return;
            if (picked) {
              if (picked.pile === `t${col}` && picked.index === i) {
                picked = null;
                syncPicked();
                return;
              }
              if (game.move(picked.pile, picked.index, `t${col}`)) {
                picked = null;
                render();
                return;
              }
            }
            picked = { pile: `t${col}`, index: i };
            syncPicked();
          });
          if (i === pile.length - 1 && card.up) {
            btn.addEventListener("dblclick", () => {
              startClock();
              picked = null;
              if (game.autoFoundation(`t${col}`)) render();
              else syncPicked();
            });
          }
          colEl.append(btn);
        });
      }
      tabRow.append(colEl);
    }
    board.append(tabRow);

    if (won) {
      const banner = document.createElement("div");
      banner.className = "sol-win";
      banner.textContent = "You win! Deal again from Game > Deal.";
      board.append(banner);
    }
  };

  win.addEventListener("win2k:close", stopClock);

  win.addEventListener("win2k:select", (event) => {
    const act = event.target instanceof HTMLElement ? event.target.dataset.do : "";
    if (act === "deal") resetGame();
    else if (act === "undo") {
      picked = null;
      game.undo();
      render();
    } else if (act === "draw1") {
      game.setDrawCount(1);
      resetGame();
    } else if (act === "draw3") {
      game.setDrawCount(3);
      resetGame();
    } else if (act === "exit") helpers.close();
    else if (act === "about") helpers.about();
  });

  render();
}
