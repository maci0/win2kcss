/** History graphs that scroll like those of Task Manager. */

/** Pixels between the grid lines in displays.css. */
const GRID = 12;
/** Values kept for when the graph gets wider. */
const KEPT = 2000;

/**
 * Runs a `.win2k-graph`: the newest value enters at the right edge and pushes
 * the older ones and the grid to the left. Its `<svg>` needs one `<polyline>` per line.
 * @param {HTMLElement} box
 * @param {object} [options]
 * @param {number} [options.max] The value at the top.
 * @param {number} [options.step] Pixels from one value to the next.
 * @param {AbortSignal} [options.signal]
 */
export function graph(box, { max = 100, step = 2, signal } = {}) {
  const svg = box.querySelector("svg");
  const lines = [...box.querySelectorAll("polyline")].map((line) => ({
    line,
    values: /** @type {number[]} */ ([]),
  }));
  let count = 0;

  const draw = () => {
    const width = box.clientWidth;
    if (!count || !width) return;
    // The newest value is at x = 0, the middle of the last pixel.
    svg?.setAttribute("viewBox", `${0.5 - width} 0 ${width} ${max}`);
    svg?.setAttribute("preserveAspectRatio", "none");
    for (const { line, values } of lines) {
      const shown = values.slice(-Math.ceil(width / step) - 1);
      line.setAttribute("points", shown.map((y, i) => `${(i + 1 - shown.length) * step},${max - y}`).join(" "));
    }
    box.style.setProperty("--_shift", `${(count * step) % GRID}px`);
  };
  const observer = new ResizeObserver(draw);
  observer.observe(box);
  signal?.addEventListener("abort", () => observer.disconnect());

  return {
    /** Adds one value for each line, in their order, between 0 and `max`. @param {...number} next */
    push: (...next) => {
      count++;
      lines.forEach(({ values }, i) => {
        values.push(Math.min(max, Math.max(0, next[i] || 0)));
        if (values.length > KEPT) values.shift();
      });
      draw();
    },
  };
}
