/** Check boxes, renaming, toolbar overflow, windows in a window, and disk displays. */
import { expect, type Page, test } from "@playwright/test";
import { colors, example, pixels, show, strict } from "./page.ts";

const plain = (html: string) => html.replace(/ style="[^"]*"/g, "").replaceAll('"icons/', '"/icons/');
const log = (page: Page) => page.evaluate(() => (window as unknown as { log: string[] }).log);

test.describe("check boxes", () => {
  const states = (page: Page) =>
    page.locator("[aria-checked]").evaluateAll((all) => all.map((el) => el.getAttribute("aria-checked")).join(" "));
  const start = async (page: Page, cascade: boolean) => {
    await show(page, plain(example("checks")), { csp: strict });
    await page.evaluate(async (option) => {
      const { tree, listbox } = await import(`${location.origin}/js/index.js`);
      const log: string[] = [];
      tree(document.querySelector(".win2k-tree"), { cascade: option });
      listbox(document.querySelector(".win2k-listbox"));
      for (const name of ["check", "toggle", "change"]) {
        document.addEventListener(`win2k:${name}`, (event) => {
          const { target, detail } = event as CustomEvent;
          log.push(`${name} ${(target as Element).textContent?.trim().split("\n")[0]} ${detail.checked ?? ""}`.trim());
        });
      }
      Object.assign(window, { log });
    }, cascade);
  };
  /** The middle of the box, which is drawn left of the label. */
  const box = async (page: Page, text: string) => {
    const label = await page.locator(".win2k-tree-label, .win2k-listbox-item").getByText(text).boundingBox();
    if (!label) throw new Error(`no ${text}`);
    return [label.x - 7, label.y + label.height / 2] as const;
  };

  test("a click on the box and Space change it, without a selection", async ({ page }) => {
    await start(page, false);
    await page.mouse.click(...(await box(page, "Games")));
    expect(await log(page)).toEqual(["check Games true"]);
    expect(await states(page)).toBe("mixed true true true true false true");
    await page.locator('[role="treeitem"]').first().focus();
    await page.keyboard.press("Space");
    await page.mouse.click(...(await box(page, "NetBEUI")));
    await page.locator(".win2k-listbox").focus();
    await page.keyboard.press("Space");
    expect(await states(page)).toBe("true true true true false true true");
    await expect(page.locator('.win2k-tree [aria-selected="true"]')).toHaveText(/Accessories/);
  });

  test("a click left of the box still opens the branch", async ({ page }) => {
    await start(page, false);
    const [x, y] = await box(page, "Accessories");
    await page.mouse.click(x - 18, y);
    expect(await log(page)).toEqual(["toggle Accessories"]);
  });

  test("cascade changes what is below, and shows what differs above", async ({ page }) => {
    await start(page, true);
    await page.mouse.click(...(await box(page, "Accessories")));
    expect(await states(page)).toMatch(/^true true true true /);
    await page.mouse.click(...(await box(page, "Games")));
    expect(await states(page)).toMatch(/^mixed true false true /);
    await page.mouse.click(...(await box(page, "Calculator")));
    expect(await states(page)).toMatch(/^false false false true /);
  });

  test("are drawn like those of Windows 2000", async ({ page }) => {
    await start(page, false);
    const [x, y] = await box(page, "Fonts");
    const row = Math.round(y);
    const rows = await pixels(page, { x: Math.round(x) - 7, y: row - 6, width: 14, height: 13 });
    expect(rows.filter((line) => line.includes("sssssssssssss"))).toHaveLength(2);
    const flat = rows.join("");
    expect(flat.match(/K/g)).toHaveLength(21); // the 7x7 tick
  });

  test("Space on a row clicks its native check box", async ({ page }) => {
    await show(page, plain(example("checks-table")), { auto: true, csp: strict });
    const list = page.locator(".win2k-listview");
    await list.focus();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Space");
    await expect(page.getByLabel("Temporary files")).toBeChecked();
    await page.getByLabel("Recycle Bin").click();
    await expect(page.getByLabel("Recycle Bin")).not.toBeChecked();
    await expect(list).toBeFocused();
    await expect(page.locator('[aria-selected="true"]')).toHaveText(/Temporary files/);
  });
});

