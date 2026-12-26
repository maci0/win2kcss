/** Every documented example on one sheet, against the committed picture of it. */
import { expect, type Page, test } from "@playwright/test";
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

/** What a script fills or drops: the sheets above run none. */
async function opened(page: Page, options: { mode?: string; css?: string[] } = {}) {
  await page.clock.setFixedTime(new Date("2026-12-26T12:00:00Z"));
  const head = `<style>
    body { display: flex; gap: 24px }
    figure { margin: 0 0 12px }
    figure:has(.win2k-combo) { margin-bottom: 112px } /* room for the list */
  </style>`;
  const columns = [["calendar", "overflow"], ["datefield"], ["combo-list", "file"]];
  const body = columns.map((names) => `<div>${figures(names)}</div>`).join("");
  await show(page, body, { ...options, auto: true, head });
  await page.locator(".win2k-datefield > button").press("Enter");
  await expect(page.locator('.win2k-popup td[tabindex="0"]')).toBeFocused();
  await page.locator(".win2k-combo").press("F4");
  await expect(page.locator(".win2k-popup:popover-open")).toHaveCount(2);
}
const clip = { x: 0, y: 0, width: 800, height: 290 };

test.describe("with a script", () => {
  test.use({ locale: "en-US", timezoneId: "UTC" });
  for (const [name, mode, css] of [
    ["opened", "win2k", ["win2k"]],
    ["opened-accessible", "win2k win2k-accessible", ["win2k"]],
    ["opened-xp", "win2k win2k-xp", ["win2k", "xp"]],
  ] as const) {
    test(`components, ${name}`, async ({ page }) => {
      await opened(page, { mode, css: [...css] });
      await expect(page).toHaveScreenshot(`${name}.png`, { clip });
    });
  }
});

test("menus open below and beside their titles", async ({ page }) => {
  const open = example("menubar").replaceAll('aria-expanded="false"', 'aria-expanded="true"');
  await show(page, open, { mode: "win2k" });
  await expect(page).toHaveScreenshot("menus.png", { clip: { x: 0, y: 0, width: 360, height: 220 } });
});

test.describe("with forced colors", () => {
  /* Set on context at final size: emulateMedia() or resizing (including full-page screenshots)
     leaves only the media query active. */
  test.use({ contextOptions: { forcedColors: "active" }, viewport: { width: 1520, height: 2800 }, locale: "en-US" });
  test("forced colors", async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "only Chromium emulates forced colors");
    await show(page, sheet, { head: layout });
    await expect(page).toHaveScreenshot("forced-colors.png");
  });
  test("forced colors, opened", async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "only Chromium emulates forced colors");
    await opened(page);
    await expect(page).toHaveScreenshot("opened-forced-colors.png", { clip });
  });
});
