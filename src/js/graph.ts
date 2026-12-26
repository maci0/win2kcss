/** History graphs that scroll like those of Task Manager. */

/** Pixels between the grid lines in displays.css. */
const GRID = 12;
/** Values kept for when the graph gets wider. */
const KEPT = 2000;

/**
 * Runs a `.win2k-graph`: the newest value enters at the right edge and pushes
 * the older ones and the grid to the left. Its `<svg>` needs one `<polyline>` per line.
 */
export function graph(
  box: HTMLElement,
  {
    max = 100,
    step = 2,
    signal,
  }: {
    /** The value at the top. */ max?: number /** Pixels from one value to the next. */;
    step?: number;
    signal?: AbortSignal;
  } = {},
) {
  if (signal?.aborted) return { push: () => {} };
  const top = Number.isFinite(max) && max > 0 ? max : 100;
  const dx = Number.isFinite(step) && step > 0 ? step : 2;
  const svg = box.querySelector("svg");
  const lines = [...box.querySelectorAll("polyline")].map((line) => ({
    line,
    values: [] as number[],
  }));
  let count = 0;

  const draw = () => {
    const width = box.clientWidth;
    if (!count || !width) return;
    // The newest value is at x = 0, the middle of the last pixel.
    svg?.setAttribute("viewBox", `${0.5 - width} 0 ${width} ${top}`);
    svg?.setAttribute("preserveAspectRatio", "none");
    for (const { line, values } of lines) {
      const shown = values.slice(-Math.ceil(width / dx) - 1);
      line.setAttribute("points", shown.map((y, i) => `${(i + 1 - shown.length) * dx},${top - y}`).join(" "));
    }
    box.style.setProperty("--_shift", `${(count * dx) % GRID}px`);
  };
  const observer = new ResizeObserver(draw);
  observer.observe(box);
  signal?.addEventListener("abort", () => observer.disconnect());

  return {
    /** Adds one value for each line, in their order, between 0 and `max`. */
    push: (...next: number[]) => {
      count++;
      lines.forEach(({ values }, i) => {
        const v = next[i];
        values.push(Number.isFinite(v) ? Math.min(top, Math.max(0, v as number)) : 0);
        if (values.length > KEPT) values.shift();
      });
      draw();
    },
  };
}