test.describe("renaming", () => {
  const field = (page: Page) => page.locator(".win2k-rename");
  const names = (page: Page) =>
    page.locator(".win2k-tree-label").evaluateAll((all) => all.map((el) => el.textContent?.trim()));
  test.beforeEach(async ({ page }) => {
    await show(page, plain(example("rename")), { auto: true, csp: strict });
    await page.evaluate(async () => {
      const { renamable } = await import(`${location.origin}/js/rename.js`);
      const log: string[] = [];
      const tree = document.querySelector(".win2k-tree") as HTMLElement;
      renamable(tree, { allow: (item: HTMLElement) => !item.dataset.fixed });
      tree.addEventListener("win2k:rename", (event) => {
        const { old, name } = (event as CustomEvent).detail;
        log.push(`${old} > ${name}`);
        if (name.includes("/")) event.preventDefault();
      });
      Object.assign(window, { log });
    });
  });

  test("F2 puts a field over the text, Enter keeps the name", async ({ page }) => {
    await page.locator(".win2k-tree-label").first().click();
    const text = await page
      .locator(".win2k-tree-label")
      .first()
      .evaluate((label) => {
        const range = document.createRange();
        range.selectNodeContents(label.lastChild as Node);
        return range.getBoundingClientRect().left;
      });
    await page.keyboard.press("F2");
    await expect(field(page)).toBeFocused();
    const box = await field(page).boundingBox();
    expect(Math.abs((box?.x ?? 0) + 3 - text)).toBeLessThan(1);
    expect(box?.height).toBe(17);
    expect(await field(page).evaluate((el: HTMLInputElement) => el.selectionEnd)).toBe("New Folder".length);
    await page.keyboard.type("<i>Letters</i>");
    await page.keyboard.press("Enter");
    expect(await names(page)).toEqual(["New Folder", "New Folder (2)"]); // refused for its slash
    await page.keyboard.press("F2");
    await page.keyboard.type("Letters");
    await page.keyboard.press("Enter");
    expect(await names(page)).toEqual(["Letters", "New Folder (2)"]);
    await expect(page.locator('[role="treeitem"]').first()).toBeFocused();
    expect(await log(page)).toEqual(["New Folder > <i>Letters</i>", "New Folder > Letters"]);
  });

  test("Escape keeps the old name, leaving the field the new one", async ({ page }) => {
    await page.locator(".win2k-tree-label").nth(1).click();
    await page.keyboard.press("F2");
    await page.keyboard.type("Lost");
    await page.keyboard.press("Escape");
    await expect(field(page)).toHaveCount(0);
    await page.keyboard.press("F2");
    await page.keyboard.type("Kept");
    await page.mouse.click(5, 300);
    await expect(field(page)).toHaveCount(0);
    expect(await names(page)).toEqual(["New Folder", "Kept"]);
  });

  test("a slow second click renames, a double click does not", async ({ page }) => {
    await page.clock.install();
    const label = page.locator(".win2k-tree-label").nth(1);
    await label.click({ position: { x: 40, y: 8 } });
    await page.clock.runFor(1000);
    await expect(field(page)).toHaveCount(0);
    await label.dblclick({ position: { x: 40, y: 8 } });
    await page.clock.runFor(1000);
    await expect(field(page)).toHaveCount(0);
    const box = (await label.boundingBox()) ?? { x: 0, y: 0 };
    await page.mouse.move(box.x + 40, box.y + 8);
    await page.mouse.down();
    await page.mouse.move(box.x + 60, box.y + 8);
    await page.mouse.up();
    await page.clock.runFor(1000);
    await expect(field(page)).toHaveCount(0);
    await label.click({ position: { x: 40, y: 8 } });
    await page.clock.runFor(1000);
    await expect(field(page)).toBeFocused();
  });

  test("allow leaves out items", async ({ page }) => {
    await page
      .locator('[role="treeitem"]')
      .first()
      .evaluate((item: HTMLElement) => {
        item.dataset.fixed = "true";
      });
    await page.locator('[role="treeitem"]').first().focus();
    await page.keyboard.press("F2");
    await expect(field(page)).toHaveCount(0);
  });
});

