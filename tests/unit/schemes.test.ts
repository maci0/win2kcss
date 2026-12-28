/** Every scheme in Display Properties, and any the visitor makes, keeps its text readable. */
import { expect, test } from "bun:test";
import { contrast, derive, isDark, mix, pack, schemes, unpack } from "../../site/js/schemes.js";

const pairs: [string, string][] = [
  ["--sys-text", "--sys-face"],
  ["--sys-error", "--sys-face"],
  ["--sys-window-text", "--sys-window"],
  ["--sys-hot", "--sys-window"],
  ["--sys-title-text", "--sys-title"],
  ["--sys-title-text", "--sys-title-mid"],
  ["--sys-ititle-text", "--sys-ititle"],
  ["--sys-ititle-text", "--sys-ititle-mid"],
  ["--sys-sel-text", "--sys-sel"],
];
const css = await Bun.file(new URL("../../src/css/tokens.css", import.meta.url)).text();
const sheet = await Bun.file(new URL("../../src/css/dark.css", import.meta.url)).text();
const defaults: Record<string, string> = Object.fromEntries(
  [...css.slice(0, css.indexOf("@media")).matchAll(/(--sys-[\w-]+):\s*(#[0-9a-f]{6})/g)].map((m) => [m[1], m[2]]),
);

defaults["--sys-title-mid"] = mix(defaults["--sys-title"] ?? "", defaults["--sys-title-grad"] ?? "", 0.21);
defaults["--sys-ititle-mid"] = mix(defaults["--sys-ititle"] ?? "", defaults["--sys-ititle-grad"] ?? "", 0.06);

for (const [name, seeds] of Object.entries(schemes)) {
  test(`${name} has 4.5:1 text`, () => {
    const colors: Record<string, string> = { ...defaults, ...derive(seeds) };
    for (const [text, on] of pairs) {
      expect(`${text} ${contrast(colors[text] ?? "", colors[on] ?? "") >= 4.5}`).toBe(`${text} true`);
    }
  });
}

test("schemes with light text fade disabled icons, the others keep them embossed", () => {
  expect(derive(schemes.Night as never)["--win2k-disabled"]).toContain("opacity");
  expect(derive(schemes.Pine as never)["--win2k-disabled"]).toBeUndefined();
});

test("a dark scheme sets every color that dark.css would, so that a color like the standard one is kept", () => {
  const { Night, Standard } = schemes;
  if (!Night || !Standard) throw new Error("no such scheme");
  expect([isDark(Night), isDark(Standard)]).toEqual([true, false]);
  const seeds = { ...Night, title: Standard.title };
  expect(derive(seeds)).toMatchObject({ "--sys-title": "#0a246a", "--sys-sel": "#0a246a", "color-scheme": "dark" });
  const dark = new Set(sheet.match(/--sys-[\w-]+(?=:)/g));
  for (const name of ["--sys-app-workspace", "--sys-info", "--sys-info-text"]) dark.delete(name);
  expect([...dark].filter((name) => !(name in derive(seeds)))).toEqual([]);
});

test("the standard scheme overrides nothing", () => {
  expect(derive(schemes.Standard as never)).toEqual({});
});

test("a shared link gives back the same colors, and nothing else is accepted", () => {
  for (const seeds of Object.values(schemes)) expect(unpack(pack(seeds))).toEqual(seeds);
  const [desktop, face, title, titleGrad, window] = pack(schemes.Pine as never).split("-");
  expect(unpack([desktop, face, title, titleGrad, window].join("-"))).toMatchObject({
    title: schemes.Pine?.title,
    window: schemes.Pine?.window,
    ititle: schemes.Standard?.ititle,
  });
  for (const text of ["", "red-red-red-red-red", "000000-000000", `${"000000-".repeat(5)}000000`, "0-0-0-0-;}*{"]) {
    expect(unpack(text)).toBeUndefined();
  }
});
