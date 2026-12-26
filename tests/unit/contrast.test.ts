/** Text the library puts on its own colors passes WCAG AA, and each palette holds what the docs say. */
import { expect, test } from "bun:test";
import { mix } from "../../site/js/schemes.js";

const css = await Bun.file(new URL("../../src/css/tokens.css", import.meta.url)).text();
/** The `--sys-*` colors of the rule that starts with `selector`, after `from`. */
function palette(selector: string, from = 0): Map<string | undefined, string | undefined> {
  const start = css.indexOf(`${selector} {`, from);
  if (start < 0) throw new Error(`no rule ${selector}`);
  const block = css.slice(start, css.indexOf("}", start));
  return new Map([...block.matchAll(/--sys-([\w-]+):\s*(#[0-9a-f]{6})/g)].map((m) => [m[1], m[2]]));
}
const standard = palette(":where(:root)");
const changed = palette(":where(.win2k-accessible)");
/** With the colors under the end of a title, which core.css mixes from the two ends. */
function withMiddle(colors: Map<string | undefined, string | undefined>) {
  for (const [name, amount] of [
    ["title", 0.21],
    ["ititle", 0.06],
  ] as const) {
    colors.set(`${name}-mid`, mix(colors.get(name) ?? "", colors.get(`${name}-grad`) ?? "", amount));
  }
  return colors;
}
const accessible = withMiddle(new Map([...standard, ...changed]));
withMiddle(standard);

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
  ["window-text", "window"],
  ["title-text", "title"],
  ["title-text", "title-mid"],
  ["ititle-text", "ititle"],
  ["ititle-text", "ititle-mid"],
  ["sel-text", "sel"],
  ["info-text", "info"],
  ["hot", "face"],
  ["error", "face"],
  ["hilight", "app-workspace"],
  ["hilight", "desktop"],
] as const;

test.each(pairs)("--sys-%s on --sys-%s is at least 4.5:1", (text, on) => {
  expect(contrast(standard, text, on)).toBeGreaterThanOrEqual(4.5);
  expect(contrast(accessible, text, on)).toBeGreaterThanOrEqual(4.5);
});

test.each([
  ["gray-text", "face"],
  ["title-text", "title-grad"],
  ["ititle-text", "ititle-grad"],
] as const)("win2k-accessible brings --sys-%s on --sys-%s to 4.5:1", (text, on) => {
  expect(contrast(accessible, text, on)).toBeGreaterThanOrEqual(4.5);
});

test("win2k-accessible brings disabled text on the selection to 4.5:1", () => {
  const amounts = [...css.matchAll(/--_y: color-mix\(in srgb, var\(--sys-sel\) (\d+)%, var\(--sys-sel-text\)\)/g)];
  expect(amounts).toHaveLength(2);
  for (const [, amount] of amounts) {
    const text = mix(accessible.get("sel-text") ?? "", accessible.get("sel") ?? "", Number(amount) / 100);
    expect(contrast(new Map([...accessible, ["disabled", text]]), "disabled", "sel")).toBeGreaterThanOrEqual(4.5);
  }
});

test("win2k-dark has 4.5:1 text everywhere", async () => {
  const sheet = await Bun.file(new URL("../../src/css/dark.css", import.meta.url)).text();
  const names = [...sheet.matchAll(/--sys-([\w-]+):\s*(#[0-9a-f]{6})/g)];
  const dark = withMiddle(new Map([...standard, ...names.map((m) => [m[1], m[2]] as const)]));
  dark.set("disabled", /--_y: (#[0-9a-f]{6})/.exec(sheet)?.[1]);
  const more = [
    ["gray-text", "face"],
    ["gray-text", "window"],
    ["title-text", "title-grad"],
    ["ititle-text", "ititle-grad"],
    ["hot", "window"],
    ["error", "window"],
    ["disabled", "sel"],
    ["menu-text", "menu"],
  ] as const;
  // The lit edge is no text color here: white text lies on the desktop and the workspace.
  for (const [text, on] of [...pairs.filter(([name]) => name !== "hilight"), ...more]) {
    expect(`${text} on ${on}: ${contrast(dark, text, on) >= 4.5}`).toBe(`${text} on ${on}: true`);
  }
});

test("prefers-contrast applies the colors of win2k-accessible", () => {
  expect(palette(":where(:root)", css.indexOf("prefers-contrast"))).toEqual(changed);
});

test("win2k-accurate restores the values Windows 2000 used", () => {
  expect(Object.fromEntries(palette(":where(.win2k-accurate)"))).toEqual({
    "app-workspace": "#808080",
    "gray-text": "#808080",
    "title-grad": "#a6caf0",
    ititle: "#808080",
    "ititle-grad": "#c0c0c0",
    "ititle-text": "#d4d0c8",
  });
});