test("desktop icons are renamed around their middle", async ({ page }) => {
  await show(
    page,
    '<div class="win2k-desktop"><div class="win2k-icons"><button type="button" class="win2k-icon"><img src="/icons/file.svg" alt=""><span class="win2k-icon-label">Notes from the long meeting</span></button></div></div>',
    { csp: strict },
  );
  await page.evaluate(async () => {
    const { icons, renamable } = await import(`${location.origin}/js/index.js`);
    const root = document.querySelector(".win2k-icons") as HTMLElement;
    (root.parentElement as HTMLElement).style.height = "200px";
    (root.parentElement as HTMLElement).style.paddingLeft = "100px";
    root.style.left = "100px";
    icons(root);
    renamable(root);
  });
  await page.locator(".win2k-icon").focus();
  await page.keyboard.press("F2");
  const [icon, field] = [
    await page.locator(".win2k-icon").boundingBox(),
    await page.locator(".win2k-rename").boundingBox(),
  ];
  const middle = (box: typeof icon) => (box ? box.x + box.width / 2 : 0);
  expect(Math.abs(middle(icon) - middle(field))).toBeLessThan(2);
  await expect(page.locator(".win2k-icon-label")).toHaveCSS("visibility", "hidden");
  await page.keyboard.type("a b");
  await page.keyboard.press("Enter");
  await expect(page.locator(".win2k-icon-label")).toHaveText("a b");
  await expect(page.locator(".win2k-icon-label")).toHaveCSS("visibility", "visible");
});

test("a toolbar puts what does not fit into a menu", async ({ page }) => {
  await show(page, plain(example("overflow")), { auto: true, csp: strict });
  const bar = page.locator(".win2k-overflow");
  const shown = () =>
    bar.locator(":scope > .win2k-tool:visible").evaluateAll((all) => all.map((el) => el.textContent?.trim()));
  const resize = (width: number) =>
    bar.evaluate((el, px) => {
      (el as HTMLElement).style.width = `${px}px`;
    }, width);
  await expect(bar.locator(".win2k-chevron")).toBeHidden();
  await resize(210);
  await expect(bar.locator(".win2k-chevron")).toBeVisible();
  expect(await shown()).toEqual(["Cut", "Copy", "Paste", ""]);
  await expect(bar.locator(":scope > .win2k-separator")).toBeHidden();
  expect(await bar.evaluate((el) => el.scrollWidth <= el.clientWidth && el.clientHeight < 32)).toBe(true);

  await page.evaluate(() => {
    document.addEventListener("click", (event) => {
      const button = (event.target as Element).closest(".win2k-toolbar > .win2k-tool:not(.win2k-chevron)");
      if (button) document.title = button.textContent?.trim() ?? "";
    });
  });
  await bar.locator(".win2k-chevron").click();
  const items = bar.locator(".win2k-menu .win2k-menu-item");
  await expect(items).toHaveText(["Details", "Undo"]);
  await expect(items.first()).toHaveAttribute("aria-checked", "true");
  await expect(items.last()).toHaveAttribute("aria-disabled", "true");
  const menu = await bar.locator(".win2k-menu").boundingBox();
  const box = await bar.boundingBox();
  expect(Math.round((menu?.x ?? 0) + (menu?.width ?? 0))).toBe(Math.round((box?.x ?? 0) + (box?.width ?? 0)));
  await items.first().click();
  expect(await page.title()).toBe("Details");
  await expect(bar.locator(".win2k-menu")).toBeHidden();

  await resize(600);
  await expect(bar.locator(".win2k-chevron")).toBeHidden();
  expect(await shown()).toEqual(["Cut", "Copy", "Paste", "Details", "Undo"]);
});

