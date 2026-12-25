/** Color schemes: five colors to pick, and the rest worked out so that text stays readable. */

/** @typedef {{ desktop: string, face: string, title: string, titleGrad: string, window: string }} Seeds */

/** @type {Record<string, Seeds>} */
export const schemes = {
  Standard: { desktop: "#3a6ea5", face: "#d4d0c8", title: "#0a246a", titleGrad: "#a6caf0", window: "#ffffff" },
  Pine: { desktop: "#2d4a3e", face: "#cfd3c4", title: "#1f4d3a", titleGrad: "#a9cbb4", window: "#fdfdf6" },
  Brick: { desktop: "#5b2a26", face: "#ddd0c4", title: "#7a2418", titleGrad: "#e3a987", window: "#fffaf2" },
  Plum: { desktop: "#4b3b63", face: "#d3cbd9", title: "#4a2466", titleGrad: "#c9a9d6", window: "#ffffff" },
  Slate: { desktop: "#4a5560", face: "#c4cad0", title: "#2b3a4a", titleGrad: "#a3b4c4", window: "#f8fafc" },
  Mustard: { desktop: "#6b5a1e", face: "#e0d6b0", title: "#5c4a0c", titleGrad: "#d9c26a", window: "#fffdf0" },
  Night: { desktop: "#101418", face: "#33383e", title: "#1c4f7c", titleGrad: "#6fa3c4", window: "#1b1e22" },
};

/** @param {string} hex */
const channels = (hex) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));

/** `amount` of `b` in `a`. @param {string} a @param {string} b @param {number} amount */
export function mix(a, b, amount) {
  const [from, to] = [channels(a), channels(b)];
  return `#${from
    .map((c, i) => Math.round(c + ((to[i] ?? 0) - c) * amount))
    .map((c) => c.toString(16).padStart(2, "0"))
    .join("")}`;
}

/** Relative luminance as in WCAG 2. @param {string} hex */
function luminance(hex) {
  const [r = 0, g = 0, b = 0] = channels(hex)
    .map((c) => c / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** @param {string} a @param {string} b */
export function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** Black or white, whichever reads better. @param {string} on */
const ink = (on) => (contrast("#ffffff", on) >= contrast("#000000", on) ? "#ffffff" : "#000000");

/** The softest step from `color` toward `text` that still reads on `on`. @param {string} color @param {string} text @param {string[]} on */
function readable(color, text, ...on) {
  for (let step = 0; step <= 20; step++) {
    const candidate = mix(color, text, step / 20);
    if (on.every((background) => contrast(candidate, background) >= 4.5)) return candidate;
  }
  return text;
}

/**
 * The `--sys-*` values that differ from the defaults of the library.
 * @param {Seeds} seeds
 * @returns {Record<string, string>}
 */
export function derive(seeds) {
  const standard = /** @type {Seeds} */ (schemes.Standard);
  const { desktop, face, title, titleGrad, window } = seeds;
  /** @type {Record<string, string>} */
  const colors = {};
  if (desktop !== standard.desktop) colors["--sys-desktop"] = desktop;
  if (face !== standard.face) {
    const text = ink(face);
    Object.assign(colors, {
      "--sys-face": face,
      "--sys-light": face,
      "--sys-menu": face,
      "--sys-scrollbar": face,
      "--sys-hilight": mix(face, "#ffffff", luminance(face) > 0.2 ? 0.75 : 0.3),
      "--sys-shadow": mix(face, "#000000", 0.4),
      "--sys-dk-shadow": mix(face, "#000000", 0.7),
      "--sys-text": text,
      "--sys-menu-text": text,
      "--sys-gray-text": readable(mix(face, text, 0.4), text, face),
      "--sys-frame": text,
      "--sys-error": readable("#c01010", text, face, window),
    });
  }
  if (title !== standard.title || titleGrad !== standard.titleGrad) {
    const text = ink(title);
    Object.assign(colors, {
      "--sys-title": title,
      "--sys-title-mid": readable(mix(title, titleGrad, 0.25), title, text),
      "--sys-title-grad": titleGrad,
      "--sys-title-text": text,
      "--sys-sel": title,
      "--sys-sel-text": text,
      "--sys-sel-focus": mix(title, "#ffffff", 0.8),
    });
  }
  if (window !== standard.window) {
    colors["--sys-window"] = window;
    colors["--sys-window-text"] = ink(window);
  }
  if (Object.keys(colors).some((name) => name !== "--sys-desktop")) {
    colors["--sys-hot"] = readable(title, ink(window), window, face);
  }
  return colors;
}

/** @param {Seeds} seeds */
export const pack = ({ desktop, face, title, titleGrad, window }) =>
  [desktop, face, title, titleGrad, window].map((color) => color.slice(1)).join("-");

/** Reads what pack() wrote, from a shared link. @param {string} text @returns {Seeds | undefined} */
export function unpack(text) {
  const parts = text.split("-");
  if (parts.length !== 5 || !parts.every((part) => /^[0-9a-f]{6}$/i.test(part))) return undefined;
  const [desktop, face, title, titleGrad, window] = parts.map((part) => `#${part.toLowerCase()}`);
  return /** @type {Seeds} */ ({ desktop, face, title, titleGrad, window });
}
