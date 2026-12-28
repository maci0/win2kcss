/** Color schemes: seven seed colors; derived colors preserve text contrast. */

export type Seeds = {
  desktop: string;
  face: string;
  title: string;
  titleGrad: string;
  ititle: string;
  ititleGrad: string;
  window: string;
};

export const schemes: Record<string, Seeds> = {
  Standard: {
    desktop: "#3a6ea5",
    face: "#d4d0c8",
    title: "#0a246a",
    titleGrad: "#a6caf0",
    ititle: "#707070",
    ititleGrad: "#c0c0c0",
    window: "#ffffff",
  },
  Pine: {
    desktop: "#2d4a3e",
    face: "#cfd3c4",
    title: "#1f4d3a",
    titleGrad: "#a9cbb4",
    ititle: "#5f6f62",
    ititleGrad: "#b4bfb0",
    window: "#fdfdf6",
  },
  Brick: {
    desktop: "#5b2a26",
    face: "#ddd0c4",
    title: "#7a2418",
    titleGrad: "#e3a987",
    ititle: "#7d6a60",
    ititleGrad: "#cdbcae",
    window: "#fffaf2",
  },
  Plum: {
    desktop: "#4b3b63",
    face: "#d3cbd9",
    title: "#4a2466",
    titleGrad: "#c9a9d6",
    ititle: "#746a7c",
    ititleGrad: "#c2b9c9",
    window: "#ffffff",
  },
  Slate: {
    desktop: "#4a5560",
    face: "#c4cad0",
    title: "#2b3a4a",
    titleGrad: "#a3b4c4",
    ititle: "#66717c",
    ititleGrad: "#b6bfc8",
    window: "#f8fafc",
  },
  Mustard: {
    desktop: "#6b5a1e",
    face: "#e0d6b0",
    title: "#5c4a0c",
    titleGrad: "#d9c26a",
    ititle: "#7a6f48",
    ititleGrad: "#cdc294",
    window: "#fffdf0",
  },
  Night: {
    desktop: "#101418",
    face: "#33383e",
    title: "#1c4f7c",
    titleGrad: "#6fa3c4",
    ititle: "#50585f",
    ititleGrad: "#858e96",
    window: "#1b1e22",
  },
};

/** Precomputed sRGB byte to linear luminance channel LUT. */
const LINEAR = Float64Array.from({ length: 256 }, (_, i) => {
  const c = i / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
});

const rgb = (hex: string) => Number.parseInt(hex.slice(1), 16);

/** `amount` of `b` in `a`. */
export function mix(a: string, b: string, amount: number) {
  const ca = rgb(a);
  const cb = rgb(b);
  const r = Math.round(((ca >> 16) & 255) + (((cb >> 16) & 255) - ((ca >> 16) & 255)) * amount);
  const g = Math.round(((ca >> 8) & 255) + (((cb >> 8) & 255) - ((ca >> 8) & 255)) * amount);
  const bl = Math.round((ca & 255) + ((cb & 255) - (ca & 255)) * amount);
  return `#${((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1)}`;
}

/** Relative luminance as in WCAG 2. */
function luminance(hex: string) {
  const c = rgb(hex);
  return (
    0.2126 * (LINEAR[(c >> 16) & 255] ?? 0) + 0.7152 * (LINEAR[(c >> 8) & 255] ?? 0) + 0.0722 * (LINEAR[c & 255] ?? 0)
  );
}

export function contrast(a: string, b: string) {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** Black or white, whichever reads better. */
const ink = (on: string) => (contrast("#ffffff", on) >= contrast("#000000", on) ? "#ffffff" : "#000000");

/** The softest step from `color` toward `text` that still reads on `on`. */
function readable(color: string, text: string, ...on: string[]) {
  for (let step = 0; step <= 20; step++) {
    const candidate = mix(color, text, step / 20);
    if (on.every((background) => contrast(candidate, background) >= 4.5)) return candidate;
  }
  return text;
}

/** Light text on dialogs and in windows, as `win2k-dark` expects. */
export const isDark = ({ face, window }: Seeds) => ink(face) === "#ffffff" && ink(window) === "#ffffff";

/** The properties that differ from the defaults of the library, or all of them where `dark.css` has its own. */
export function derive(seeds: Seeds): Record<string, string> {
  const standard: Partial<Seeds> = isDark(seeds) ? {} : (schemes.Standard as Seeds);
  const { desktop, face, title, titleGrad, ititle, ititleGrad, window } = seeds;
  const colors: Record<string, string> = {};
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
    if (text === "#ffffff") colors["--win2k-disabled"] = "grayscale(1) contrast(0.5) opacity(0.7)";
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
  if (ititle !== standard.ititle || ititleGrad !== standard.ititleGrad) {
    const text = ink(ititle);
    Object.assign(colors, {
      "--sys-ititle": ititle,
      "--sys-ititle-mid": readable(mix(ititle, ititleGrad, 0.25), ititle, text),
      "--sys-ititle-grad": ititleGrad,
      "--sys-ititle-text": text,
    });
  }
  if (window !== standard.window) {
    colors["--sys-window"] = window;
    colors["--sys-window-text"] = ink(window);
    if (ink(window) === "#ffffff") colors["color-scheme"] = "dark";
  }
  if (Object.keys(colors).some((name) => name !== "--sys-desktop")) {
    // On dark windows the lighter title color keeps its hue; the darker one would fade to gray.
    const text = ink(window);
    colors["--sys-hot"] = readable(text === "#ffffff" ? titleGrad : title, text, window, face);
  }
  return colors;
}

/** The order of the colors in a shared link. */
const order = ["desktop", "face", "title", "titleGrad", "window", "ititle", "ititleGrad"] as const;

export const pack = (seeds: Seeds) => order.map((name) => seeds[name].slice(1)).join("-");

/** Unpacks a shared-link scheme from `pack()` (pre-0.6 links omit inactive title-bar colors). */
export function unpack(text: string): Seeds | undefined {
  const parts = text.split("-");
  if (![5, order.length].includes(parts.length) || !parts.every((part) => /^[0-9a-f]{6}$/i.test(part)))
    return undefined;
  const colors = Object.fromEntries(parts.map((part, i) => [order[i] ?? "", `#${part.toLowerCase()}`]));
  return { ...schemes.Standard, ...colors } as Seeds;
}