test("overflow hides emptied groups and honors toolbar gap", async ({ page }) => {
  const html = `<div class="win2k-toolbar win2k-overflow">
    <div role="group"><button class="win2k-tool">Alpha</button><button class="win2k-tool">Bravo</button></div>
    <span class="win2k-separator"></span>
    <div role="group" id="g2"><button class="win2k-tool">Charlie</button></div>
    <span class="win2k-separator"></span>
    <div role="group" id="g3"><button class="win2k-tool">Delta</button></div>
  </div>`;
  await show(page, html, { auto: true, csp: strict });
  const bar = page.locator(".win2k-overflow");
  await bar.evaluate((el) => {
    Object.assign((el as HTMLElement).style, { width: "160px", gap: "0 6px" });
  });
  await expect(bar.locator(".win2k-chevron")).toBeVisible();
  expect(await bar.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await expect(page.locator("#g3")).toBeHidden();
});

test.describe("windows in a window", () => {
  test.beforeEach(async ({ page }) => {
    await show(page, plain(example("mdi")), { csp: strict });
    await page.evaluate(async () => {
      const { desktop, cascade, tile } = await import(`${location.origin}/js/index.js`);
      const root = document.querySelector(".win2k-mdi") as HTMLElement;
      document.documentElement.style.setProperty("--win2k-zoom", "0s");
      Object.assign(root.style, { width: "404px", height: "304px" });
      root.querySelectorAll<HTMLElement>(".win2k-window").forEach((win, i) => {
        Object.assign(win.style, { left: `${i * 22}px`, top: `${i * 22}px`, width: "230px", height: "120px" });
      });
      const inner = desktop(root);
      Object.assign(window, { inner, cascade, tile });
    });
  });
  /** Left, top, width and height in the client area. */
  const rects = (page: Page) =>
    page.locator(".win2k-mdi > .win2k-window").evaluateAll((all) =>
      all.map((win) => {
        const [a, b] = [win.getBoundingClientRect(), (win.parentElement as Element).getBoundingClientRect()];
        return [a.left - b.left - 2, a.top - b.top - 2, a.width, a.height].map(Math.round).join(" ");
      }),
    );
  const report = (page: Page) => page.locator('[aria-label="Report"]');

  test("minimized ones are title bars at the bottom", async ({ page }) => {
    const before = await rects(page);
    await report(page).getByLabel("Minimize").click();
    await page.locator('[aria-label="Letter"]').getByLabel("Minimize").click();
    expect(await rects(page)).toEqual(["0 276 160 24", "160 276 160 24"]);
    await expect(report(page).locator("textarea")).toBeHidden();
    await report(page).getByLabel("Restore").click();
    await expect(report(page).locator(":focus")).toHaveCount(1);
    await expect(report(page)).not.toHaveClass(/inactive/);
    await page.locator('[aria-label="Letter"] .win2k-titlebar-text').dblclick();
    expect(await rects(page)).toEqual(before);
    await expect(report(page).locator(".win2k-titlebar-btn")).toHaveCount(3);
    await expect(report(page).getByLabel("Minimize")).toHaveClass(/win2k-minimize/);
  });

  test("a minimized window can go straight to its largest size", async ({ page }) => {
    await report(page).getByLabel("Minimize").click();
    await report(page).getByLabel("Maximize").click();
    expect((await rects(page))[0]).toBe("-4 -4 408 308");
    await report(page).getByLabel("Minimize").click();
    expect((await rects(page))[0]).toBe("0 276 160 24");
    await report(page).locator(".win2k-restore").first().click();
    expect((await rects(page))[0]).toBe("-4 -4 408 308");
  });

  test("cascade and tile", async ({ page }) => {
    const arrange = (call: string) =>
      page.evaluate((name) => {
        const { inner, cascade, tile } = window as unknown as {
          inner: { windows: () => HTMLElement[] };
          cascade: (all: HTMLElement[]) => void;
          tile: (all: HTMLElement[], direction?: string) => void;
        };
        if (name === "cascade") cascade(inner.windows());
        else tile(inner.windows(), name);
      }, call);
    await arrange("cascade");
    expect(await rects(page)).toEqual(["0 0 280 210", "22 22 280 210"]);
    await arrange("horizontal");
    expect(await rects(page)).toEqual(["0 0 400 150", "0 150 400 150"]);
    await arrange("vertical");
    expect(await rects(page)).toEqual(["0 0 200 300", "200 0 200 300"]);
    // Without Maximize a window has one size.
    await report(page)
      .getByLabel("Maximize")
      .evaluate((button) => button.remove());
    await arrange("cascade");
    expect((await rects(page)).map((rect) => rect.split(" ").slice(2).join(" ")).sort()).toEqual([
      "200 300",
      "280 210",
    ]);
  });
});

test("tiles have room for a title on a phone", async ({ page }) => {
  await show(page, '<div class="win2k-desktop"></div>', { csp: strict });
  const tiles = (count: number, direction: string) =>
    page.evaluate(
      async ([n, way]) => {
        const { tile } = await import(`${location.origin}/js/tile.js`);
        const root = document.querySelector(".win2k-desktop") as HTMLElement;
        Object.assign(root.style, { width: "390px", height: "600px" });
        root.innerHTML =
          `<div class="win2k-window"><div class="win2k-titlebar"><button class="win2k-maximize"></button></div></div>`.repeat(
            Number(n),
          );
        const windows = [...root.children] as HTMLElement[];
        tile(windows, way);
        return windows.map((win) => [win.offsetLeft, win.offsetTop, win.offsetWidth, win.offsetHeight].join(" "));
      },
      [count, direction] as const,
    );
  expect(await tiles(3, "vertical")).toEqual(["0 0 390 300", "0 300 195 300", "195 300 195 300"]);
  expect(await tiles(2, "vertical")).toEqual(["0 0 195 600", "195 0 195 600"]);
  expect((await tiles(9, "horizontal")).every((rect) => rect.split(" ")[2] === "195")).toBe(true);
});

test("tiles more than three windows in a grid without gaps", async ({ page }) => {
  await show(page, '<div class="win2k-desktop"></div>', { csp: strict });
  const area = await page.evaluate(async () => {
    const { tile } = await import(`${location.origin}/js/tile.js`);
    const root = document.querySelector(".win2k-desktop") as HTMLElement;
    Object.assign(root.style, { width: "501px", height: "300px" });
    const windows = Array.from({ length: 5 }, () => {
      const win = document.createElement("div");
      win.className = "win2k-window";
      const [bar, maximize] = [document.createElement("div"), document.createElement("button")];
      bar.className = "win2k-titlebar";
      maximize.className = "win2k-titlebar-btn win2k-maximize";
      bar.append(maximize);
      win.append(bar);
      root.append(win);
      return win;
    });
    tile(windows);
    return windows.map((win) => win.offsetWidth * win.offsetHeight).reduce((a, b) => a + b);
  });
  expect(area).toBe(501 * 300);
});

test("a palette has the title bar and close button of a tool window", async ({ page }) => {
  await show(page, plain(example("palette")));
  const box = async (selector: string) =>
    (await page.locator(selector).boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 };
  const [title, close] = [await box(".win2k-titlebar"), await box(".win2k-close")];
  expect(title.height).toBe(15);
  expect([close.width, close.height, close.y - title.y, title.x + title.width - close.x - close.width]).toEqual([
    11, 11, 2, 3,
  ]);
});

test("a palette as narrow as its content keeps its title with 24px targets", async ({ page }) => {
  await show(page, `<div class="win2k win2k-accessible">${example("palette")}</div>`);
  const cut = await page.locator(".win2k-titlebar-text").evaluate((title) => title.scrollWidth - title.clientWidth);
  expect(cut).toBe(0);
});

test("a pie shows the used part", async ({ page }) => {
  await show(page, '<div class="win2k-pie"></div>', { csp: strict, head: "" });
  const at = async (used: number, x: number, y: number) => {
    await page.locator(".win2k-pie").evaluate((pie, value) => {
      (pie as HTMLElement).style.setProperty("--win2k-used", String(value));
    }, used);
    const box = await page.locator(".win2k-pie").boundingBox();
    const [row = []] = await colors(page, { x: (box?.x ?? 0) + x, y: (box?.y ?? 0) + y, width: 1, height: 1 });
    return row[0];
  };
  const [blue, magenta, navy, purple] = ["0,0,255", "255,0,255", "0,0,128", "128,0,128"];
  expect(await at(0, 100, 40)).toBe(magenta);
  expect(await at(0.25, 100, 40)).toBe(blue);
  expect(await at(0.25, 40, 40)).toBe(magenta);
  expect(await at(0.25, 90, 60)).toBe(navy);
  expect(await at(0.25, 50, 60)).toBe(purple);
  expect(await at(0.75, 40, 20)).toBe(blue);
  expect(await at(0.75, 100, 20)).toBe(magenta);
  expect(await at(1, 100, 20)).toBe(blue);
});

test("the outline of a pie takes the frame color of the scheme", async ({ page }) => {
  await show(page, '<div class="win2k-pie" style="--sys-frame: #fff"></div>');
  const box = await page.locator(".win2k-pie").boundingBox();
  const [x, y] = [(box?.x ?? 0) + 70, box?.y ?? 0];
  for (const line of [0, 55, 65]) {
    const [row = []] = await colors(page, { x, y: y + line, width: 1, height: 1 });
    expect(row[0], `line ${line}`).toBe("255,255,255");
  }
});

test("a disk map draws one path per kind", async ({ page }) => {
  await show(page, '<svg class="win2k-diskmap" role="img" aria-label="Disk"></svg>', { csp: strict });
  await page.evaluate(async () => {
    const { diskMap } = await import(`${location.origin}/js/diskmap.js`);
    const svg = document.querySelector("svg") as SVGSVGElement;
    svg.style.width = "104px";
    const runs = [
      ["contiguous", 30],
      ["fragmented", 20],
      ["contiguous", 10],
      ["free", 40],
    ];
    diskMap(svg, runs);
    diskMap(svg, runs);
  });
  await expect(page.locator("path")).toHaveCount(3);
  const box = await page.locator("svg").boundingBox();
  const [row = []] = await colors(page, { x: (box?.x ?? 0) + 2, y: (box?.y ?? 0) + 20, width: 100, height: 1 });
  expect([row[10], row[40], row[55], row[80]]).toEqual(["0,0,220", "224,0,0", "0,0,220", "255,255,255"]);
});

test("nothing moves with prefers-reduced-motion", async ({ page }) => {
  const names = () =>
    page.evaluate(() =>
      document
        .getAnimations()
        .map((animation) => (animation as CSSAnimation).animationName)
        .sort(),
    );
  const body = ["copying", "logon", "startup"].map((name) => plain(example(name))).join("");
  await show(page, body.replace('class="win2k-banner"', 'class="win2k-banner" aria-busy="true"'));
  expect(await names()).toEqual(["win2k-fly", "win2k-glide", "win2k-glide", "win2k-rise"]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await names()).toEqual([]);
});

test("a startup screen scales its picture and name, and keeps its colors in every scheme", async ({ page }) => {
  await show(page, plain(example("startup")));
  const screen = page.locator(".win2k-startup");
  const look = (width: number) =>
    screen.evaluate((el, w) => {
      el.style.maxWidth = `${w}px`;
      const picture = el.querySelector("img")?.getBoundingClientRect();
      const name = el.querySelector("span");
      const foot = el.querySelector(".win2k-startup-foot")?.getBoundingClientRect();
      const top = el.getBoundingClientRect().top;
      return {
        picture: [picture?.width, picture?.height],
        name: Number.parseFloat(name ? getComputedStyle(name).fontSize : ""),
        foot: (foot?.top ?? 0.5) - top,
      };
    }, width);
  const large = await look(640);
  expect(large).toEqual({ picture: [128, 128], name: 36, foot: 374 });
  const small = await look(320);
  expect(small.picture).toEqual([64, 64]);
  expect(small.name).toBeCloseTo(19.2);
  expect((await look(180)).picture).toEqual([0, 0]);

  const paint = () => page.locator(".win2k-progress").evaluate((el) => getComputedStyle(el).backgroundImage);
  const fill = () =>
    page.locator(".win2k-progress").evaluate((el) => getComputedStyle(el).getPropertyValue("--win2k-progress"));
  const light = [await paint(), await fill()];
  await show(page, plain(example("startup")), { css: ["win2k", "dark"], mode: "win2k win2k-dark" });
  expect([await paint(), await fill()]).toEqual(light);
});

for (const [mode, gap] of [
  ["win2k", -1],
  ["win2k win2k-accessible", 0],
] as const) {
  test(`buttons stand level with the fields beside them: ${mode}`, async ({ page }) => {
    await show(page, plain(example("filedlg")), { mode, csp: strict });
    const gaps = await page.locator(".win2k-fields > .win2k-button").evaluateAll((buttons) =>
      buttons.map((button) => {
        const before = button.previousElementSibling;
        const field = before?.matches("datalist") ? before.previousElementSibling : before;
        return button.getBoundingClientRect().top - (field?.getBoundingClientRect().top ?? 0);
      }),
    );
    expect(gaps).toEqual([gap, 0]);
  });
}

test("a long name on a startup screen has centered lines", async ({ page }) => {
  await show(
    page,
    `<div class="win2k-startup" style="width:400px"><span>A name of a program that takes two lines</span>
<div class="win2k-startup-foot">Starting up...</div></div>`,
  );
  const [box, ...lines] = await page.locator(".win2k-startup").evaluate((el) => {
    const range = document.createRange();
    range.selectNodeContents(el.querySelector("span") as Element);
    return [el.getBoundingClientRect(), ...range.getClientRects()].map((r) => [r.left, r.right]);
  });
  expect(lines).toHaveLength(2);
  for (const [left = 0, right = 0] of lines) {
    expect(left - (box?.[0] ?? 0)).toBeGreaterThanOrEqual(10);
    expect(Math.abs(left + right - (box?.[0] ?? 0) - (box?.[1] ?? 0))).toBeLessThan(12);
  }
});

test("long and missing texts leave a component its shape", async ({ page }) => {
  const long = "A label with more words than there is room for";
  const size = (selector: string) =>
    page
      .locator(selector)
      .evaluateAll((all) => all.map((el) => el.getBoundingClientRect()).map((r) => [r.width, r.height]));
  await show(
    page,
    `<div class="win2k-fields" style="width:200px"><label>${long}</label><input class="win2k-edit"></div>
<div class="win2k-fields" style="width:200px"><label>${"x".repeat(60)}</label><input class="win2k-edit"></div>
<div class="win2k-fields" style="width:max-content"><label>${long}</label><input class="win2k-edit" style="width:60px"></div>
<div style="width:200px"><div class="win2k-segmented">${`<button class="win2k-segment">Some words</button>`.repeat(4)}</div></div>
<pre class="win2k-console" style="width:200px"></pre>
<pre class="win2k-console" style="width:200px">C:\\&gt;</pre>
<div class="win2k-calendar" style="width:190px"><button class="win2k-calendar-today">${long}</button></div>`,
  );
  expect((await size(".win2k-edit")).map(([width]) => width)).toEqual([60, 60, 60]);
  const [first, second, third] = await size("label");
  expect(first?.[1]).toBeGreaterThan(20);
  expect(second?.[1]).toBeGreaterThan(20);
  expect(third?.[1]).toBeLessThan(20);
  const [strip] = await size(".win2k-segmented");
  expect(strip?.[0]).toBeLessThanOrEqual(200);
  expect(
    await page.locator(".win2k-segment").evaluateAll((all) => all.every((el) => el.scrollWidth <= el.clientWidth)),
  ).toBe(true);
  const [empty, line] = await size(".win2k-console");
  expect(empty).toEqual(line);
  expect(await page.locator(".win2k-calendar-today").evaluate((el) => getComputedStyle(el, "::before").width)).toBe(
    "26px",
  );
});

test("a blue screen in the page has the same space above and below its text", async ({ page }) => {
  await show(page, plain(example("stop")), { csp: strict });
  const [above, below] = await page.locator(".win2k-stop").evaluate((el) => {
    const box = el.getBoundingClientRect();
    const [first, last] = [el.firstElementChild, el.lastElementChild].map((child) => child?.getBoundingClientRect());
    return [(first?.top ?? 0) - box.top, box.bottom - (last?.bottom ?? 0)];
  });
  expect(below).toBe(above);
});

test("a blue screen covers the page as a popover", async ({ page }) => {
  await show(page, plain(example("stop")).replace("<section", '<section popover="manual"'), { csp: strict });
  const screen = page.locator(".win2k-stop");
  await expect(screen).toBeHidden();
  await screen.evaluate((el: HTMLElement) => el.showPopover());
  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };
  expect(await screen.boundingBox()).toEqual({ x: 0, y: 0, width, height });
});
