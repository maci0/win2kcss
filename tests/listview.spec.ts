/** The list view for many rows, driven the way a person would. */
import { expect, type Page, test } from "@playwright/test";
import { pixels, show, strict } from "./page.ts";

interface Item {
  name: string;
  size: number;
}
type Log = [string, unknown][];

async function start(page: Page, { width = 500, count = 2000, touch = "" } = {}) {
  await show(page, `<div class="win2k-listview" id="list" aria-label="Files"></div>`, {
    csp: strict,
  });
  await page.evaluate(
    async ({ width, count, touch }) => {
      const { listview } = await import(`${location.origin}/js/listview.js`);
      const box = document.querySelector("#list") as HTMLElement;
      Object.assign(box.style, { width: `${width}px`, height: "200px" });
      if (touch) document.documentElement.style.setProperty("--win2k-target", touch);
      const log: Log = [];
      for (const verb of ["change", "activate", "resize"]) {
        box.addEventListener(`win2k:${verb}`, (event) => log.push([verb, (event as CustomEvent).detail]));
      }
      const stop = new AbortController();
      const list = listview(box, {
        signal: stop.signal,
        icon: () => "/icons/file.svg",
        columns: [
          {
            id: "name",
            label: "Name",
            width: 200,
            cell: (i: Item) => i.name,
            compare: (a: Item, b: Item) => a.name.localeCompare(b.name),
          },
          {
            id: "size",
            label: "Size",
            width: 80,
            numeric: true,
            descending: true,
            cell: (i: Item) => `${i.size} KB`,
            compare: (a: Item, b: Item) => a.size - b.size,
          },
          { id: "type", label: "Type", width: 90, cell: () => "File" },
        ],
        sort: { id: "name" },
        compact: (i: Item) => ({ text: "File", side: `${i.size} KB` }),
        empty: "Nothing here.",
      });
      const items = Array.from({ length: count }, (_, i) => ({
        name: `file${String(i).padStart(4, "0")}`,
        size: (i * 7) % 1000,
      }));
      list.setItems(items);
      Object.assign(window, { list, items, log, stop });
    },
    { width, count, touch },
  );
}
const box = (page: Page) => page.getByRole("grid", { name: "Files" });
const selected = (page: Page) => page.locator('.win2k-listview-row[aria-selected="true"] .win2k-listview-label');
const log = (page: Page) => page.evaluate(() => (window as unknown as { log: Log }).log);

test("only the rows in view exist, and every one is reached", async ({ page }) => {
  await start(page);
  const rows = page.locator(".win2k-listview-row");
  expect(await rows.count()).toBeLessThan(40);
  await expect(box(page)).toHaveAttribute("aria-rowcount", "2001");
  await box(page).focus();
  await page.keyboard.press("ArrowDown");
  await expect(selected(page)).toHaveText("file0000");
  await page.keyboard.press("End");
  await expect(selected(page)).toHaveText("file1999");
  await expect(selected(page)).toBeInViewport({ ratio: 1 });
  const named = await box(page).getAttribute("aria-activedescendant");
  await expect(page.locator(`#${named}`)).toHaveAttribute("aria-rowindex", "2001");
  await page.keyboard.press("Home");
  await page.keyboard.press("PageDown");
  await expect(selected(page)).toHaveText("file0009");
  await box(page).evaluate((el) => {
    el.scrollTop = 17 * 1000;
  });
  await expect(page.getByText("file1003")).toBeInViewport();
  // The selected row stays, for aria-activedescendant.
  await expect(selected(page)).toHaveText("file0009");
  expect(await rows.count()).toBeLessThan(45);
});

test("typing finds a name, the header is not in the way of the row", async ({ page }) => {
  await start(page);
  await box(page).focus();
  await page.keyboard.type("file01");
  await expect(selected(page)).toHaveText("file0100");
  await page.keyboard.press("ArrowUp");
  const row = await selected(page).boundingBox();
  const head = await page.locator(".win2k-header").boundingBox();
  expect(row && head && row.y >= head.y + head.height).toBe(true);
});

test("a header sorts, turns around, and keeps the selected item", async ({ page }) => {
  await start(page);
  await page.getByText("file0003").click();
  const name = page.getByRole("columnheader", { name: "Name" });
  const size = page.getByRole("columnheader", { name: "Size" });
  await expect(name).toHaveAttribute("aria-sort", "ascending");
  await size.getByRole("button").click();
  await expect(size).toHaveAttribute("aria-sort", "descending");
  await expect(name).not.toHaveAttribute("aria-sort");
  await expect(selected(page)).toHaveText("file0003");
  await expect(selected(page)).toBeInViewport({ ratio: 1 });
  await size.getByRole("button").click();
  await expect(size).toHaveAttribute("aria-sort", "ascending");
  await expect(page.getByRole("columnheader", { name: "Type" }).getByRole("button")).toHaveCount(0);
  expect((await log(page)).length).toBe(1);
});

