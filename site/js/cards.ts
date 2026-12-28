/** Playing card faces for Solitaire, drawn as SVG on a 71x96 card. */
import type { Suit } from "./solitaire.js";

const NS = "http://www.w3.org/2000/svg";
const INK = "#141414";
const RED = "#c80000";

/** Suits in a 10x10 box around 0,0. */
const PIPS: Record<Suit, string> = {
  S: "M0-5.2C1.6-2.7 4.9-1 4.9 1.5 4.9 3 3.7 3.9 2.5 3.9 1.6 3.9.9 3.5.5 2.8.6 3.9 1 4.7 1.9 5.2H-1.9C-1 4.7-.6 3.9-.5 2.8-.9 3.5-1.6 3.9-2.5 3.9-3.7 3.9-4.9 3-4.9 1.5-4.9-1-1.6-2.7 0-5.2z",
  H: "M0 5.2C-1.6 2.4-4.9.7-4.9-2.1-4.9-3.8-3.7-4.8-2.4-4.8-1.2-4.8-.4-4.1 0-3 .4-4.1 1.2-4.8 2.4-4.8 3.7-4.8 4.9-3.8 4.9-2.1 4.9.7 1.6 2.4 0 5.2z",
  D: "M0-5.4C1-3.5 2.5-1.7 4.2 0 2.5 1.7 1 3.5 0 5.4-1 3.5-2.5 1.7-4.2 0-2.5-1.7-1-3.5 0-5.4z",
  C: "M0-5.2A2.5 2.5 0 0 1 1.9-1.1 2.5 2.5 0 1 1 .5 1.9C.6 3.5 1 4.6 1.9 5.2H-1.9C-1 4.6-.6 3.5-.5 1.9A2.5 2.5 0 1 1-1.9-1.1 2.5 2.5 0 0 1 0-5.2z",
};

/** Pip centers of 2 to 10 in the upper half and on the middle line; the lower half mirrors the upper. */
const [L, M, R] = [21.5, 35.5, 49.5];
const [TOP, MID] = [17, 48];
const corners = [L, TOP, R, TOP];
const LAYOUT: Record<number, number[]> = {
  2: [M, TOP],
  3: [M, TOP, M, MID],
  4: corners,
  5: [...corners, M, MID],
  6: [...corners, L, MID, R, MID],
  7: [...corners, L, MID, R, MID, M, 32.5],
  8: [...corners, L, MID, R, MID, M, 32.5],
  9: [...corners, L, 37.7, R, 37.7, M, MID],
  10: [...corners, L, 37.7, R, 37.7, M, 27.3],
};

function node(tag: string, attrs: Record<string, string | number>, ...children: Node[]) {
  const el = document.createElementNS(NS, tag);
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, String(value));
  el.append(...children);
  return el;
}

const path = (d: string, fill: string, stroke = INK) =>
  node("path", { d, fill, stroke, "stroke-width": 0.8, "stroke-linejoin": "round", "stroke-linecap": "round" });

const pip = (suit: Suit, x: number, y: number, scale: number) =>
  node("path", {
    d: PIPS[suit],
    transform: `translate(${x} ${y}) scale(${scale})`,
    fill: suit === "H" || suit === "D" ? RED : INK,
  });

