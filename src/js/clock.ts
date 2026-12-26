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
 * Draws 12 teal hour markers, minute dots, and beveled hour/minute/second hands.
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

  const cx = 62;
  const cy = 62;
  const r = 53;

  // Dial markers: 60 minutes, with teal beveled squares at the 12 hours.
  for (let i = 0; i < 60; i++) {
    const angle = (i / 60) * Math.PI * 2 - Math.PI / 2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i % 5 === 0) {
      const size = i % 15 === 0 ? 6 : 4;
      const half = size / 2;
      svg.append(
        svgEl("rect", { x: x - half + 1, y: y - half + 1, width: size, height: size, fill: "#ffffff" }),
        svgEl("rect", { x: x - half, y: y - half, width: size, height: size, fill: "#008080" }),
      );
    } else {
      svg.append(svgEl("rect", { x: Math.round(x), y: Math.round(y), width: 1.5, height: 1.5, fill: "#808080" }));
    }
  }

  const hourHand = svgEl("polygon", {
    points: `${cx},${cy - 32} ${cx + 3.5},${cy} ${cx},${cy + 7} ${cx - 3.5},${cy}`,
    fill: "#008080",
    stroke: "#004040",
    "stroke-width": 0.8,
  });
  const minuteHand = svgEl("polygon", {
    points: `${cx},${cy - 44} ${cx + 2.5},${cy} ${cx},${cy + 9} ${cx - 2.5},${cy}`,
    fill: "#008080",
    stroke: "#004040",
    "stroke-width": 0.8,
  });
  const secondHand = svgEl("line", {
    x1: cx,
    y1: cy + 12,
    x2: cx,
    y2: cy - 46,
    stroke: "#000000",
    "stroke-width": 1,
  });
  const pin = svgEl("circle", { cx, cy, r: 2.2, fill: "#008080", stroke: "#000000", "stroke-width": 0.8 });
  svg.append(hourHand, minuteHand, secondHand, pin);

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

/** Simplified original continent polygons on a 320x160 equirectangular grid. */
const LAND = [
  // North America
  "24,22 68,18 96,26 106,42 94,58 76,66 64,78 52,74 44,58 32,46 18,34",
  // Greenland
  "106,12 130,10 134,26 118,34 108,24",
  // South America
  "80,82 102,86 116,102 108,126 94,148 84,144 82,118 74,98",
  // Europe
  "148,22 178,18 194,28 190,46 172,52 152,50 146,38",
  // Africa
  "146,56 178,56 196,72 194,98 178,128 164,126 154,96 140,76",
  // Asia
  "194,20 256,18 294,28 286,52 268,68 248,74 234,86 218,74 202,68 192,48",
  // Southeast Asia / Indonesia
  "246,84 268,86 276,94 252,94",
  // Australia
  "254,104 286,104 292,126 274,136 254,126",
  // New Zealand
  "300,132 308,128 306,142 298,144",
];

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
  // Latitude / longitude graticule lines.
  for (let i = 1; i < 12; i++) {
    svg.append(
      svgEl("line", {
        x1: (i * 320) / 12,
        y1: 0,
        x2: (i * 320) / 12,
        y2: 160,
        stroke: "#005090",
        "stroke-width": 0.6,
      }),
    );
  }
  svg.append(svgEl("line", { x1: 0, y1: 80, x2: 320, y2: 80, stroke: "#005090", "stroke-width": 0.8 }));

  const band = svgEl("rect", { x: 0, y: 0, width: 320 / 25, height: 160, fill: "#00a0e0", opacity: 0.45 });
  svg.append(band);

  for (const points of LAND) {
    svg.append(svgEl("polygon", { points, fill: "#008000", stroke: "#005000", "stroke-width": 0.8 }));
  }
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
