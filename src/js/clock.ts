/** Analog clock and interactive world time zone map (Date/Time Properties). */
import { emit } from "./dom.js";

const SVG_NS = "http://www.w3.org/2000/svg";

function svgEl(tag: string, attrs: Record<string, string | number> = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

/**
 * Renders and updates a Windows 2000 analog clock inside a `.win2k-analog` `<svg>`.
 * Draws 12 raised hour marks, minute dots, and beveled hour/minute/second hands.
 * Updates every second while `live` is true (default).
 * @returns Controls to set the displayed time or UTC offset.
 */
export function analogClock(
  svg: SVGSVGElement,
  {
    date,
    live = true,
    offsetMinutes,
    signal,
  }: { date?: Date; live?: boolean; offsetMinutes?: number; signal?: AbortSignal } = {},
): { set: (date: Date) => void; setOffset: (minutes: number | undefined) => void } {
  if (signal?.aborted) return { set: () => {}, setOffset: () => {} };
  svg.setAttribute("viewBox", "0 0 124 124");
  if (!svg.hasAttribute("role")) svg.setAttribute("role", "img");
  if (!svg.hasAttribute("aria-label")) svg.setAttribute("aria-label", "Analog clock");
  svg.replaceChildren();

  const cx = 62.5; // the middle of a pixel, as the marks and the second hand are odd
  const cy = 62.5;
  const r = 54;

  /* Dial marks on whole pixels: a raised square at each hour, larger at the quarters, and a sunken dot at each minute. */
  const box = (x: number, y: number, size: number, fill: string) =>
    svg.append(svgEl("rect", { x, y, width: size, height: size, fill }));
  for (let i = 0; i < 60; i++) {
    const angle = (i / 30) * Math.PI;
    const size = i % 15 === 0 ? 7 : i % 5 === 0 ? 5 : 1;
    const x = Math.round(cx + Math.sin(angle) * r - size / 2);
    const y = Math.round(cy - Math.cos(angle) * r - size / 2);
    if (size === 1) {
      box(x + 1, y + 1, 1, "#fff");
      box(x, y, 1, "#808080");
    } else {
      box(x, y, size, "#003c3c");
      box(x, y, size - 1, "#5fd0d0");
      box(x + 1, y + 1, size - 2, "#008080");
    }
  }

  // Each hand is a bevel: a dark outline and body, and a light half on the left.
  const hand = (length: number, half: number, tail: number) => {
    const g = svgEl("g");
    g.append(
      svgEl("polygon", {
        points: `${cx},${cy - length} ${cx + half},${cy} ${cx},${cy + tail} ${cx - half},${cy}`,
        fill: "#006464",
        stroke: "#003c3c",
        "stroke-linejoin": "round",
      }),
      svgEl("path", { d: `M${cx} ${cy - length}V${cy + tail}L${cx - half} ${cy}z`, fill: "#30b4b4" }),
    );
    svg.append(g);
    return g;
  };
  const hourHand = hand(31, 4.5, 9);
  const minuteHand = hand(43, 3.5, 11);
  const secondHand = svgEl("g");
  secondHand.append(
    svgEl("line", { x1: cx, y1: cy + 14, x2: cx, y2: cy - 47, stroke: "currentColor" }),
    svgEl("line", { x1: cx, y1: cy + 14, x2: cx, y2: cy + 6, stroke: "currentColor", "stroke-width": 3 }),
    svgEl("circle", { cx, cy, r: 3, fill: "#008080", stroke: "currentColor" }),
    svgEl("circle", { cx, cy, r: 1, fill: "#9fe8e8" }),
  );
  svg.append(secondHand);

  let customOffset = offsetMinutes;

  const set = (now: Date) => {
    let h = now.getHours();
    let m = now.getMinutes();
    const s = now.getSeconds();
    if (customOffset !== undefined) {
      const shifted = new Date(now.getTime() + customOffset * 60_000);
      h = shifted.getUTCHours();
      m = shifted.getUTCMinutes();
    }
    const hDeg = ((h % 12) + m / 60) * 30;
    const mDeg = (m + s / 60) * 6;
    const sDeg = s * 6;
    hourHand.setAttribute("transform", `rotate(${hDeg.toFixed(2)} ${cx} ${cy})`);
    minuteHand.setAttribute("transform", `rotate(${mDeg.toFixed(2)} ${cx} ${cy})`);
    secondHand.setAttribute("transform", `rotate(${sDeg.toFixed(2)} ${cx} ${cy})`);
  };

  set(date ?? new Date());
  let timer = 0;
  if (live) timer = window.setInterval(() => set(new Date()), 1000);
  signal?.addEventListener("abort", () => {
    clearInterval(timer);
    svg.replaceChildren();
  });

  return {
    set,
    setOffset: (minutes) => {
      customOffset = minutes;
      set(new Date());
    },
  };
}

/** Coastlines on a 320x160 equirectangular grid, plotted from rounded coordinates; lakes wind the other way. */
const LAND =
  "M11 22l1-2 4-2 5-1 19 2 6-1 7 0 5 2 17-1 1-3 8 4 3-2 1 2-4 1-1 2-6 2-1 3 2 1 9 2 0 2 2 1 1-1-1-2 3-2-1-2 0-2 4 0 3 1 0 2 3 0 2-2 4 5 3 2-3 2-6 0-3 3 4-2 1 2 3 1-4 2-2-1-2 1-1 2-3 1-2 5-4 3 1 6-2-1-2-4-4 0-1 1-4 0-2 1-1 5 2 3 1 1 3-1 1-2 3 0-2 5 4 0 1 1 0 3 1 2 2 0 2 0 0 2-5-1-2-2-2-2-3-1-3-2-4-1-4-1-2-2 0-2-8-8 0 1 5 7-3-2-2-3-2-4-3-2-3-5 0-5-1-2 2-1-4-1-6-7-11-2-7 2-4 2-5 1 6-3-4 0-3-2 1-2 3-1-5 0zm45-7l11 0 3 4-12 0zm-7 1l3-2 3 1-4 2zm33-1l7-1 16 6-3 4-6-1-1-3-11-2zm-27-3l11 0 1 1-8 1zm21 0l13 0-1 2-10 0zm4-4l22-2-10 4-11 2zm28 29l3-3 2 4zm-24 23l5-1 5 3-3 0zm10 4l2-2 3 1zm1-54l12-3 22-1 13 2 0 5-3 4-15 5-2 5-5-1-3-4-2-4-4-5-8-1zm44 12l2-1 6 0 1 1-5 2-3-1zm-48 50l2-2 3-1 0 1 9 0 2 2 7 4 3 5 12 4 0 3-4 4 0 4-1 4-7 3-1 3-4 4-4 0 2 2-2 2-3 1-3 1 1 2-3 3 2 1-3 3 3 4-3 0-4-2-2-4 3-15 2-12-6-4-2-5-2-2 1-2-1-2 3-5 0-2zm61-25l0-5 6-1 1-2-3-2 3 0 5-4 4-1-1-3 2 0 1 3 7 0 2-1 0-2 2 0 0-2 6 0-8-1 3-4-2 0-5 3 2 2-4 4-2 0-1-3-4 0-2-2 7-4 2-3 5-1 5-1 5 1 8 2-2 1-5-1 2 3 5-1 3-1 0-2 14 0 8 0-1-2 2-2 3 2 0 3 3-4 4 0 5-3 10-1 5-1 8 2 0 1 13 1 3 2 8-1 18 2 18 1 0 3-2 0 1 3-8 2-6 0 0 3-6 5-1-5 7-6-5 1-7 2-7 1-6 3 5 2 0 4-5 4-4 1-3 3 2 2 0 2-3 0 1-2-2-2-3 0 0-1-3 1 1 2 3 0-3 2 2 3 0 2-2 3-2 3-5 1-3 0-2 2 3 3 0 4-4 2 0-1-4-3-1 3 1 3 3 2 1 3-3-1-3-5 1-4-1-4-3 1-1-4-2-2-4 1-6 5 0 4-2 3-4-8 0-4-3 0-2-3-12-2-5-3 3 5 2 0 2-1 1 2 2 1-2 3-2 2-11 4 0-4-7-10 0-1-1 1-1-2 0-1 2 0 1-4-8-1-1-2 3-1 5-1 6 0-5-3 3-2-4 1-1 1-3-1-2 2 1 2-5 1 0 2-1 2-1-2-2-3-5-3-1 1 5 3-1 1-1 1 0-2-6-3-2 1-3 0 0 1-3 2-1 1-4 2zm52-3l0 3 4 0-1-4-2-2 2-1-1-2-3 1-1 3zm-49-9l2-1-1 0 0-1 1-1-1-1-1-1 1-2 2 1-1 1 5 3-1 2zm-4-1l0-2 2-1 2 1-1 2zm19-25l12 0-7 3zm36 8l4-2 10-3-9 5zm38-7l5-2 4 2zm39 3l10 0-7 1zm1 30l2-3 3 1-2 2zm-8 9l-1-2 7-3 3-4 1 2-1 3-4 2-3 0-1 2zm10-13l0-7 2 4zm-19 21l1-2 0 2zm-10 4l1-2 0 2zm-26 9l0-2 2 3-1 1zm36-7l0-2 2 0-1 2 2 3-3-1zm1 8l4-3 0 3-1 1zm-11 5l3-2 4-3 2 1-3 8-1 1-4-2zm-12-4l3 1 4 4 2 3 0 2-3-1zm9 11l2 0 6 1 0 1-7-1zm12-1l0-3 1-3 4 0-3 1 0 1 2 0-2 1 1 2-1-1zm4 4l3-2-2 1zm6-8l3 0 1 2 3-1 5 1 3 2 0 1 3 3-11-2 0-2-4-1-1-2zm-15 19l2 8-1 2 3 1 5-1 5-2 4 1 3 2 1-2 0 3 2 2 5 1 3-2 3-8 0-3-6-5-1-4-2-3-2 6-5-3 2-2-4-1-2 1-1 2-3-1-3 4-5 2zm28 16l3 0-1 3zm25-5l2 2 3 1-3 3-1-2zm0 5l1 1-3 4-2 0-2 0 4-3zm-8-18l2 2-1-1zm-102-7l1 3-3 8-3 0 0-2 1-6zm-49-43l3 1 11-2 1 3 4 1 4 1 2-1 6 2 3-1 6 14 5 5 6-1-3 6-8 8 1 6 0 3-5 5 1 3-3 3-1 3-4 3-6 1-2-1 0-3-6-11 2-6-1-5-3-4 1-5-4 0-3-2-9 2-8-7 0-2 1-4-1-2 2-4 4-4 1-2zm-155 101l27-1 17-2 49-2 12-7 0 7 3 4 21 1 13-4 18-2 44-3 27 0 27-1 26 1 25 3-2 6 13 0 0 11-320 0zm85-110l-3-2-4 1zm4 2l-1-2-5 0-1 4 3-3z";

/**
 * Renders an interactive world time zone map inside a `.win2k-tzmap` container.
 * Clicking or using ArrowLeft / ArrowRight selects a UTC offset (-12 to +12),
 * highlights its band, and emits bubbling `win2k:change` with `{ offset }`.
 * @returns Controls to get or set the highlighted UTC offset.
 */
export function timeZoneMap(
  host: HTMLElement,
  { offset = Math.round(-new Date().getTimezoneOffset() / 60), signal }: { offset?: number; signal?: AbortSignal } = {},
): { setOffset: (hours: number) => void; offset: () => number } {
  const clamp = (h: number) => Math.max(-12, Math.min(12, Math.round(h)));
  let current = clamp(offset);
  if (signal?.aborted) return { setOffset: () => {}, offset: () => current };

  if (!host.hasAttribute("tabindex")) host.tabIndex = 0;
  if (!host.hasAttribute("role")) host.setAttribute("role", "slider");
  if (!host.hasAttribute("aria-label")) host.setAttribute("aria-label", "Time zone map");
  host.setAttribute("aria-valuemin", "-12");
  host.setAttribute("aria-valuemax", "12");

  const svg = svgEl("svg", { viewBox: "0 0 320 160", preserveAspectRatio: "none", "aria-hidden": "true" });
  // Meridians every 30 degrees, parallels every 30, and the equator.
  svg.append(
    svgEl("path", {
      d: `${Array.from({ length: 11 }, (_, i) => `M${((i + 1) * 320) / 12} 0v160`).join("")}M0 26.7h320m0 26.6H0m0 53.4h320m0 26.6H0`,
      stroke: "#0a5088",
      "stroke-width": 0.5,
    }),
    svgEl("path", { d: "M0 80h320", stroke: "#2c78b4", "stroke-width": 0.8 }),
    svgEl("path", { d: LAND, fill: "#008000", stroke: "#003c18", "stroke-width": 0.6, "stroke-linejoin": "round" }),
  );
  // Over the land, so both brighten.
  const band = svgEl("rect", { width: 320 / 25, height: 160, fill: "#fff", opacity: 0.32 });
  svg.append(band);
  host.replaceChildren(svg);
  signal?.addEventListener("abort", () => host.replaceChildren());

  const apply = (hours: number, fire: boolean = false) => {
    const next = clamp(hours);
    const changed = next !== current;
    current = next;
    const x = ((next + 12) / 25) * 320;
    band.setAttribute("x", x.toFixed(2));
    host.setAttribute("aria-valuenow", String(next));
    host.setAttribute("aria-valuetext", `UTC${next >= 0 ? `+${next}` : next}`);
    if (fire && changed) emit(host, "change", { offset: next });
  };

  host.addEventListener(
    "click",
    (event) => {
      const box = host.getBoundingClientRect();
      if (!box.width) return;
      const ratio = Math.max(0, Math.min(1, (event.clientX - box.left) / box.width));
      apply(Math.floor(ratio * 25) - 12, true);
    },
    { signal },
  );

  host.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "ArrowLeft" || event.key === "ArrowDown") apply(current - 1, true);
      else if (event.key === "ArrowRight" || event.key === "ArrowUp") apply(current + 1, true);
      else if (event.key === "Home") apply(-12, true);
      else if (event.key === "End") apply(12, true);
      else return;
      event.preventDefault();
    },
    { signal },
  );

  apply(current, false);
  return {
    setOffset: (hours) => apply(hours, false),
    offset: () => current,
  };
}