test("columns size with a drag, Escape puts them back, a double click fits", async ({ page }) => {
  await start(page);
  const grip = page.locator(".win2k-header-grip").first();
  const width = async () => (await page.getByRole("columnheader").first().boundingBox())?.width;
  const at = await grip.boundingBox();
  if (!at) throw new Error("no grip");
  const [x, y] = [at.x + at.width / 2, at.y + at.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 60, y, { steps: 3 });
  expect(await width()).toBe(260);
  await page.keyboard.press("Escape");
  expect(await width()).toBe(200);
  await page.mouse.up();
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(12, y, { steps: 3 });
  await page.mouse.up();
  expect(await width()).toBe(24);
  expect(await log(page)).toEqual([["resize", { id: "name", width: 24 }]]);
  const again = await grip.boundingBox();
  if (!again) throw new Error("no grip");
  await page.mouse.dblclick(again.x + 4, again.y + 8);
  const fitted = (await width()) ?? 0;
  expect(fitted).toBeGreaterThan(50);
  expect(fitted).toBeLessThan(120);
  await expect(page.getByRole("columnheader", { name: "Name" })).toHaveAttribute("aria-sort", "ascending");
});

test("a double click and Enter activate", async ({ page }) => {
  await start(page);
  await page.getByText("file0002").dblclick();
  await page.keyboard.press("Enter");
  const two = { name: "file0002", size: 14 };
  expect(await log(page)).toEqual([
    ["change", { items: [two] }],
    ["activate", { item: two }],
    ["activate", { item: two }],
  ]);
});

test("a narrow list has two lines per row", async ({ page }) => {
  await start(page, { width: 300 });
  await expect(page.locator(".win2k-header")).toBeHidden();
  const row = page.locator(".win2k-listview-row").nth(1);
  expect((await row.boundingBox())?.height).toBe(44);
  await expect(row).toHaveText("file0001File7 KB");
  const [name, second] = [
    await row.getByText("file0001").boundingBox(),
    await row.getByText("File", { exact: true }).boundingBox(),
  ];
  expect(name && second && second.y > name.y).toBe(true);
  await box(page).evaluate((el) => {
    el.style.width = "460px"; // the scroll bar does not count
  });
  await expect(page.locator(".win2k-header")).toBeVisible();
  expect((await row.boundingBox())?.height).toBe(17);
});

test("an empty list says so, and a new list drops the selection", async ({ page }) => {
  await start(page);
  await page.getByText("file0002").click();
  await page.evaluate(() => (window as unknown as { list: { setItems(items: Item[]): void } }).list.setItems([]));
  await expect(page.getByText("Nothing here.")).toBeVisible();
  await expect(box(page)).not.toHaveAttribute("aria-activedescendant");
  expect((await log(page)).at(-1)).toEqual(["change", { items: [] }]);
});

test("rows are as high as the target size", async ({ page }) => {
  await start(page, { touch: "36px" });
  const row = page.locator(".win2k-listview-row").nth(1);
  const [first, second] = [await row.boundingBox(), await page.locator(".win2k-listview-row").nth(2).boundingBox()];
  expect(first?.height).toBe(36);
  expect((second?.y ?? 0) - (first?.y ?? 0)).toBe(36);
});

test("the space after the last header is raised too", async ({ page }) => {
  await start(page);
  const at = await box(page).boundingBox();
  if (!at) throw new Error("no list");
  const map = await pixels(page, { x: at.x + 2 + 370, y: at.y + 2, width: 20, height: 17 });
  expect(map[0]).toBe("W".repeat(20));
  expect(map[16]).toBe("D".repeat(20));
  expect(map[8]?.slice(0, 2)).toBe("W.");
});

test("aborting the signal removes what the call added", async ({ page }) => {
  await start(page);
  await page.evaluate(() => (window as unknown as { stop: AbortController }).stop.abort());
  await expect(page.locator("#list > *")).toHaveCount(0);
});

test("typeahead evaluates and caches row labels lazily on a 10,000-row list", async ({ page }) => {
  await show(page, `<div class="win2k-listview" id="list" aria-label="Files"></div>`, { csp: strict });
  const initialCalls = await page.evaluate(async () => {
    const { listview } = await import(`${location.origin}/js/listview.js`);
    const el = document.querySelector("#list") as HTMLElement;
    Object.assign(el.style, { width: "500px", height: "200px" });
    let calls = 0;
    const list = listview(el, {
      columns: [
        {
          id: "name",
          label: "Name",
          width: 240,
          cell: (i: Item) => {
            calls++;
            const span = document.createElement("span");
            span.textContent = i.name;
            return span;
          },
        },
        { id: "size", label: "Size", width: 80, cell: (i: Item) => `${i.size} KB` },
      ],
    });
    const items = Array.from({ length: 10_000 }, (_, i) => ({
      name: `${String.fromCharCode(97 + (i % 26))}-file-${i}`,
      size: i,
    }));
    list.setItems(items);
    Object.assign(window, { getCalls: () => calls });
    return calls;
  });
  await box(page).focus();
  // 'b' matches row 1 lazily (<60 cells, not 10,000).
  await page.keyboard.press("b");
  const afterHit = await page.evaluate(() => (window as unknown as { getCalls(): number }).getCalls());
  expect(afterHit - initialCalls).toBeLessThan(60);

  // Subsequent misses reuse cached labels (<=1 eval/item across all 4 keys).
  for (const key of ["x", "y", "z", "q"]) await page.keyboard.press(key);
  const afterMisses = await page.evaluate(() => (window as unknown as { getCalls(): number }).getCalls());
  expect(afterMisses - afterHit).toBeLessThanOrEqual(10_050);
});
