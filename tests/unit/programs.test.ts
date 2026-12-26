import { describe, expect, test } from "bun:test";
import { createCalculator } from "../../site/js/calc.js";
import { canStackFoundation, canStackTableau, createSolitaire } from "../../site/js/solitaire.js";

describe("Calculator engine", () => {
  test("performs basic arithmetic, chaining, and repeated equals", () => {
    const c = createCalculator();
    for (const k of ["1", "2", "+", "8", "="]) c.press(k);
    expect(c.state().display).toBe("20");
    c.press("=");
    expect(c.state().display).toBe("28");
    for (const k of ["*", "2", "-", "6", "="]) c.press(k);
    expect(c.state().display).toBe("50");
  });

  test("handles unary ops, backspace, CE, C, memory, and division by zero", () => {
    const c = createCalculator();
    for (const k of ["8", "1", "sqrt"]) c.press(k);
    expect(c.state().display).toBe("9");
    c.press("MS");
    expect(c.state().memory).toBe(9);
    for (const k of ["1", "2", "Back"]) c.press(k);
    expect(c.state().display).toBe("1");
    c.press("M+");
    expect(c.state().memory).toBe(10);
    c.press("CE");
    expect(c.state().display).toBe("0");
    c.press("MR");
    expect(c.state().display).toBe("10");
    c.press("+/-");
    expect(c.state().display).toBe("-10");
    c.press("MC");
    expect(c.state().memory).toBe(0);
    for (const k of ["/", "0", "="]) c.press(k);
    expect(c.state().error).toBe(true);
    c.press("C");
    expect(c.state().error).toBe(false);
    expect(c.state().display).toBe("0");
  });

  test("preserves pending binary op after unary ops and clears error on CE", () => {
    const c = createCalculator();
    for (const k of ["5", "+", "9", "sqrt", "+", "2", "="]) c.press(k);
    expect(c.state().display).toBe("10");
    for (const k of ["5", "/", "0", "=", "CE"]) c.press(k);
    expect(c.state().error).toBe(false);
    expect(c.state().display).toBe("0");
    for (const k of ["3", "+", "4", "="]) c.press(k);
    expect(c.state().display).toBe("7");
  });
});

describe("Solitaire engine", () => {
  test("deals 52 unique cards across 7 tableau columns and stock", () => {
    let seed = 42;
    const rng = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const game = createSolitaire(rng);
    const { stock, waste, foundations, tableau } = game.state();
    expect(waste).toHaveLength(0);
    expect(foundations.every((p) => p.length === 0)).toBe(true);
    expect(tableau.map((p) => p.length)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(stock).toHaveLength(24);
    const seen = new Set([...stock, ...tableau.flat()].map((c) => `${c.suit}-${c.rank}`));
    expect(seen.size).toBe(52);
    for (const col of tableau) {
      expect(col.at(-1)?.up).toBe(true);
      for (const card of col.slice(0, -1)) expect(card.up).toBe(false);
    }
  });

  test("validates foundation and tableau stacking rules", () => {
    expect(canStackFoundation({ suit: "H", rank: 1, up: true }, [])).toBe(true);
    expect(canStackFoundation({ suit: "H", rank: 2, up: true }, [])).toBe(false);
    expect(canStackFoundation({ suit: "H", rank: 2, up: true }, [{ suit: "H", rank: 1, up: true }])).toBe(true);
    expect(canStackFoundation({ suit: "S", rank: 2, up: true }, [{ suit: "H", rank: 1, up: true }])).toBe(false);

    expect(canStackTableau({ suit: "S", rank: 13, up: true }, [])).toBe(true);
    expect(canStackTableau({ suit: "S", rank: 12, up: true }, [])).toBe(false);
    expect(canStackTableau({ suit: "H", rank: 6, up: true }, [{ suit: "S", rank: 7, up: true }])).toBe(true);
    expect(canStackTableau({ suit: "C", rank: 6, up: true }, [{ suit: "S", rank: 7, up: true }])).toBe(false);
  });

  test("draws, restocks, and undoes cleanly", () => {
    const game = createSolitaire(() => 0.5);
    game.setDrawCount(3);
    game.deal();
    expect(game.draw()).toBe(true);
    expect(game.state().waste).toHaveLength(3);
    expect(game.state().stock).toHaveLength(21);
    expect(game.undo()).toBe(true);
    expect(game.state().waste).toHaveLength(0);
    expect(game.state().stock).toHaveLength(24);
  });

  test("refuses multi-card moves from waste", () => {
    const game = createSolitaire(() => 0.5);
    game.setDrawCount(3);
    game.deal();
    game.draw();
    expect(game.move("waste", 0, "t0")).toBe(false);
  });
});
