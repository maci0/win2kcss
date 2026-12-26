/** Every documented example on one sheet, against the committed picture of it. */
import { expect, test } from "@playwright/test";
import { example, examples, show } from "./page.ts";

/* Without `contain`, the height of tabs in columns depends on how often Firefox lays them out. */
const layout = `<style>
  html { width: 1520px }
  html::-webkit-scrollbar { display: none }
  body { margin: 8px; width: 1500px; columns: 3; background: var(--sys-face) }
  figure { margin: 0 0 12px; break-inside: avoid }
  figure:has(.win2k-tabs) { contain: layout }
  figure:has(dialog, .win2k-desktop, .win2k-wizard) { max-width: 495px }
  .win2k-filedlg { width: 490px }
</style>`;
const figures = (names: string[]) =>
  names.map((name) => `<figure>${example(name).replaceAll('"icons/', '"/icons/')}</figure>`).join("\n");
const sheet = figures(examples.filter((name) => !name.startsWith("xp-")));

for (const [name, mode] of [
  ["default", "win2k"],
  ["accessible", "win2k win2k-accessible"],
] as const) {
  test(`components, ${name}`, async ({ page }) => {
    if (page.viewportSize()) await page.setViewportSize({ width: 1520, height: 1500 });
    await show(page, sheet, { mode, head: layout });
    await expect(page).toHaveScreenshot(`${name}.png`, { fullPage: true });
  });
}

test("components, Windows XP", async ({ page }) => {
  if (page.viewportSize()) await page.setViewportSize({ width: 1520, height: 1500 });
  await show(page, figures(examples), { mode: "win2k win2k-xp", css: ["win2k", "xp"], head: layout });
  await expect(page).toHaveScreenshot("xp.png", { fullPage: true });
});

test("menus open below and beside their titles", async ({ page }) => {
  const open = example("menubar").replaceAll('aria-expanded="false"', 'aria-expanded="true"');
  await show(page, open, { mode: "win2k" });
  await expect(page).toHaveScreenshot("menus.png", { clip: { x: 0, y: 0, width: 360, height: 220 } });
});

test.describe("with forced colors", () => {
  /* Set on context at final size: emulateMedia() or resizing (including full-page screenshots)
     leaves only the media query active. */
  test.use({ contextOptions: { forcedColors: "active" }, viewport: { width: 1520, height: 2000 } });
  test("forced colors", async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "only Chromium emulates forced colors");
    await show(page, sheet, { head: layout });
    await expect(page).toHaveScreenshot("forced-colors.png");
  });
});
