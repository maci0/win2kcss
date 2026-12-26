/** Windows 2000 Standard Calculator logic and UI. */

/**
 * Pure calculator state machine (exported for unit tests).
 */
export function createCalculator() {
  let display = "0";
  let acc = 0;
  let op: "+" | "-" | "*" | "/" | null = null;
  let fresh = true;
  let waiting = false;
  let lastOperand = 0;
  let lastOp: "+" | "-" | "*" | "/" | null = null;
  let memory = 0;
  let error = false;

  const format = (n: number) => {
    if (!Number.isFinite(n)) {
      error = true;
      return "Cannot divide by zero";
    }
    const text = String(Number(n.toPrecision(12)));
    return text === "-0" ? "0" : text;
  };

  const compute = (a: number, b: number, operator: "+" | "-" | "*" | "/") => {
    if (operator === "+") return a + b;
    if (operator === "-") return a - b;
    if (operator === "*") return a * b;
    return b === 0 ? Number.NaN : a / b;
  };

  const clear = () => {
    display = "0";
    acc = 0;
    op = null;
    fresh = true;
    waiting = false;
    lastOperand = 0;
    lastOp = null;
    error = false;
  };

  const press = (key: string) => {
    if (key === "C") {
      clear();
      return state();
    }
    if (key === "CE") {
      if (error) clear();
      else {
        display = "0";
        fresh = true;
        waiting = false;
      }
      return state();
    }
    if (error) return state();

    if (/^[0-9]$/.test(key)) {
      if (fresh || display === "0") {
        display = key;
        fresh = false;
      } else if (display.length < 16) {
        display += key;
      }
      waiting = false;
    } else if (key === ".") {
      if (fresh) {
        display = "0.";
        fresh = false;
      } else if (!display.includes(".")) {
        display += ".";
      }
      waiting = false;
    } else if (key === "Back") {
      if (!fresh) {
        display = display.length <= 1 || (display.length === 2 && display.startsWith("-")) ? "0" : display.slice(0, -1);
        if (display === "-0") display = "0";
      }
    } else if (key === "+/-") {
      if (display !== "0") display = display.startsWith("-") ? display.slice(1) : `-${display}`;
    } else if (key === "sqrt") {
      const val = Number(display);
      if (val < 0) {
        error = true;
        display = "Invalid input for function";
      } else {
        display = format(Math.sqrt(val));
        fresh = true;
        waiting = false;
      }
    } else if (key === "1/x") {
      const val = Number(display);
      display = format(val === 0 ? Number.NaN : 1 / val);
      fresh = true;
      waiting = false;
    } else if (key === "%") {
      const val = Number(display);
      display = format(op ? (acc * val) / 100 : 0);
      fresh = true;
      waiting = false;
    } else if (key === "+" || key === "-" || key === "*" || key === "/") {
      const val = Number(display);
      if (op && !waiting) {
        acc = compute(acc, val, op);
        display = format(acc);
      } else {
        acc = val;
      }
      op = key;
      fresh = true;
      waiting = true;
    } else if (key === "=") {
      const val = Number(display);
      if (op) {
        lastOp = op;
        lastOperand = val;
        acc = compute(acc, val, op);
        display = format(acc);
        op = null;
      } else if (lastOp) {
        acc = compute(val, lastOperand, lastOp);
        display = format(acc);
      }
      fresh = true;
      waiting = false;
    } else if (key === "MC") {
      memory = 0;
    } else if (key === "MR") {
      display = format(memory);
      fresh = true;
      waiting = false;
    } else if (key === "MS") {
      memory = Number(display) || 0;
      fresh = true;
    } else if (key === "M+") {
      memory += Number(display) || 0;
      fresh = true;
    }
    return state();
  };

  const state = () => ({ display, memory, error });
  return {
    press,
    state,
    set: (v: number) => {
      error = false;
      display = format(v);
      fresh = true;
      waiting = false;
      return state();
    },
  };
}

/** Wires the Calculator window in the demo desktop. */
export function calculator(
  win: HTMLElement,
  helpers: { copy: (text: string, what: string) => unknown; about: () => unknown },
) {
  const out = win.querySelector("#calc-display");
  const mem = win.querySelector("#calc-mem");
  if (!(out instanceof HTMLInputElement) || !(mem instanceof HTMLElement)) return;

  const engine = createCalculator();
  let group = false;

  const render = () => {
    const { display, memory, error } = engine.state();
    const exp = /[eE]/.test(display);
    if (!error && !exp && group) {
      const [int = "0", dec] = display.split(".");
      const neg = int.startsWith("-") ? "-" : "";
      const digits = neg ? int.slice(1) : int;
      const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
      out.value = dec !== undefined ? `${neg}${grouped}.${dec}` : `${neg}${grouped}.`;
    } else {
      out.value = error || exp || display.includes(".") ? display : `${display}.`;
    }
    mem.textContent = memory !== 0 ? "M" : "";
  };

  win.addEventListener("click", (event) => {
    const btn = event.target instanceof Element ? event.target.closest("[data-calc]") : null;
    if (!(btn instanceof HTMLButtonElement)) return;
    engine.press(btn.dataset.calc ?? "");
    render();
  });

  win.addEventListener("keydown", (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const target = event.target;
    if (target instanceof Element && target.closest(".win2k-menubar, .win2k-menu, .win2k-titlebar")) return;
    if (event.key === "Enter" && target instanceof HTMLButtonElement) return;
    const map = {
      Enter: "=",
      "=": "=",
      Backspace: "Back",
      Escape: "C",
      Delete: "CE",
      "+": "+",
      "-": "-",
      "*": "*",
      "/": "/",
      ".": ".",
      "%": "%",
    } as Record<string, string>;
    const key = /^[0-9]$/.test(event.key) ? event.key : map[event.key];
    if (!key) return;
    event.preventDefault();
    engine.press(key);
    render();
  });

  win.addEventListener("win2k:select", async (event) => {
    const item = event.target instanceof HTMLElement ? event.target.dataset.do : "";
    if (item === "copy") helpers.copy(engine.state().display, "The number");
    else if (item === "paste") {
      try {
        const clean = (await navigator.clipboard.readText()).replaceAll(",", "").trim();
        const num = Number(clean);
        if (clean && Number.isFinite(num)) {
          engine.set(num);
          render();
        }
      } catch {
        // Clipboard denied.
      }
    } else if (item === "group") {
      group = !group;
      render();
    } else if (item === "about") {
      helpers.about();
    }
  });

  render();
}
