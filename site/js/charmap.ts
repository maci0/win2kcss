/** Windows 2000 Character Map demo program. */

/** Curated Unicode ranges matching classic Windows Character Map. */
const RANGES = [
  [0x0021, 0x007e], // Basic Latin
  [0x00a1, 0x00ac], // Latin-1 Supplement, without the invisible soft hyphen
  [0x00ae, 0x00ff],
  [0x2013, 0x2026], // Punctuation
  [0x20ac, 0x20ac], // Euro
  [0x2190, 0x2199], // Arrows
  [0x2200, 0x221e], // Math
  [0x2500, 0x251c], // Box Drawing
  [0x25a0, 0x25cf], // Geometric Shapes
  [0x2660, 0x266b], // Suits and Music
];

/** Wires the Character Map window in the demo desktop. */
export function charMap(win: HTMLElement, helpers: { copy: (text: string, what: string) => unknown }) {
  const fontSelect = win.querySelector("#charmap-font");
  const grid = win.querySelector("#charmap-grid");
  const field = win.querySelector("#charmap-copy");
  const preview = win.querySelector("#charmap-preview");
  const status = win.querySelector("#charmap-status");
  if (
    !(fontSelect instanceof HTMLSelectElement) ||
    !(grid instanceof HTMLElement) ||
    !(field instanceof HTMLInputElement) ||
    !(preview instanceof HTMLElement) ||
    !(status instanceof HTMLElement)
  ) {
    return;
  }

  const cells: HTMLButtonElement[] = [];
  let selected: HTMLButtonElement | null = null;
  let current = "!";

  const pick = (cell: HTMLButtonElement) => {
    if (selected && selected !== cell) {
      selected.setAttribute("aria-selected", "false");
      selected.tabIndex = -1;
    }
    selected = cell;
    cell.setAttribute("aria-selected", "true");
    cell.tabIndex = 0;
    current = cell.textContent ?? "";
    const code = current.codePointAt(0) ?? 0;
    preview.textContent = current;
    status.textContent = `U+${code.toString(16).toUpperCase().padStart(4, "0")}`;
  };

  const frag = document.createDocumentFragment();
  for (const [from = 0, to = 0] of RANGES) {
    for (let cp = from; cp <= to; cp++) {
      const ch = String.fromCodePoint(cp);
      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = "charmap-cell";
      cell.setAttribute("role", "option");
      cell.setAttribute("aria-selected", "false");
      cell.tabIndex = -1;
      cell.setAttribute("aria-label", `U+${cp.toString(16).toUpperCase().padStart(4, "0")} ${ch}`);
      cell.textContent = ch;
      cells.push(cell);
      frag.append(cell);
    }
  }
  grid.append(frag);
  if (cells[0]) pick(cells[0]);

  const applyFont = () => {
    grid.style.fontFamily = fontSelect.value;
    preview.style.fontFamily = fontSelect.value;
  };
  fontSelect.addEventListener("change", applyFont);
  applyFont();

  grid.addEventListener("click", (event) => {
    const cell = event.target instanceof Element ? event.target.closest(".charmap-cell") : null;
    if (cell instanceof HTMLButtonElement) pick(cell);
  });
  grid.addEventListener("dblclick", (event) => {
    const cell = event.target instanceof Element ? event.target.closest(".charmap-cell") : null;
    if (cell instanceof HTMLButtonElement) {
      pick(cell);
      field.value += current;
    }
  });
  grid.addEventListener("keydown", (event) => {
    const active = document.activeElement;
    if (!(active instanceof HTMLButtonElement)) return;
    const i = cells.indexOf(active);
    if (i < 0) return;
    const cols = getComputedStyle(grid).gridTemplateColumns.split(" ").length;
    const next = {
      ArrowRight: Math.min(cells.length - 1, i + 1),
      ArrowLeft: Math.max(0, i - 1),
      ArrowDown: Math.min(cells.length - 1, i + cols),
      ArrowUp: Math.max(0, i - cols),
      Home: 0,
      End: cells.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const target = cells[next];
    if (target) {
      pick(target);
      target.focus();
    }
  });

  win.querySelector("#charmap-select")?.addEventListener("click", () => {
    field.value += current;
    field.focus();
  });
  win.querySelector("#charmap-do-copy")?.addEventListener("click", () => {
    helpers.copy(field.value || current, "The characters");
  });
}
