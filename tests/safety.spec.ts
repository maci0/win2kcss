/** What the library must not do to a page, and what everybody must be able to use. */
import { expect, type Page, test } from "@playwright/test";
import { example, examples, show, strict } from "./page.ts";

const foreign = `
  <h1>Heading</h1><p>Text with a <a href="#x">link</a>, <code>code</code> and a <b>bold</b> word.</p>
  <button>Button</button> <input value="Text"> <input type="checkbox" checked> <input type="range">
  <select><option>One</option></select> <textarea>Notes</textarea>
  <fieldset><legend>Legend</legend>Field</fieldset> <progress value="1" max="2"></progress>
  <table><tr><th>Head</th><td>Cell</td></tr></table> <ul><li>Item</li></ul>
  <details><summary>Summary</summary>More</details> <dialog open>Dialog</dialog> <canvas></canvas><hr>`;

/** Every computed style of every element, without custom properties. */
const styles = (page: Page) =>
  page.evaluate(() =>
    [document.documentElement, ...document.querySelectorAll("body, body *")].map((el) =>
      ["", "::before", "::after", "::selection"].map((pseudo) => {
        const style = getComputedStyle(el, pseudo || null);
        return `${el.tagName}${pseudo} ${[...style]
          .filter((name) => !name.startsWith("--"))
          .map((name) => `${name}:${style.getPropertyValue(name)}`)
          .join(";")}`;
      }),
    ),
  );

test("a page that opts into nothing looks the same", async ({ page }) => {
  await show(page, foreign, { css: [], mode: "" });
  const before = await styles(page);
  await show(page, foreign, { css: ["win2k", "native"], mode: "" });
  expect(await styles(page)).toEqual(before);
});

test("a subtree opts in and the rest of the page stays as it was", async ({ page }) => {
  const body = `<div id="theirs">${foreign}</div>`;
  await show(page, body, { css: [], mode: "" });
  const before = await styles(page);
  await show(page, `${body}<div data-theme="win2k" style="position:fixed;inset:0;overflow:auto">${foreign}</div>`, {
    css: ["win2k", "native"],
    mode: "",
  });
  expect((await styles(page)).slice(0, before.length)).toEqual(before);
  const button = page.locator("[data-theme] > button");
  expect(await button.evaluate((el) => getComputedStyle(el).borderRadius)).toBe("0px");
  expect(await button.evaluate((el) => el.getBoundingClientRect().height)).toBe(24);
});

test("a class of the page beats the native sheet", async ({ page }) => {
  await show(page, '<button class="mine">Mine</button>', {
    css: ["win2k", "native"],
    head: "<style>.mine { background: rgb(1, 2, 3) }</style>",
  });
  expect(await page.locator(".mine").evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgb(1, 2, 3)");
});

test("no component needs unsafe-inline", async ({ page }) => {
  const violations: string[] = [];
  page.on("console", (message) => {
    if (/content.security.policy/i.test(message.text())) violations.push(message.text());
  });
  const body = examples
    .map((name) =>
      example(name)
        .replace(/ style="[^"]*"/g, "")
        .replaceAll('"icons/', '"/icons/'),
    )
    .join("");
  await show(page, body, { auto: true, csp: strict });
  await expect(page.locator(".win2k-task")).toHaveCount(1);
  expect(violations).toEqual([]);
});

test("custom properties recolor a subtree that carries the class", async ({ page }) => {
  await show(
    page,
    '<div class="win2k" style="--sys-face:#336699;--sys-hilight:#6699cc"><button class="win2k-button">Blue</button></div>',
  );
  const background = await page.locator("button").evaluate((el) => getComputedStyle(el).background);
  expect(background).toContain("rgb(51, 102, 153)");
  expect(background).toContain("rgb(102, 153, 204)");
});

/** WCAG 2.5.8 exceptions: spin buttons, whose field does the same, and parts with 24px of room around them. */
const exempt = ".win2k-spinner > *, input[type=range]";

test("everything clickable is at least 24 pixels", async ({ page }) => {
  await show(page, examples.map((name) => example(name)).join("<br>"));
  const small = await page.evaluate((skip) => {
    const out: string[] = [];
    for (const el of document.querySelectorAll("button, input, select, textarea, summary, [role=option], a[class]")) {
      if (el.matches(skip) || !el.checkVisibility()) continue;
      const box = el.getBoundingClientRect();
      // Small parts take clicks on a larger ::before.
      const inset = Math.min(0, Number.parseFloat(getComputedStyle(el, "::before").top) || 0);
      const height = box.height - 2 * (getComputedStyle(el, "::before").position === "absolute" ? inset : 0);
      if (height < 23.99) out.push(`${el.className} ${height}`);
    }
    return out;
  }, exempt);
  expect(small).toEqual([]);
});

test("text spacing does not cut anything off", async ({ page }) => {
  const spacing =
    "* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important }";
  const names = ["button", "fields", "checkbox", "radio", "msgbox", "tabs"];
  await show(page, names.map((name) => example(name)).join(""), { head: `<style>${spacing}</style>` });
  const cut = await page.evaluate(() =>
    [...document.querySelectorAll("button, label, select, .win2k-msgbox-text")]
      .filter((el) => el.textContent?.trim())
      .filter((el) => el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1)
      .map((el) => `${el.className} ${el.textContent?.trim()}`),
  );
  expect(cut).toEqual([]);
});

test("focus is visible on every control", async ({ page }) => {
  await show(
    page,
    ["button", "fields", "checkbox", "radio", "listbox", "tabs", "trackbar", "spinner", "tree-details", "toolbar"]
      .map(example)
      .join(""),
  );
  const plain: string[] = [];
  const count = await page.locator("button, input, select, textarea, a, summary, [tabindex]").count();
  for (let i = 0; i < count + 4; i++) {
    await page.keyboard.press("Tab");
    const style = await page.evaluate(() => {
      const el = document.activeElement;
      return el && el !== document.body ? `${el.className}|${getComputedStyle(el).outlineStyle}` : "";
    });
    if (style.endsWith("|none")) plain.push(style);
  }
  expect(plain).toEqual([]);
});