/** The upper half of a jack, queen or king, around the middle of the card. */
function figure(rank: number, suit: Suit) {
  const red = suit === "H" || suit === "D";
  const [robe, trim, hair] = red ? ["#d81818", "#1c3f9c", "#e8b820"] : ["#1c3f9c", "#c01818", "#7a4818"];
  const gold = "#f4cc30";
  const parts = [
    // Robe, its stripes, the panel in front, and the ermine collar.
    path("M-20.5 0V-6.5C-17-12.5-9-15 0-15S17-12.5 20.5-6.5V0z", robe),
    path("M-17.5 0V-7.5M-14 0V-9.8M-10.5 0V-11.4M10.5 0V-11.4M14 0V-9.8M17.5 0V-7.5", "none", gold),
    path("M-7-14.5L0 0 7-14.5z", gold),
    path("M-3.6-13.5L0-5.5 3.6-13.5z", trim),
    path("M-9.5-14.2C-6-8.8 6-8.8 9.5-14.2L6.5-16.5H-6.5z", "#fff"),
    path("M-6-13.4v.6M-2.2-12v.6M2.2-12v.6M6-13.4v.6", "none"),
    // Hair behind the face.
    path("M-6.6-21C-7.6-28.5 7.6-28.5 6.6-21 6.6-17.5 8-16.5 9-14.8L5-14H-5L-9-14.8C-8-16.5-6.6-17.5-6.6-21z", hair),
    path("M-4.8-22C-4.8-27 4.8-27 4.8-22 4.8-17.6 2.6-15 0-15S-4.8-17.6-4.8-22z", "#ffe4cc"),
    path("M-3-22.4h1.6M1.4-22.4H3M0-21.6v2.2l.9.2M-1.4-17.4h2.8", "none"),
  ];
  if (rank === 13) {
    parts.push(
      path("M-4.8-20.5C-5-11.5 5-11.5 4.8-20.5 3.4-17.4-3.4-17.4-4.8-20.5z", hair),
      path("M-1.2-17h2.4", "none"),
      path("M-6.6-25.5L-7.6-33-3.6-29.6 0-34.2 3.6-29.6 7.6-33 6.6-25.5C3-26.8-3-26.8-6.6-25.5z", gold),
      path("M-3.4-27.6h.1M0-28h.1M3.4-27.6h.1", "none", trim),
      // Sword.
      path("M13.2-14V-32.6L14.5-34.8 15.8-32.6V-14z", "#dfe6f0"),
      path("M10.8-14h7.4v1.8h-7.4zM13.6-12.2h1.8V-7h-1.8z", gold),
    );
  } else if (rank === 12) {
    parts.push(
      path("M-5.6-25.4L-7-31-3.2-28.6 0-32.6 3.2-28.6 7-31 5.6-25.4C2.6-26.6-2.6-26.6-5.6-25.4z", gold),
      path("M-3-27h.1M0-27.6h.1M3-27h.1", "none", trim),
      // Rose.
      path("M14.5-7V-22", "none", "#0a7a28"),
      path(
        "M14.5-14C11-14 10.4-16.6 10.4-17.6 13-17.6 14.5-16 14.5-14zM14.5-11C18-11 18.6-13.6 18.6-14.6 16-14.6 14.5-13 14.5-11z",
        "#18a040",
      ),
      path(
        "M14.5-20.5C10.6-20.5 9.8-25.6 11.6-27.4 12.6-26.4 13-26.4 14.5-28.2 16-26.4 16.4-26.4 17.4-27.4 19.2-25.6 18.4-20.5 14.5-20.5z",
        trim,
      ),
      path("M12.6-24.4c1.2 1.6 2.6 1.6 3.8 0", "none", "#fff"),
    );
  } else {
    parts.push(
      path("M-7.4-24.6C-8.4-32.5 7.4-33.5 7.4-25.4 3-27.6-3-27.2-7.4-24.6z", robe),
      path("M-7.8-24C-3.4-27.2 3.4-27.4 7.8-24.8L7.4-22.8C3-25.2-3-25-7.4-22z", gold),
      path("M5.4-28.4C7-33.6 11.4-35 13.6-33.4 12.6-29.6 9.4-27.6 5.4-28.4z", "#fff"),
      // Halberd.
      path("M14-7h1.4v-19H14z", "#a8703a"),
      path("M14-26.5L14.7-31 15.4-26.5C17.4-28 19-27.6 19.4-26.6 19.4-22.6 17.4-20.8 15.4-21.6H14L11.4-24z", "#dfe6f0"),
    );
  }
  return parts;
}

/** The face of a card, as wide and high as its parent. */
export function cardFace(rank: number, suit: Suit, index: string): SVGElement {
  const color = suit === "H" || suit === "D" ? RED : INK;
  const half = () => {
    const label = node("text", {
      x: 7,
      y: 13,
      fill: color,
      "text-anchor": "middle",
      "font-size": 13,
      "font-weight": 700,
      ...(index.length > 1 ? { textLength: 11, lengthAdjust: "spacingAndGlyphs" } : {}),
    });
    label.textContent = index;
    const half = node("g", {}, label, pip(suit, 7, 20, 0.8));
    const spots = LAYOUT[rank] ?? [];
    for (let i = 0; i < spots.length; i += 2) {
      const [x = 0, y = 0] = [spots[i], spots[i + 1]];
      if (y < MID) half.append(pip(suit, x, y, 1.2));
    }
    if (rank > 10) {
      half.append(node("g", { transform: "translate(35.5 48)" }, ...figure(rank, suit)), pip(suit, 21, 19.5, 0.9));
    }
    return half;
  };
  const lower = half();
  lower.setAttribute("transform", "rotate(180 35.5 48)");
  // The odd pip of the seven has no mirror image.
  if (rank === 7) lower.lastElementChild?.remove();
  const svg = node("svg", { viewBox: "0 0 71 96", "aria-hidden": "true" });
  if (rank > 10) svg.append(node("rect", { x: 14.5, y: 11.5, width: 42, height: 73, fill: "#fff", stroke: "#1c3f9c" }));
  svg.append(half(), lower);
  if (rank > 10) svg.append(node("path", { d: "M14.5 48h42", stroke: INK, "stroke-width": 0.8 }));
  if (rank === 1) svg.append(pip(suit, 35.5, 48, suit === "S" ? 3.2 : 1.9));
  const spots = LAYOUT[rank] ?? [];
  for (let i = 0; i < spots.length; i += 2) if (spots[i + 1] === MID) svg.append(pip(suit, spots[i] ?? 0, MID, 1.2));
  return svg as SVGElement;
}
