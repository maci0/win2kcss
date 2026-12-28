/** What the library must not do to a page, and what everybody must be able to use. */
import { expect, type Page, test } from "@playwright/test";
import { colors, example, examples, show, strict } from "./page.ts";

const foreign = `
  <h1>Heading</h1><p>Text with a <a href="#x">link</a>, <code>code</code> and a <b>bold</b> word.</p>
  <button>Button</button> <input value="Text"> <input type="checkbox" checked> <input type="range">
  <select><option>One</option></select> <textarea>Notes</textarea>
  <fieldset><legend>Legend</legend>Field</fieldset> <progress value="1" max="2"></progress>
  <table><tr><th>Head</th><th aria-sort="ascending"><button>Sort</button></th><td>Cell</td></tr></table> <ul><li>Item</li></ul>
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
  expect(await button.evaluate((el) => el.getBoundingClientRect().height)).toBe(23);
});

const plain: Record<string, string[]> = {
  fields: [
    ...["text", "search", "email", "url", "tel", "password"].map(
      (t) => `<input type="${t}" class="win2k-edit" value="a">`,
    ),
    '<input type="number" class="win2k-edit" value="1">',
    '<input type="date" class="win2k-edit" value="2000-02-17">',
    '<input type="time" class="win2k-edit" value="09:30">',
    '<input type="datetime-local" class="win2k-edit" value="2000-02-17T09:30">',
    '<input class="win2k-edit" disabled value="a">',
    '<input class="win2k-edit" aria-invalid="true" value="a">',
    '<textarea class="win2k-edit" rows="2">a</textarea>',
    '<select class="win2k-select"><option>a</option></select>',
    '<select class="win2k-listbox" size="3"><option selected>a</option><option>b</option></select>',
    '<input type="color" class="win2k-color">',
  ],
  buttons: [
    '<button class="win2k-button">OK</button>',
    '<input type="submit" class="win2k-button" value="OK">',
    '<label class="win2k-label"><input type="checkbox" class="win2k-checkbox" checked> a</label>',
    '<label class="win2k-label"><input type="radio" class="win2k-radio" checked> a</label>',
    '<label class="win2k-label"><input type="checkbox" role="switch" class="win2k-switch" checked> a</label>',
    '<input type="range" class="win2k-trackbar">',
  ],
  "other elements": [
    '<fieldset class="win2k-groupbox"><legend>a</legend>b</fieldset>',
    '<details class="win2k-disclosure" open><summary>a</summary>b</details>',
    '<span>a <kbd class="win2k-kbd">F1</kbd></span>',
    '<hr class="win2k-separator">',
    '<progress class="win2k-progress" value="0.4"></progress>',
    '<table class="win2k-table"><tr><th>a</th></tr><tr><td><input type="checkbox" class="win2k-checkbox"></td></tr></table>',
  ],
};
for (const [name, parts] of Object.entries(plain)) {
  test(`native sheet gives ${name} the exact look of the classes`, async ({ page }) => {
    const body = (html: string) =>
      `<div style="display:grid;grid-template-columns:repeat(3,170px);gap:4px;align-items:start">${html}</div>`;
    const shot = async (html: string) => {
      await show(page, body(html), { css: ["win2k", "native"] });
      return (await colors(page, { x: 0, y: 0, width: 540, height: 260 })).map((row) => row.join(" "));
    };
    const cells = parts.map((part) => `<div>${part}</div>`).join("");
    const wanted = await shot(cells);
    expect(await shot(cells.replaceAll(/ class="win2k-\w+"/g, ""))).toEqual(wanted);
  });
}

test("a class of the page beats the native sheet", async ({ page }) => {
  await show(page, '<button class="mine">Mine</button>', {
    css: ["win2k", "native"],
    head: "<style>.mine { background: rgb(1, 2, 3) }</style>",
  });
  expect(await page.locator(".mine").evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgb(1, 2, 3)");
});

test("native sheet keeps hidden elements and closed dialogs hidden", async ({ page }) => {
  await show(
    page,
    '<button id="hb" hidden>Nope</button><details id="hd" hidden><summary>S</summary></details><dialog id="dlg">D</dialog>',
    {
      css: ["win2k", "native"],
    },
  );
  for (const id of ["#hb", "#hd", "#dlg"]) {
    expect(await page.locator(id).evaluate((el) => getComputedStyle(el).display), id).toBe("none");
  }
});

test("native list-box select gives checked options readable selection contrast", async ({ page }) => {
  await show(page, '<select id="lb" size="4"><option selected>One</option><option>Two</option></select>', {
    css: ["win2k", "native"],
  });
  const checked = page.locator("#lb option:checked");
  expect(await checked.evaluate((el) => getComputedStyle(el).color)).toBe("rgb(255, 255, 255)");
});

test("native sheet styles role=switch without changing checkboxes or buttons", async ({ page }) => {
  await show(
    page,
    '<input id="cb" type="checkbox"><label id="lsw"><input id="sw" type="checkbox" role="switch" aria-checked="true" checked> On</label><label id="lbsw"><button id="bsw" type="button" role="switch" aria-checked="false"></button> Off</label><button id="btn" type="button">OK</button>',
    { css: ["win2k", "native"] },
  );
  const box = (id: string) => page.locator(id).boundingBox();
  expect((await box("#cb"))?.width).toBe(13);
  expect((await box("#sw"))?.width).toBe(32);
  expect((await box("#sw"))?.height).toBe(17);
  expect((await box("#bsw"))?.width).toBe(32);
  expect((await box("#bsw"))?.height).toBe(17);
  expect((await box("#btn"))?.width).toBeCloseTo(75, 3);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  expect(await page.locator("#lsw").evaluate((el) => getComputedStyle(el, "::after").left)).toBe("35px");
});

test("native sheet leaves no win2k-* class selector inside native.css and highlights latched buttons in forced colors", async ({
  page,
  browserName,
}) => {
  await show(
    page,
    '<button id="cur" type="button" aria-current="page">Now</button><button id="prs" type="button" aria-pressed="true">On</button>',
    { css: ["win2k", "native"] },
  );
  const leaks = await page.evaluate(() => {
    const sheet = [...document.styleSheets].find((s) => s.href?.includes("native."));
    if (!sheet) return ["missing native.css"];
    const walk = (rules: CSSRuleList): string[] =>
      [...rules].flatMap((r) => {
        if ("selectorText" in r) {
          // A class inside `:not()` asks for nothing.
          const text = String(r.selectorText).replaceAll(/:not\((?:[^()]|\([^()]*\))*\)/g, "");
          return /\.win2k-/.test(text) ? [text] : [];
        }
        return "cssRules" in r ? walk((r as CSSGroupingRule).cssRules) : [];
      });
    return walk(sheet.cssRules);
  });
  expect(leaks).toEqual([]);
  if (browserName !== "chromium") return;
  await page.emulateMedia({ forcedColors: "active" });
  for (const id of ["#cur", "#prs"]) {
    expect(await page.locator(id).evaluate((el) => getComputedStyle(el).forcedColorAdjust), id).toBe("none");
  }
});

test("no component needs unsafe-inline", async ({ page }) => {
  const violations: string[] = [];
  page.on("console", (message) => {
    if (/content.security.policy/i.test(message.text())) violations.push(message.text());
  });
  await page.addInitScript(() => {
    (window as unknown as { __csp: string[] }).__csp = [];
    document.addEventListener("securitypolicyviolation", (event) => {
      (window as unknown as { __csp: string[] }).__csp.push(`${event.violatedDirective}: ${event.blockedURI}`);
    });
  });
  const body = examples
    .map((name) =>
      example(name)
        .replace(/ style="[^"]*"/g, "")
        .replaceAll('"icons/', '"/icons/'),
    )
    .join("");
  await show(page, body, { auto: true, csp: strict });
  await expect(page.locator(".win2k-task", { hasText: "Notes" })).toHaveCount(1);
  expect(violations).toEqual([]);
  expect(await page.evaluate(() => (window as unknown as { __csp: string[] }).__csp)).toEqual([]);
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

const clickable = "button, input, select, textarea, summary, [role=option], a[class]";

/** WCAG 2.5.8 exceptions: spin buttons, whose field does the same, and parts with 24px of room around them. */
const exempt = ".win2k-spinner > *, .win2k-ip > *, .win2k-datefield > input, input[type=range]";

test("win2k-accessible makes everything clickable at least 24 pixels", async ({ page }) => {
  await show(page, examples.map((name) => example(name)).join("<br>"), { mode: "win2k win2k-accessible" });
  const small = await page.evaluate(
    ([all, skip]) => {
      const out: string[] = [];
      for (const el of document.querySelectorAll(all as string)) {
        if (el.matches(skip as string) || !el.checkVisibility()) continue;
        const { width, height } = el.getBoundingClientRect();
        // Small parts take clicks on a larger ::before.
        const area = getComputedStyle(el, "::before");
        const size = (own: number, side: "width" | "height") =>
          area.position === "absolute" ? Math.max(own, Number.parseFloat(area[side]) || 0) : own;
        if (Math.min(size(width, "width"), size(height, "height")) < 23.99) {
          out.push(`${el.className} ${width}x${height}`);
        }
      }
      return out;
    },
    [clickable, exempt],
  );
  expect(small).toEqual([]);
});

test("checkbox and radio hit areas fit inside accessible listview rows", async ({ page, browserName }) => {
  const html = `<div class="win2k-listview"><table class="win2k-table"><tbody>
    <tr><td><label class="win2k-label"><input type="checkbox" class="win2k-checkbox">One</label></td></tr>
    <tr><td><label class="win2k-label"><input type="radio" class="win2k-radio" name="r" checked>Two</label></td></tr>
  </tbody></table></div>`;
  await show(page, html, { mode: "win2k win2k-accessible" });
  const check = () =>
    page.evaluate(() => {
      const lv = document.querySelector(".win2k-listview") as HTMLElement;
      const hits = [...document.querySelectorAll("input")].map((el) =>
        Number.parseFloat(getComputedStyle(el, "::before").height),
      );
      return { overflow: lv.scrollHeight - lv.clientHeight, hits };
    });
  for (const forced of browserName === "chromium" ? (["none", "active"] as const) : (["none"] as const)) {
    if (browserName === "chromium") await page.emulateMedia({ forcedColors: forced });
    const { overflow, hits } = await check();
    expect(overflow, forced).toBe(0);
    for (const hit of hits) {
      expect(hit, forced).toBeGreaterThanOrEqual(23.99);
      expect(hit, forced).toBeLessThanOrEqual(24.01);
    }
  }
});

for (const mode of ["win2k", "win2k win2k-accessible"]) {
  test(`${mode}: a click on the edge of a control reaches it, not its neighbor`, async ({ page }) => {
    // Apart, because WebKit gives the last row of a button to a line that touches it.
    await show(page, examples.map((name) => `<div style="padding:4px 0">${example(name)}</div>`).join(""), { mode });
    const missed = await page.evaluate((all) => {
      const out: string[] = [];
      for (const el of document.querySelectorAll(all)) {
        // Windows in the background lie under others.
        if (!el.checkVisibility() || el.closest("[inert], .win2k-mdi > .win2k-inactive")) continue;
        el.scrollIntoView({ block: "center" });
        const { left, right, top, bottom } = el.getBoundingClientRect();
        for (const x of [left + 1, right - 1]) {
          for (const y of [top + 1, bottom - 1]) {
            const hit = document.elementFromPoint(x, y);
            // The selected tab lies 2px over its neighbors, a splitter takes 4px of them. Buttons cover
            // those of the browser in its date and time fields.
            const over = "[role=tab][aria-selected=true], .win2k-splitter, :is([type=date], [type=time]) ~ button";
            if (!hit || el.contains(hit) || hit.contains(el) || hit.matches(over)) continue;
            out.push(`${el.className} at ${x - left},${y - top}: ${hit.className}`);
          }
        }
      }
      return out;
    }, clickable);
    expect(missed).toEqual([]);
  });
}

test("text spacing does not cut anything off", async ({ page }) => {
  const spacing =
    "* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important }";
  const names = ["button", "fields", "checkbox", "radio", "msgbox", "tabs"];
  await show(page, names.map((name) => example(name)).join(""), { head: `<style>${spacing}</style>` });
  const cut = await page.evaluate(() =>
    [...document.querySelectorAll("button, label, .win2k-msgbox-text")]
      .filter((el) => el.textContent?.trim())
      .filter((el) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        const [text, box] = [range.getBoundingClientRect(), el.getBoundingClientRect()];
        return text.top < box.top - 1 || text.bottom > box.bottom + 1 || text.right > box.right + 1;
      })
      .map((el) => `${el.className} ${el.textContent?.trim()}`),
  );
  expect(cut).toEqual([]);
});

test("focus is visible on every control", async ({ page }) => {
  await show(
    page,
    [
      "button",
      "split",
      "segmented",
      "fields",
      "checkbox",
      "switch",
      "radio",
      "listbox",
      "tabs",
      "trackbar",
      "spinner",
      "tree-details",
      "toolbar",
    ]
      .map(example)
      .join(""),
  );
  const plain: string[] = [];
  const count = await page.locator("button, input, select, textarea, a, summary, [tabindex]").count();
  for (let i = 0; i < count + 4; i++) {
    await page.keyboard.press("Tab");
    const invisible = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return "";
      const lines = [getComputedStyle(el)];
      if (el.parentElement?.matches(".win2k-label")) lines.push(getComputedStyle(el.parentElement, "::after"));
      const caret = el.matches("input:not([type=checkbox], [type=radio], [type=range]), textarea");
      const filled = el.matches("select") && getComputedStyle(el).color === "rgb(255, 255, 255)";
      return caret || filled || lines.some((style) => style.outlineStyle !== "none") ? "" : el.className || el.tagName;
    });
    if (invisible) plain.push(invisible);
  }
  expect(plain).toEqual([]);
});
