/** The default palette passes WCAG AA where the library puts text on it. */
import { expect, test } from "bun:test";

const css = await Bun.file(new URL("../../src/css/tokens.css", import.meta.url)).text();
const palette = (block: string) =>
  new Map([...block.matchAll(/--sys-([\w-]+):\s*(#[0-9a-f]{6})/g)].map((m) => [m[1], m[2]]));
const accessible = palette(css.slice(0, css.indexOf(":where(.win2k-accurate)")));
const accurate = palette(css.slice(css.indexOf(":where(.win2k-accurate)"), css.indexOf("@media (forced-colors")));

function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((i) => {
    const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(colors: ReadonlyMap<string | undefined, string | undefined>, text: string, on: string): number {
  const [a, b] = [text, on]
    .map((name) => {
      const value = colors.get(name);
      if (!value) throw new Error(`no --sys-${name}`);
      return luminance(value);
    })
    .sort((x, y) => y - x);
  return ((a ?? 0) + 0.05) / ((b ?? 0) + 0.05);
}

const pairs = [
  ["text", "face"],
  ["gray-text", "face"],
  ["window-text", "window"],
  ["title-text", "title"],
  ["title-text", "title-grad"],
  ["ititle-text", "ititle"],
  ["ititle-text", "ititle-grad"],
  ["sel-text", "sel"],
  ["info-text", "info"],
  ["hot", "face"],
  ["error", "face"],
  ["hilight", "app-workspace"],
  ["hilight", "desktop"],
] as const;

test.each(pairs)("--sys-%s on --sys-%s is at least 4.5:1", (text, on) => {
  expect(contrast(accessible, text, on)).toBeGreaterThanOrEqual(4.5);
});

test("win2k-accurate restores the values Windows 2000 used", () => {
  expect(Object.fromEntries(accurate)).toEqual({
    "app-workspace": "#808080",
    "gray-text": "#808080",
    "title-grad": "#a6caf0",
    ititle: "#808080",
    "ititle-grad": "#c0c0c0",
    "ititle-text": "#d4d0c8",
  });
});
