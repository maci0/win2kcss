/** The modules, driven the way a person would, on the documented examples. */
import { expect, type Locator, test } from "@playwright/test";
import { assume, colors, example, examples, show, strict, visit } from "./page.ts";

const auto = { auto: true, csp: strict };

/** Examples carry style attributes for their size; the strict policy refuses them. */
const bare = (name: string) =>
  example(name)
    .replace(/ style="[^"]*"/g, "")
    .replaceAll('"icons/', '"/icons/');

const focused = (locator: Locator) => expect(locator).toBeFocused();

test.describe("menu bar", () => {
  test("opens, walks and closes with the keyboard", async ({ page }) => {
    await show(page, `<button id="before">Before</button>${bare("menubar")}`, auto);
    await page.locator("#before").focus();
    const item = (name: string) => page.getByRole("menuitem", { name });
    await item("File").focus();
    await page.keyboard.press("ArrowDown");
    await focused(item("New"));
    await page.keyboard.press("End");
    await focused(item("Exit"));
    await page.keyboard.press("ArrowUp");
    await focused(item("Send To"));
    await page.keyboard.press("ArrowRight");
    await focused(item("Desktop"));
    await page.keyboard.press("ArrowLeft");
    await focused(item("Send To"));
    await page.keyboard.press("ArrowLeft");
    await focused(
      page
        .getByRole("menuitemradio", { name: "Small" })
        .or(page.getByRole("menuitemcheckbox", { name: "Word Wrap" }))
        .first(),
    );
    await page.keyboard.press("Escape");
    await focused(item("Format"));
    await expect(page.getByRole("menu")).toHaveCount(0);
    await page.keyboard.press("Escape");
    await focused(page.locator("#before"));
  });

  test("access keys choose an item, which clicks it and changes its check mark", async ({ page }) => {
    await show(page, `<button id="before">Before</button>${bare("menubar")}`, auto);
    await page.evaluate(() => {
      const log: string[] = [];
      Object.assign(window, { log });
      const wrap = document.querySelector('[role="menuitemcheckbox"]');
      wrap?.addEventListener("click", () =>
        log.push(`click ${wrap.getAttribute("aria-checked")} ${document.activeElement?.id}`),
      );
      document.addEventListener("win2k:select", (e) => log.push(`select ${(e.target as Element).textContent}`));
    });
    await page.locator("#before").focus();
    await page.getByRole("menuitem", { name: "Format" }).click();
    await page.keyboard.press("o"); // Alone in the bar with this letter, but a menu is open.
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("w");
    expect(await page.evaluate(() => (window as unknown as { log: string[] }).log)).toEqual([
      "click false before",
      "select Word Wrap",
    ]);
    await focused(page.locator("#before"));
  });

  test("arrow keys close the submenu a resting pointer opened, and it stays closed", async ({ page }) => {
    await page.clock.install();
    await show(page, bare("menubar"), auto);
    const item = (name: string) => page.getByRole("menuitem", { name });
    await item("File").click();
    await item("Send To").click();
    await expect(item("Send To")).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("ArrowDown");
    await focused(item("Exit"));
    await page.clock.runFor(1000);
    await expect(item("Send To")).toHaveAttribute("aria-expanded", "false");
  });

  test("a disabled item under a resting pointer stays gray", async ({ page }) => {
    await show(page, bare("menubar"), auto);
    const item = (name: string) => page.getByRole("menuitem", { name });
    const color = () => item("Save").evaluate((element) => getComputedStyle(element).color);
    await item("File").click();
    const gray = await color();
    await item("Save").hover({ force: true });
    await page.keyboard.press("End");
    await focused(item("Exit"));
    expect(await color()).toBe(gray);
  });

  test("pointer: opens on press, follows to the next title, skips disabled items, closes outside", async ({ page }) => {
    await show(page, `${bare("menubar")}<p id="outside">Outside</p>`, auto);
    const title = (name: string) => page.locator(".win2k-menubar-item", { hasText: name });
    await title("File").click();
    await expect(page.getByRole("menu", { name: "File" })).toBeVisible();
    await page.locator(".win2k-menu-item", { hasText: "Save" }).click({ force: true });
    await expect(page.getByRole("menu", { name: "File" })).toBeVisible();
    await title("Format").hover();
    await expect(page.getByRole("menu", { name: "Format" })).toBeVisible();
    await expect(page.getByRole("menu", { name: "File" })).toBeHidden();
    await page.mouse.click(600, 500);
    await expect(page.getByRole("menu")).toHaveCount(0);
  });

  for (const [head, delay] of [
    ["", 400],
    ["<style>:root { --win2k-menu-delay: 100ms }</style>", 100],
  ] as const) {
    test(`a submenu opens once the pointer has rested for ${delay}ms`, async ({ page }) => {
      await page.clock.install();
      await show(page, bare("menubar"), { auto: true, head });
      const item = (name: string) => page.getByRole("menuitem", { name });
      await item("File").click();
      await page.clock.pauseAt(new Date(Date.now() + 60_000));
      await item("Send To").hover();
      await page.clock.runFor(delay - 1);
      await expect(item("Send To")).toHaveAttribute("aria-expanded", "false");
      await page.clock.runFor(1);
      await expect(item("Send To")).toHaveAttribute("aria-expanded", "true");
    });
  }

  for (const [side, left] of [
    ["right", 0],
    ["left", 600],
  ] as const) {
    test(`a submenu on the ${side} stays open while the pointer heads for it across other items`, async ({ page }) => {
      await page.setViewportSize({ width: 800, height: 400 });
      await page.clock.install();
      await show(page, bare("menubar"), {
        auto: true,
        head: `<style>:root { --win2k-menu-delay: 100ms } .win2k-menubar { margin-left: ${left}px }</style>`,
      });
      const item = (name: string) => page.getByRole("menuitem", { name });
      await item("File").click();
      await item("Send To").click();
      await page.clock.pauseAt(new Date(Date.now() + 60_000));
      const box = await item("Exit").boundingBox();
      if (!box) throw new Error("no Exit");
      const step = side === "right" ? 10 : -10;
      const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
      for (let i = 0; i < 4; i++) {
        await page.mouse.move(x + i * step, y);
        await page.clock.runFor(90);
      }
      await expect(item("Send To")).toHaveAttribute("aria-expanded", "true");
      await page.clock.runFor(200);
      await expect(item("Send To")).toHaveAttribute("aria-expanded", "false");
    });
  }

  test("a submenu slides out from its parent for --win2k-menu-slide, and only then", async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 400 });
    /** Opens File, then Send To, and returns where the submenu starts, is halfway and ends, from its parent. */
    const slide = (style: string, left = 0) =>
      test.step(`${style} ${left}`, async () => {
        const head = `<style>:root { ${style} } .win2k-menubar { margin-left: ${left}px }</style>`;
        await show(page, bare("menubar"), { auto: true, head });
        await page.locator(".win2k-menubar-item").first().click();
        return page.evaluate(() => {
          const trigger = document.querySelector<HTMLElement>(".win2k-menu [aria-haspopup]");
          const menu = trigger?.nextElementSibling;
          if (!trigger || !(menu instanceof HTMLElement)) throw new Error("no submenu");
          trigger.click();
          const parent = trigger.closest(".win2k-menu")?.getAnimations().length;
          const [animation] = menu.getAnimations();
          if (!animation) return { parent };
          animation.pause();
          const at = [0, 0.5, 1].map((part) => {
            animation.currentTime = part * 149.99;
            return Math.round(menu.getBoundingClientRect().x);
          });
          animation.finish();
          const { x, width } = menu.getBoundingClientRect();
          return { parent, moved: at.map((left) => Math.round(((left - x) / width) * 100) / 100 + 0) };
        });
      });
    expect(await slide("")).toEqual({ parent: 0 });
    expect(await slide("--win2k-menu-slide: 150ms")).toEqual({ parent: 0, moved: [-1, -0.5, 0] });
    expect(await slide("--win2k-menu-slide: 150ms", 600)).toEqual({ parent: 0, moved: [1, 0.5, 0] });
    await page.emulateMedia({ reducedMotion: "reduce" });
    expect(await slide("--win2k-menu-slide: 150ms")).toEqual({ parent: 0 });
  });

  test("a menu opened while its parent still slides stays inside the window", async ({ page }) => {
    await page.setViewportSize({ width: 330, height: 300 });
    const level = (depth: number): string =>
      `<ul class="win2k-menu" role="menu"><li role="none"><button class="win2k-menu-item" role="menuitem"${
        depth ? ` aria-haspopup="menu">Level ${depth}</button>${level(depth - 1)}` : ">The end of it</button>"
      }</li></ul>`;
    const bar = `<div class="win2k-menubar" role="menubar"><div><button class="win2k-menubar-item" role="menuitem" aria-haspopup="menu">Open</button>${level(3)}</div></div>`;
    await show(page, bar, { auto: true, head: "<style>:root { --win2k-menu-slide: 10s }</style>" });
    const right = await page.evaluate(() => {
      const triggers = [...document.querySelectorAll<HTMLElement>("[aria-haspopup]")];
      for (const trigger of triggers) trigger.click();
      const last = [...document.querySelectorAll(".win2k-menu")].at(-1);
      for (const animation of last?.getAnimations() ?? []) animation.finish();
      return last?.getBoundingClientRect().right;
    });
    expect(right).toBeGreaterThan(0);
    expect(right).toBeLessThanOrEqual(330);
  });

  test("a menu near the right edge flips its submenu", async ({ page }) => {
    await page.setViewportSize({ width: 220, height: 400 });
    await show(page, bare("menubar"), auto);
    await page.locator(".win2k-menubar-item").first().click();
    await page.locator(".win2k-menu-item", { hasText: "Send To" }).click();
    const box = await page.getByRole("menu", { name: "Send To" }).boundingBox();
    expect(box && box.x >= 0 && box.x + box.width <= 220).toBe(true);
  });
});

test("a menu without scripts opens on hover and focus", async ({ page }) => {
  await show(page, bare("menu-css"));
  const link = page.getByRole("link", { name: "Source code" });
  await expect(link).toBeHidden();
  await page.getByRole("button", { name: "Go to" }).focus();
  await expect(link).toBeVisible();
});

test("context menu opens at the pointer and at the focused element", async ({ page }) => {
  await show(page, '<button id="target">Target</button>', { csp: strict });
  await page.evaluate(async () => {
    const { contextMenu, createMenu } = await import(`${location.origin}/js/menu.js`);
    const target = document.querySelector("#target");
    contextMenu(
      target,
      createMenu([
        { label: "&Open\tEnter", action: () => target?.append(" opened") },
        "-",
        { label: "R&&D", disabled: true },
        { label: "&View", items: [{ label: "&Icons", checked: true }] },
        { label: "&Home page", href: "#home", icon: "/icons/home.svg", default: true },
      ]),
    );
  });
  await page.locator("#target").click({ button: "right", position: { x: 5, y: 5 } });
  const open = page.getByRole("menuitem", { name: "Open" });
  await focused(open);
  await expect(page.getByRole("menuitem", { name: "R&D" })).toHaveAttribute("aria-disabled", "true");
  await page.keyboard.press("v");
  await focused(page.getByRole("menuitemcheckbox", { name: "Icons" }));
  await page.keyboard.press("Escape");
  await page.keyboard.press("o");
  await expect(page.locator("#target")).toHaveText("Target opened");
  await expect(open).toBeHidden();
  await page.locator("#target").click({ button: "right" });
  await page.getByRole("menuitem", { name: "Home page" }).click();
  await expect(page).toHaveURL(/#home$/);
  // Near the bottom edge the menu opens upward from the pointer.
  await page.evaluate(() => {
    (document.querySelector("#target") as HTMLElement).style.cssText = "position: fixed; bottom: 0";
  });
  const target = await page.locator("#target").boundingBox();
  const y = (target?.y ?? 0) + 5;
  await page.mouse.click((target?.x ?? 0) + 5, y, { button: "right" });
  const menu = await page.getByRole("menu").first().boundingBox();
  expect((menu?.y ?? 0) + (menu?.height ?? 0)).toBeCloseTo(y, 0);
});

test("list box: keys, typing, selection and activation", async ({ page }) => {
  await show(page, bare("listbox"), auto);
  await page.evaluate(() => {
    document.addEventListener("win2k:activate", (e) => {
      document.title = (e.target as Element).textContent ?? "";
    });
  });
  const box = page.getByRole("listbox");
  const selected = page.locator('[aria-selected="true"]');
  await box.focus();
  await page.keyboard.press("ArrowDown");
  await expect(selected).toHaveText("(GMT+01:00) Berlin, Rome");
  await page.keyboard.press("End");
  await expect(selected).toHaveText("(GMT+12:00) Auckland");
  await page.keyboard.type("(gmt-05");
  await expect(selected).toHaveText("(GMT-05:00) Eastern Time");
  await page.keyboard.press("Enter");
  await expect(page).toHaveTitle("(GMT-05:00) Eastern Time");
  expect(await box.getAttribute("aria-activedescendant")).toBe(await selected.getAttribute("id"));
});

test("list box with multiple selection", async ({ page }) => {
  await show(page, bare("listbox").replace('role="listbox"', 'role="listbox" aria-multiselectable="true"'), auto);
  const options = page.getByRole("option");
  const selected = page.locator('[aria-selected="true"]');
  await options.nth(1).click();
  await options.nth(3).click({ modifiers: ["Shift"] });
  await expect(selected).toHaveCount(3);
  await options.nth(2).click({ modifiers: ["Control"] });
  await expect(selected).toHaveCount(2);
  await page.keyboard.press("Control+a");
  await expect(selected).toHaveCount(7);
});

test("tabs switch pages with the arrow keys", async ({ page }) => {
  await show(page, bare("tabs"), auto);
  await page.getByRole("tab", { name: "Background" }).click();
  await page.keyboard.press("ArrowRight");
  await focused(page.getByRole("tab", { name: "Appearance" }));
  await expect(page.getByRole("tabpanel")).toHaveText("Select a scheme.");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByRole("tabpanel")).toHaveText("Select a screen area.");
});

test("wrapped tabs keep the selected row beside the page and unwrap when widened", async ({ page }) => {
  const html = `<div id="wrap" style="width:180px">
    <div class="win2k-tabs" role="tablist">
      <button type="button" class="win2k-tab" role="tab" aria-selected="true" aria-controls="tp-1">Overview</button>
      <button type="button" class="win2k-tab" role="tab" aria-selected="false" aria-controls="tp-2">Diagrams</button>
      <button type="button" class="win2k-tab" role="tab" aria-selected="false" aria-controls="tp-3">Modules</button>
      <button type="button" class="win2k-tab" role="tab" aria-selected="false" aria-controls="tp-4">Config</button>
    </div>
    <div class="win2k-tab-page" id="tp-1">One</div>
    <div class="win2k-tab-page" id="tp-2" hidden>Two</div>
    <div class="win2k-tab-page" id="tp-3" hidden>Three</div>
    <div class="win2k-tab-page" id="tp-4" hidden>Four</div>
  </div>`;
  await show(page, html, { auto: true });
  const list = page.locator(".win2k-tabs");
  const overview = page.getByRole("tab", { name: "Overview" });
  const config = page.getByRole("tab", { name: "Config" });
  const boxes = async () => ({
    list: await list.boundingBox(),
    overview: await overview.boundingBox(),
    config: await config.boundingBox(),
    page: await page.locator(".win2k-tab-page:visible").boundingBox(),
  });
  let rect = await boxes();
  expect((rect.config?.x ?? 0) + (rect.config?.width ?? 0)).toBeLessThanOrEqual(
    (rect.list?.x ?? 0) + (rect.list?.width ?? 0) + 1,
  );
  expect(rect.overview?.y ?? 0).toBeGreaterThan(rect.config?.y ?? 0);
  expect((rect.overview?.y ?? 0) + (rect.overview?.height ?? 0)).toBeGreaterThanOrEqual((rect.page?.y ?? 0) - 1);

  await config.click();
  rect = await boxes();
  expect(rect.config?.y ?? 0).toBeGreaterThan(rect.overview?.y ?? 0);
  expect(rect.config?.height ?? 0).toBeGreaterThanOrEqual(21);
  expect((rect.config?.y ?? 0) + (rect.config?.height ?? 0)).toBeGreaterThanOrEqual((rect.page?.y ?? 0) - 1);

  await page.locator("#wrap").evaluate((el) => {
    el.style.width = "400px";
  });
  await expect
    .poll(async () => {
      const r = await boxes();
      return Math.abs((r.config?.y ?? 0) - (r.overview?.y ?? 0));
    })
    .toBeLessThanOrEqual(3);
  expect(await config.evaluate((el) => el.style.order)).toBe("");
});

test("tree: opens and closes branches and moves like Explorer", async ({ page }) => {
  await show(page, bare("tree"), auto);
  const selected = page.locator('[aria-selected="true"] > .win2k-tree-label');
  await page.getByText("Local Disk (C:)").click();
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByText("Program Files")).toBeHidden();
  await page.keyboard.press("ArrowLeft");
  await expect(selected).toHaveText(/My Computer/);
  await page.keyboard.press("c");
  await expect(selected).toHaveText(/Control Panel/);
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(selected).toHaveText("Display");
  const label = page.getByText("My Computer");
  await label.click({ position: { x: -10, y: 12 }, force: true });
  await expect(page.getByText("Control Panel")).toBeHidden();
  await expect(selected).toHaveText(/My Computer/);
});

test("spinner buttons step, repeat and stop at the limit", async ({ page }) => {
  await show(page, bare("spinner").replace('max="99"', 'max="5"'), auto);
  const field = page.getByRole("spinbutton");
  await page.getByRole("button", { name: "More" }).click();
  await expect(field).toHaveValue("2");
  await page.getByRole("button", { name: "More" }).hover();
  await page.mouse.down();
  await expect(field).toHaveValue("5");
  await page.mouse.up();
  await page.keyboard.press("ArrowDown");
  await expect(field).toHaveValue("4");
});

test.describe("dialogs", () => {
  test("a dialog opens centered, moves, and returns the pressed button", async ({ page }) => {
    await show(page, bare("dialog"), { csp: strict });
    await page.evaluate(async () => {
      const { openDialog } = await import(`${location.origin}/js/dialog.js`);
      const dialog = document.querySelector("dialog");
      document.querySelector("#ex-open")?.addEventListener("click", async () => {
        document.title = `closed: ${await openDialog(dialog)}`;
      });
    });
    const opener = page.getByRole("button", { name: "Run..." });
    await opener.click();
    const dialog = page.getByRole("dialog");
    await focused(page.getByLabel("Open:"));
    const before = await dialog.boundingBox();
    if (!before) throw new Error("the dialog is not shown");
    const middle = (page.viewportSize()?.width ?? 0) / 2;
    expect(Math.abs(before.x + before.width / 2 - middle)).toBeLessThan(2);
    await page.mouse.move(before.x + 40, before.y + 10);
    await page.mouse.down();
    await page.mouse.move(before.x + 90, before.y + 60, { steps: 3 });
    await page.mouse.up();
    const after = await dialog.boundingBox();
    // Within a pixel: centering may start from half of one.
    expect(Math.abs((after?.x ?? 0) - before.x - 50)).toBeLessThanOrEqual(0.5);
    expect(Math.abs((after?.y ?? 0) - before.y - 50)).toBeLessThanOrEqual(0.5);
    await page.getByLabel("Open:").press("Enter");
    await expect(page).toHaveTitle("closed: ok");
    await focused(opener);
    await opener.click();
    await page.keyboard.press("Escape");
    await expect(page).toHaveTitle("closed: ");
  });

  test("messageBox resolves with the caption and cleans up", async ({ page }) => {
    await show(page, "", { csp: strict });
    const answer = page.evaluate(async () => {
      const { messageBox } = await import(`${location.origin}/js/dialog.js`);
      return messageBox({ title: "Setup", text: "Restart now?", icon: "question", buttons: ["Yes", "No"] });
    });
    await expect(page.getByRole("alertdialog", { name: "Setup" })).toBeVisible();
    await focused(page.getByRole("button", { name: "Yes" }));
    await page.getByRole("button", { name: "No" }).click();
    expect(await answer).toBe("No");
    await expect(page.locator("dialog")).toHaveCount(0);
  });
});

test.describe("desktop", () => {
  test("does not scroll to a focused element outside its edge", async ({ page }) => {
    await show(
      page,
      `<div class="win2k-desktop" style="height:200px"><button style="position:absolute;top:300px"></button></div>`,
    );
    await page.locator("button").focus();
    expect(await page.locator(".win2k-desktop").evaluate((desktop) => desktop.scrollTop)).toBe(0);
  });

  const second = bare("window").replace("<section", '<section id="second"');
  const place = `<style nonce="t">.win2k-desktop { height: 500px } .win2k-window { width: 240px; height: 140px; left: 100px; top: 20px }</style>`;
  const body = bare("desktop").replace("</section>", `</section>${second}`);
  const options = { auto: true, csp: strict.replace("style-src 'self'", "style-src 'self' 'nonce-t'"), head: place };

  test("stacks windows and mirrors them on the taskbar", async ({ page }) => {
    await show(page, body, options);
    const notes = page.getByRole("region", { name: "Notes" });
    const pad = page.getByRole("region", { name: "Untitled - Notepad" });
    const task = (name: string) => page.locator(".win2k-task", { hasText: name });
    await expect(notes).toHaveClass(/win2k-inactive/);
    await expect(task("Notepad")).toHaveAttribute("aria-pressed", "true");
    await task("Notes").click();
    await expect(pad).toHaveClass(/win2k-inactive/);
    await task("Notes").click();
    await expect(notes).toBeHidden();
    await expect(task("Notes")).toBeVisible();
    await task("Notes").click();
    await notes.getByRole("button", { name: "Close" }).click();
    await expect(notes).toBeHidden();
    await expect(task("Notes")).toBeHidden();
    await expect(pad).not.toHaveClass(/win2k-inactive/);
  });

  test("no window is active after a click on the desktop", async ({ page }) => {
    await show(page, body, options);
    const pad = page.getByRole("region", { name: "Untitled - Notepad" });
    const task = page.locator(".win2k-task", { hasText: "Notepad" });
    await page.locator(".win2k-desktop").click({ position: { x: 600, y: 450 } });
    await expect(page.locator(".win2k-window:not(.win2k-inactive)")).toHaveCount(0);
    await expect(page.locator('.win2k-task[aria-pressed="true"]')).toHaveCount(0);
    await task.click();
    await expect(pad).not.toHaveClass(/win2k-inactive/);
    await expect(task).toHaveAttribute("aria-pressed", "true");
    await page.locator(".win2k-desktop").click({ position: { x: 600, y: 450 } });
    await pad.locator(".win2k-titlebar-text").click();
    await expect(pad).not.toHaveClass(/win2k-inactive/);
  });

  test("moves within the desktop, sizes to a minimum and maximizes", async ({ page }) => {
    await show(page, body, options);
    const pad = page.locator("#second");
    const title = pad.locator(".win2k-titlebar-text");
    const drag = async (from: Locator, dx: number, dy: number) => {
      const box = await from.boundingBox();
      if (!box) throw new Error("nothing to drag");
      const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + dx, y + dy, { steps: 4 });
      await page.mouse.up();
    };
    await drag(title, 0, -36);
    expect((await pad.boundingBox())?.y).toBe(8);
    await drag(pad.locator('[data-edge="se"]'), -300, -140);
    expect(await pad.boundingBox()).toMatchObject({ width: 112, height: 27 });
    await pad.getByRole("button", { name: "Maximize" }).click();
    await expect(pad.getByRole("button", { name: "Restore" })).toBeVisible();
    const area = await page.locator(".win2k-desktop").boundingBox();
    expect((await pad.boundingBox())?.width).toBe((area?.width ?? 0) + 8);
    await title.dblclick();
    expect(await pad.boundingBox()).toMatchObject({ width: 112, height: 27 });
  });

  test("a title bar flies to the taskbar and back, unless the reader wants less motion", async ({ page }) => {
    await show(page, body, options);
    await page.evaluate(() => {
      const flights: string[] = [];
      Object.assign(window, { flights });
      const name = (value: unknown) => {
        const left = Math.round(Number.parseFloat(String(value)));
        const at = (el: Element | null) => Math.round(el?.getBoundingClientRect().left ?? -1);
        if (left === at(document.querySelector('.win2k-task[title*="Notepad"]'))) return "task";
        return left === at(document.querySelector("#second > .win2k-titlebar")) ? "window" : "before";
      };
      new MutationObserver((changes) => {
        for (const el of changes.flatMap((change) => [...change.addedNodes])) {
          if (!(el instanceof HTMLElement) || !el.matches(".win2k-zoom")) continue;
          const effect = el.getAnimations()[0]?.effect as KeyframeEffect;
          flights.push(`${effect.getKeyframes().map((frame) => name(frame.left))} ${effect.getTiming().duration}`);
        }
      }).observe(document.body, { childList: true });
    });
    const flights = () => page.evaluate(() => (window as unknown as { flights: string[] }).flights);
    const pad = page.locator("#second");
    const task = page.locator(".win2k-task", { hasText: "Notepad" });
    await pad.getByRole("button", { name: "Minimize" }).click();
    await expect(pad).toBeHidden();
    await task.click();
    await pad.getByRole("button", { name: "Maximize" }).click();
    expect(await flights()).toEqual(["before,task 200", "task,window 200", "before,window 200"]);
    await expect(page.locator(".win2k-zoom")).toHaveCount(0);
    await pad.getByRole("button", { name: "Close" }).click();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.locator(".win2k-task", { hasText: "Notes" }).click();
    await expect(page.locator(".win2k-zoom")).toHaveCount(0);
    expect(await flights()).toHaveLength(3);
  });

  test("an outline drag moves a frame, and the window on release; Escape undoes either kind", async ({ page }) => {
    await show(page, second, { ...options, auto: false });
    await page.evaluate(async () => {
      const { draggable, moveWithKeys, resizable } = await import(`${location.origin}/js/window.js`);
      const win = document.querySelector("#second") as HTMLElement;
      win.style.position = "absolute";
      const outline = () => document.title === "outline";
      draggable(win, { outline });
      resizable(win, { outline });
      document.addEventListener("win2k:move", () => document.body.append("moved "));
      document.addEventListener("keyup", (e) => e.key === "F7" && moveWithKeys(win, "move", { outline }));
    });
    const win = page.locator("#second");
    const frame = page.locator(".win2k-drag-frame");
    const start = await win.boundingBox();
    if (!start) throw new Error("no window");
    const grab = async () => {
      const box = await win.boundingBox();
      await page.mouse.move((box?.x ?? 0) + 60, (box?.y ?? 0) + 10);
      await page.mouse.down();
      await page.mouse.move((box?.x ?? 0) + 90, (box?.y ?? 0) + 50, { steps: 3 });
    };
    const moved = { ...start, x: start.x + 30, y: start.y + 40 };
    await grab();
    await expect.poll(() => win.boundingBox()).toEqual(moved);
    await page.keyboard.press("Escape");
    expect(await win.boundingBox()).toEqual(start);
    await page.mouse.up();

    await page.evaluate(() => {
      document.title = "outline";
    });
    await grab();
    await expect.poll(() => frame.boundingBox()).toEqual(moved);
    expect(await win.boundingBox()).toEqual(start);
    await page.keyboard.press("Escape");
    await expect(frame).toHaveCount(0);
    expect(await win.boundingBox()).toEqual(start);
    await page.mouse.up();
    await expect(page.locator("body")).not.toContainText("moved");
    await grab();
    await page.mouse.up();
    await expect(frame).toHaveCount(0);
    expect(await win.boundingBox()).toEqual(moved);
    await expect(page.locator("body")).toContainText("moved");

    await page.keyboard.press("F7");
    await page.keyboard.press("ArrowLeft");
    expect(await frame.boundingBox()).toMatchObject({ x: start.x + 20 });
    await page.keyboard.press("Escape");
    await expect(frame).toHaveCount(0);
    expect(await win.boundingBox()).toEqual(moved);
  });

  test("the system menu moves and sizes without a pointer", async ({ page }) => {
    await show(page, body, options);
    const pad = page.locator("#second");
    const before = await pad.boundingBox();
    await pad.locator(".win2k-titlebar").click({ button: "right", position: { x: 30, y: 8 } });
    await expect(page.locator(".win2k-menu-item:visible", { hasText: "Restore" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    await page.keyboard.press("m");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    const after = await pad.boundingBox();
    expect([(after?.x ?? 0) - (before?.x ?? 0), (after?.y ?? 0) - (before?.y ?? 0)]).toEqual([10, 10]);
  });

  test("the Start menu stands on the taskbar and gives focus back", async ({ page }) => {
    await show(page, body, options);
    const start = page.locator(".win2k-start");
    await start.click();
    const menu = page.getByRole("menu", { name: "Start" });
    await expect(menu).toBeVisible();
    const [bar, box] = [await page.locator(".win2k-taskbar").boundingBox(), await menu.boundingBox()];
    expect((box?.y ?? 0) + (box?.height ?? 0)).toBeCloseTo((bar?.y ?? 0) + 4, 0);
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await focused(start);
    await page.keyboard.press("Enter");
    await focused(page.getByRole("menuitem", { name: "Programs" }));
  });

  test("icons select on click and open on double click, Enter and tap", async ({ page }) => {
    await show(page, body, options);
    await page.evaluate(() => {
      document.addEventListener("win2k:activate", (e) => {
        document.title += (e.target as Element).textContent;
      });
      document.title = "";
    });
    await page.getByText("Trash").click();
    await expect(page).toHaveTitle("");
    await page.keyboard.press("ArrowUp");
    await focused(page.getByRole("button", { name: "My Computer" }));
    await page.keyboard.press("Enter");
    await page.getByText("Trash").dblclick();
    await expect(page).toHaveTitle("My ComputerTrash");
  });
});

test("a splitter sizes the pane before it, and Escape undoes a drag", async ({ page }) => {
  await show(page, example("panes").replaceAll('"icons/', '"/icons/'), { auto: true });
  const bar = page.getByRole("separator");
  const width = async () => (await page.locator(".win2k-tree").boundingBox())?.width ?? 0;
  await expect(bar).toHaveAttribute("aria-valuenow", /^3\d$/);
  expect(await width()).toBe(150);
  const box = await bar.boundingBox();
  const [x, y] = [(box?.x ?? 0) + 2, (box?.y ?? 0) + 40];
  const drag = async () => {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 50, y, { steps: 3 });
    await expect.poll(width).toBe(200);
  };
  await drag();
  await page.keyboard.press("Escape");
  expect(await width()).toBe(150);
  await page.mouse.up();
  await drag();
  await page.mouse.up();
  expect(await width()).toBe(200);
  await bar.focus();
  await page.keyboard.press("ArrowLeft");
  expect(await width()).toBe(190);
  await page.keyboard.press("Home");
  expect(await width()).toBe(40);
  await page.keyboard.press("End");
  expect((await page.locator(".win2k-listview").boundingBox())?.width).toBe(40);
});

test("a header button sorts its column, unless the page prevents it", async ({ page }) => {
  await show(page, bare("sortable"), auto);
  const names = () => page.locator("tbody td:first-child").allTextContents();
  const size = page.getByRole("columnheader", { name: "Size" });
  await size.getByRole("button").click();
  await expect(size).toHaveAttribute("aria-sort", "ascending");
  expect((await names())[1]).toBe("track 10.wav");
  await size.getByRole("button").press("Enter");
  await expect(size).toHaveAttribute("aria-sort", "descending");
  expect((await names()).at(-1)).toBe("Demos");
  await page.getByRole("columnheader", { name: "Modified" }).getByRole("button").click();
  expect((await names())[0]).toContain("side a.wav");
  await expect(page.locator("[aria-sort]")).toHaveCount(1);
  await page.evaluate(() => document.addEventListener("win2k:sort", (e) => e.preventDefault()));
  const before = await names();
  await page.getByRole("columnheader", { name: "Name" }).getByRole("button").click();
  expect(await names()).toEqual(before);
});

test("each group of a list sorts below its heading", async ({ page }) => {
  await show(page, bare("xp-groups"), auto);
  await page.getByRole("button", { name: "Name" }).click();
  expect((await page.locator("tbody tr").allTextContents()).map((text) => text.trim().slice(0, 7))).toEqual([
    "Hard Di",
    "Local D",
    "Devices",
    "CD Driv",
    "3½ Flop",
  ]);
});

test("tooltips appear on hover and on focus", async ({ page }) => {
  await show(
    page,
    '<div id="scroller" tabindex="-1"><button id="a" data-tooltip="Copies the text">Copy</button><button id="b">Other</button><div id="tall"></div></div>',
    auto,
  );
  await page.evaluate(() => {
    Object.assign((document.querySelector("#scroller") as HTMLElement).style, { height: "80px", overflow: "auto" });
    (document.querySelector("#tall") as HTMLElement).style.height = "200px";
  });
  const tip = page.getByRole("tooltip");
  await page.keyboard.press("Tab");
  await expect(tip).toHaveText("Copies the text");
  await expect(page.getByRole("button", { name: "Copy" })).toHaveAccessibleDescription("Copies the text");
  await page.keyboard.press("Escape");
  await expect(tip).toBeHidden();
  await page.getByRole("button", { name: "Copy" }).hover();
  await expect(tip).toBeVisible();
  // Scrolling hides the open fixed tooltip.
  await page.locator("#scroller").evaluate((el) => {
    el.scrollTop = 20;
  });
  await expect(tip).toBeHidden();
  // Removing a focused tooltip owner and moving focus elsewhere does not strand the tooltip.
  await page.locator("#a").focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  await expect(tip).toBeVisible();
  // Focus that scrolls its owner into view shows the tooltip, although scrolling hides it.
  const frames = () =>
    page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  await page.keyboard.press("Tab");
  await page.locator("#scroller").evaluate((el) => {
    el.scrollTop = 20;
  });
  await frames();
  await page.keyboard.press("Shift+Tab");
  await frames();
  await expect(page.locator("#scroller")).toHaveJSProperty("scrollTop", 0);
  await expect(tip).toBeVisible();
  await page.evaluate(() => {
    document.querySelector("#a")?.remove();
    (document.querySelector("#b") as HTMLElement).focus();
  });
  await expect(tip).toBeHidden();
});

test("classic scripts share one global and find the icons", async ({ page }) => {
  const files = ["global-shell", "global-controls", "global-extras"].map(
    (name) => `<script src="/js/${name}.min.js"></script>`,
  );
  await show(page, "", { csp: strict, head: files.join("") });
  const names = await page.evaluate(() => Object.keys((window as unknown as { win2k: object }).win2k).sort());
  const all = await page.evaluate(async () => Object.keys(await import(`${location.origin}/js/index.js`)).sort());
  // enhance() needs every module, so only global.min.js has it.
  expect(names).toEqual(all.filter((name) => name !== "enhance"));
  await page.evaluate(() => {
    const { win2k } = window as unknown as { win2k: { messageBox(options: object): Promise<string> } };
    void win2k.messageBox({ text: "Saved.", icon: "info" });
  });
  await expect(page.locator(".win2k-msgbox img")).toHaveJSProperty("naturalWidth", 32);
  await show(page, bare("tabs"), { csp: strict, head: '<script defer src="/js/global.min.js"></script>' });
  await page.evaluate(() => (window as unknown as { win2k: { enhance(): void } }).win2k.enhance());
  await page.getByRole("tab", { name: "Settings" }).click();
  await expect(page.getByRole("tabpanel")).toHaveText("Select a screen area.");
});

test("core bundles style and wire core components without extras", async ({ page }) => {
  await show(page, bare("tabs"), {
    css: ["win2k-core"],
    csp: strict,
    head: '<script type="module" src="/js/auto-core.js"></script>',
  });
  await page.getByRole("tab", { name: "Settings" }).click();
  await expect(page.getByRole("tabpanel")).toHaveText("Select a screen area.");
  await show(page, bare("tabs"), {
    css: ["win2k-core"],
    csp: strict,
    head: '<script defer src="/js/global-core.min.js"></script>',
  });
  const exported = await page.evaluate(() => {
    const w = (window as unknown as { win2k: { enhance(): void } }).win2k;
    w.enhance();
    return Object.keys(w).sort();
  });
  const esm = await page.evaluate(async () => Object.keys(await import(`${location.origin}/js/core.js`)).sort());
  expect(exported).toEqual(esm);
  expect(exported).toContain("enhance");
  expect(exported).not.toContain("screenSaver");
  await page.getByRole("tab", { name: "Settings" }).click();
  await expect(page.getByRole("tabpanel")).toHaveText("Select a screen area.");
});

test("aborting the signal takes the behavior away again", async ({ page }) => {
  await show(page, bare("tabs"), { csp: strict });
  await page.evaluate(async () => {
    const { enhance } = await import(`${location.origin}/js/index.js`);
    const controller = new AbortController();
    enhance(document, { signal: controller.signal });
    controller.abort();
  });
  await page.getByRole("tab", { name: "Settings" }).click();
  await expect(page.getByRole("tabpanel")).toHaveText("Select a background picture.");
});

test("a finger on a title bar scrolls the page until the window can be dragged", async ({ page }) => {
  await show(page, `<div class="win2k-window" style="position:absolute"><div class="win2k-titlebar">Title</div></div>`);
  const action = () => page.locator(".win2k-titlebar").evaluate((el) => getComputedStyle(el).touchAction);
  const drag = (on: boolean) =>
    page.evaluate(async (start) => {
      const { draggable } = await import(`${location.origin}/js/window.js`);
      const host = window as unknown as { stop?: AbortController };
      if (!start) return host.stop?.abort();
      host.stop = new AbortController();
      draggable(document.querySelector(".win2k-window"), { signal: host.stop.signal });
    }, on);
  expect(await action()).toBe("auto");
  await drag(true);
  expect(await action()).toBe("none");
  await drag(false);
  expect(await action()).toBe("auto");
});

test("only title bars with buttons, and the buttons of a spinner, grow for a finger", async ({ page }) => {
  await show(
    page,
    `<div id="plain" class="win2k-titlebar">Title</div>
<div id="full" class="win2k-titlebar">Title<button class="win2k-titlebar-btn win2k-close"></button></div>${bare("spinner")}`,
    { head: "<style>:root{--win2k-target:44px}</style>" },
  );
  const size = async (selector: string) => await page.locator(selector).boundingBox();
  expect((await size("#plain"))?.height).toBe(18);
  expect((await size("#full"))?.height).toBe(40);
  expect((await size(".win2k-spin-up"))?.width).toBe(36);
});

test("row headers are bold cells that scroll with the list", async ({ page }) => {
  await show(
    page,
    `<table class="win2k-table"><thead><tr><th scope="col">Name</th><th scope="col">Size</th></tr></thead><tbody>
<tr><th scope="rowgroup" colspan="2">Group</th></tr><tr><th scope="row">a.txt</th><td>1 KB</td></tr></tbody></table>`,
  );
  const look = (scope: string) =>
    page
      .locator(`th[scope="${scope}"]`)
      .first()
      .evaluate((el) => {
        const { position, borderTopWidth, backgroundImage, fontWeight, alignContent } = getComputedStyle(el);
        return [position, borderTopWidth, backgroundImage === "none", fontWeight, alignContent];
      });
  expect(await look("col")).toEqual(["sticky", "2px", false, "400", "center"]);
  expect(await look("row")).toEqual(["static", "0px", true, "700", "normal"]);
  expect(await look("rowgroup")).toEqual(["static", "0px", true, "700", "normal"]);
});

test("the link of the current page is latched, and an inline picture has the size of a file", async ({ page }) => {
  const picture = `<svg viewBox="0 0 1 1"></svg>`;
  await show(
    page,
    `<button class="win2k-tool" aria-pressed="true">${picture}A</button><a class="win2k-tool" href="#" aria-current="page">${picture}A</a>
<button class="win2k-button win2k-task" aria-pressed="true">A</button><a class="win2k-button win2k-task" href="#" aria-current="true">A</a>`,
  );
  const look = (selector: string) =>
    page.locator(selector).evaluate((el) => {
      const { background, padding } = getComputedStyle(el);
      return { background, padding };
    });
  expect(await look("a.win2k-tool")).toEqual(await look("button.win2k-tool"));
  expect(await look("a.win2k-task")).toEqual(await look("button.win2k-task"));
  const box = await page.locator("a.win2k-tool > svg").boundingBox();
  expect([box?.width, box?.height].map((n) => Math.round(n ?? 0))).toEqual([16, 16]);
});

test("win2k-dark recolors the page and leaves forced colors alone", async ({ page, browserName }) => {
  await show(page, `<button class="win2k-button" disabled>OK</button>`, {
    css: ["win2k", "dark"],
    mode: "win2k win2k-accessible win2k-dark",
  });
  const face = () => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--sys-face"));
  expect((await face()).trim()).toBe("#33383e");
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme)).toBe("dark");
  expect(await page.locator("button").evaluate((el) => getComputedStyle(el).textShadow)).toBe("none");
  if (browserName !== "chromium") return;
  await page.emulateMedia({ forcedColors: "active" });
  expect((await face()).trim()).toBe("ButtonFace");
  const hot = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--sys-hot"));
  expect(hot.trim()).toBe("LinkText");
});

test("radio-backed segments latch, show focus, respect disabled, and stay highlighted in forced colors", async ({
  page,
  browserName,
}) => {
  await show(
    page,
    `<div class="win2k-segmented">
  <label id="a" class="win2k-segment"><input type="radio" name="g" checked> Full</label>
  <label id="b" class="win2k-segment"><input type="radio" name="g"> Plain</label>
  <label id="c" class="win2k-segment"><input type="radio" name="g" disabled> Off</label>
</div>`,
  );
  const bg = (id: string) => page.locator(id).evaluate((el) => getComputedStyle(el).backgroundImage);
  expect(await bg("#a")).not.toBe(await bg("#b"));
  expect(await page.locator("#c").evaluate((el) => getComputedStyle(el).color)).toBe("rgb(128, 128, 128)");
  await page.keyboard.press("Tab");
  expect(await page.locator("#a").evaluate((el) => getComputedStyle(el).outlineStyle)).toBe("dotted");
  await page.locator("#b").click();
  expect(await page.locator("#b input").isChecked()).toBe(true);
  if (browserName !== "chromium") return;
  await page.emulateMedia({ forcedColors: "active" });
  expect(await page.locator("#b").evaluate((el) => getComputedStyle(el).forcedColorAdjust)).toBe("none");
});

test("disabled default button drops its ring, current tools highlight in forced colors, and public layer tokens resolve", async ({
  page,
  browserName,
}) => {
  await show(
    page,
    `<button id="d" class="win2k-button win2k-default" disabled>OK</button>
<a id="t" class="win2k-tool" href="#" aria-current="page">Now</a>
<div id="bar" style="background:var(--win2k-titlebar)"></div>
<div id="ibar" style="background:var(--win2k-ititlebar)"></div>
<div id="flat" style="--win2k-title-fade:0%;background:var(--win2k-titlebar)"></div>
<div id="eh" style="background:var(--win2k-etched-h)"></div>
<div id="sel" style="background:var(--win2k-select)"></div>
<div id="self" style="background:var(--win2k-select-focus)"></div>
<div id="seld" style="background:var(--win2k-select-disabled)"></div>
<div id="tab" style="background:var(--win2k-tab)"></div>
<div id="prog" style="background:var(--win2k-progress)"></div>`,
  );
  expect(await page.locator("#d").evaluate((el) => getComputedStyle(el).borderTopColor)).toBe("rgba(0, 0, 0, 0)");
  for (const id of ["#bar", "#ibar", "#flat", "#eh", "#tab"]) {
    expect(await page.locator(id).evaluate((el) => getComputedStyle(el).backgroundImage), id).toContain(
      "linear-gradient",
    );
  }
  for (const id of ["#sel", "#self", "#seld"]) {
    expect(await page.locator(id).evaluate((el) => getComputedStyle(el).backgroundImage), id).toContain(
      "conic-gradient",
    );
  }
  expect(await page.locator("#prog").evaluate((el) => getComputedStyle(el).backgroundImage)).toContain(
    "repeating-linear-gradient",
  );
  if (browserName !== "chromium") return;
  await page.emulateMedia({ forcedColors: "active" });
  expect(await page.locator("#t").evaluate((el) => getComputedStyle(el).forcedColorAdjust)).toBe("none");
});

test("listbox links and buttons reset chrome, highlight aria-current, and desktop icon styles stay out of windows", async ({
  page,
  browserName,
}) => {
  await show(
    page,
    `<div class="win2k-desktop" style="height:260px">
  <a id="desk" class="win2k-icon" href="#d"><span class="win2k-icon-label">Disk</span></a>
  <div class="win2k-window" style="left:90px;top:0;width:240px">
    <div class="win2k-listview">
      <a id="win" class="win2k-icon" href="#w"><span class="win2k-icon-label">File</span></a>
    </div>
    <ul class="win2k-listbox">
      <li><a id="lb-link" class="win2k-listbox-item" href="#a">Alpha</a></li>
      <li><button id="lb-btn" type="button" class="win2k-listbox-item" aria-current="step">Beta</button></li>
    </ul>
  </div>
</div>`,
  );
  const labelStyle = (id: string) =>
    page.locator(`${id} .win2k-icon-label`).evaluate((el) => {
      const { backgroundColor, color } = getComputedStyle(el);
      return [backgroundColor, color];
    });
  expect(await labelStyle("#desk")).toEqual(["rgb(58, 110, 165)", "rgb(255, 255, 255)"]);
  expect(await labelStyle("#win")).toEqual(["rgba(0, 0, 0, 0)", "rgb(0, 0, 0)"]);
  await page.locator("#desk").focus();
  expect(await labelStyle("#desk")).toEqual(["rgb(10, 36, 106)", "rgb(255, 255, 255)"]);

  const link = await page.locator("#lb-link").evaluate((el) => {
    const { color, textDecorationLine } = getComputedStyle(el);
    return [color, textDecorationLine];
  });
  expect(link).toEqual(["rgb(0, 0, 0)", "none"]);
  const btn = await page.locator("#lb-btn").evaluate((el) => {
    const { backgroundColor, color, borderTopWidth } = getComputedStyle(el);
    const parent = el.parentElement?.getBoundingClientRect().width ?? 0;
    return [backgroundColor, color, borderTopWidth, Math.round(el.getBoundingClientRect().width - parent)];
  });
  expect(btn).toEqual(["rgb(10, 36, 106)", "rgb(255, 255, 255)", "0px", 0]);
  if (browserName !== "chromium") return;
  await page.emulateMedia({ forcedColors: "active" });
  expect(await page.locator("#lb-btn").evaluate((el) => getComputedStyle(el).forcedColorAdjust)).toBe("none");
});

test("title bars and groupbox legends scale with --win2k-font-size, and toolbar groups and status bars stay styled", async ({
  page,
}) => {
  await show(
    page,
    `<div style="font-size:15px;line-height:1.5">
  <div class="win2k-titlebar" id="tb"><span class="win2k-titlebar-text">Title</span></div>
  <div class="win2k-toolbar"><div id="grp" role="group"><button class="win2k-tool">A</button><button class="win2k-tool">B</button></div></div>
  <fieldset class="win2k-groupbox" id="gb"><legend id="lg">Settings</legend>Body</fieldset>
  <div class="win2k-statusbar" id="sb"><p class="win2k-statusbar-pane" id="sp">Ready</p></div>
</div>`,
    { head: "<style>:root{--win2k-font-size:14px}</style>" },
  );
  expect((await page.locator("#tb").boundingBox())?.height).toBeGreaterThanOrEqual(21);
  expect((await page.locator("#lg").boundingBox())?.height).toBeGreaterThanOrEqual(15);
  expect(await page.locator("#gb").evaluate((el) => getComputedStyle(el).fontSize)).toBe("14px");
  expect(await page.locator("#grp").evaluate((el) => getComputedStyle(el).display)).toBe("flex");
  expect(
    await page.locator("#sb").evaluate((el) => {
      const { minWidth, backgroundColor } = getComputedStyle(el);
      return [minWidth, backgroundColor];
    }),
  ).toEqual(["0px", "rgb(212, 208, 200)"]);
  expect(await page.locator("#sp").evaluate((el) => getComputedStyle(el).marginTop)).toBe("0px");
});

test("dragging a window caches dimensions on pointerdown and avoids per-move offsetWidth reads", async ({ page }) => {
  await show(
    page,
    `<div class="win2k-desktop" style="position:fixed;inset:0">
  <section class="win2k-window" id="w" style="position:absolute;left:80px;top:60px;width:240px;height:140px">
    <div class="win2k-titlebar" id="bar"><span class="win2k-titlebar-text">Drag</span></div>
    <div class="win2k-content">Body</div>
  </section>
</div>`,
  );
  await page.evaluate(async () => {
    const { draggable } = await import(`${location.origin}/js/window.js`);
    draggable(document.querySelector("#w") as HTMLElement);
  });
  const box = await page.locator("#bar").boundingBox();
  if (!box) throw new Error("no bar");
  const [cx, cy] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.evaluate(() => {
    const win = document.querySelector("#w") as HTMLElement;
    const desc = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "offsetWidth") as PropertyDescriptor;
    let reads = 0;
    Object.defineProperty(win, "offsetWidth", {
      configurable: true,
      get() {
        reads++;
        return desc.get?.call(this);
      },
    });
    Object.assign(window, { offsetWidthReads: () => reads });
  });
  await page.mouse.move(cx + 120, cy + 80, { steps: 15 });
  await page.mouse.up();
  const reads = await page.evaluate(() => (window as unknown as { offsetWidthReads(): number }).offsetWidthReads());
  expect(reads).toBe(0);
  const left = await page.locator("#w").evaluate((el) => Number.parseInt((el as HTMLElement).style.left, 10));
  expect(left).toBe(200);
});

test("desktop defers hidden program DOM until first open", async ({ page }) => {
  await visit(page, "/");
  await expect(page.locator("#welcome")).toBeVisible();
  // Hidden programs defer DOM build until opened.
  await expect(page.locator("#charmap-grid button")).toHaveCount(0);
  await expect(page.locator("#mines-field button")).toHaveCount(0);
  // Opening Mines builds its 9x9 grid on demand.
  await page.locator('.win2k-icons [data-open="mines"]').dblclick();
  await expect(page.locator("#mines")).toBeVisible();
  await expect(page.locator("#mines-field button")).toHaveCount(81);
});

test("Mines presses, opens and flags the cell under the pointer", async ({ page }) => {
  await visit(page, "/");
  await page.locator('.win2k-icons [data-open="mines"]').dblclick();
  const cells = page.locator("#mines-field button");
  await expect(cells).toHaveCount(81);
  // A pressed cell looks open and the face holds its breath, until the button is released elsewhere.
  const face = page.locator("#mines-new img");
  await cells.nth(40).hover();
  await page.mouse.down();
  await expect(cells.nth(40)).toHaveCSS("border-top-width", "0px");
  await expect(face).toHaveAttribute("src", /face-press/);
  await page.locator("#mines-left").hover();
  await page.mouse.up();
  await expect(cells.nth(40)).toHaveCSS("border-top-width", "2px");
  await expect(face).toHaveAttribute("src", /face-play/);
  // Dragged on, the press moves along.
  await cells.nth(40).hover();
  await page.mouse.down();
  await cells.nth(80).hover();
  await expect(cells.nth(40)).toHaveCSS("border-top-width", "2px");
  await expect(cells.nth(80)).toHaveCSS("border-top-width", "0px");
  await page.locator("#mines-left").hover();
  await page.mouse.up();
  await expect(cells.nth(80)).toHaveClass("cell covered");
  // The mines go into the first ten cells. Losing crosses out a flag that stood on no mine.
  await page.evaluate(() => {
    Math.random = () => 0;
  });
  await cells.nth(20).click({ button: "right" });
  await cells.nth(1).click({ button: "right" });
  // The cell under the pointer opens, not the one pressed first.
  await cells.nth(62).hover();
  await page.mouse.down();
  await cells.last().hover();
  await page.mouse.up();
  await expect(cells.last()).toHaveClass("cell");
  await cells.first().click();
  await expect(cells.nth(20)).toHaveClass("cell mine wrong");
  await expect(cells.nth(20)).toHaveAccessibleName("Row 3, column 3, wrong flag");
  await expect(cells.nth(1)).toHaveClass("cell covered flag");
});

test("Task Manager's Performance tab keeps its layout from open through live ticks", async ({ page }) => {
  await visit(page, "/");
  await page.locator('.win2k-icons [data-open="tasks"]').dblclick();
  await expect(page.locator("#tasks")).toBeVisible();
  await page.locator("#tasks-tab-2").click();
  await expect(page.locator("#tasks-performance")).toBeVisible();
  const boxes = () =>
    page.evaluate(() =>
      [
        "#tasks-performance fieldset:nth-of-type(1)",
        "#tasks-performance fieldset:nth-of-type(2)",
        "#tasks-performance fieldset:nth-of-type(3)",
        "#tasks-performance fieldset:nth-of-type(4)",
        "#tasks-performance .two",
        "#tasks-performance .win2k-gauge",
        "#tasks-performance .win2k-graph",
      ].map((sel) => {
        const b = (document.querySelector(sel) as HTMLElement).getBoundingClientRect();
        return [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height)];
      }),
    );
  const atOpen = await boxes();
  await expect.poll(() => page.locator("#tasks-totals dd").first().textContent()).not.toBe("0");
  const afterTick = await boxes();
  expect(afterTick).toEqual(atOpen);
  expect(atOpen[5]?.[3]).toBe(atOpen[6]?.[3]);
});

test("forced colors keep pressed buttons readable and show focus on filled ones", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "only Chromium emulates forced colors");
  await page.emulateMedia({ forcedColors: "active" });
  await show(
    page,
    `<button class="win2k-button">OK</button>
<table class="win2k-table"><thead><tr><th><button>Name</button></th></tr></thead></table>
<button class="win2k-button" aria-pressed="true">Latched</button>
<button class="win2k-button win2k-task" aria-pressed="true"><span>Notes</span></button>
<button class="win2k-button win2k-task win2k-flash"><span>Mail</span></button>
<ul class="win2k-partitions"><li class="win2k-partition" aria-selected="true" tabindex="0">C:</li></ul>`,
  );
  const style = (selector: string, name: "backgroundColor" | "outlineColor") =>
    page.locator(selector).evaluate((el, key) => getComputedStyle(el)[key], name);
  for (const [button, face] of [
    ["button:text('OK')", "button:text('OK')"],
    ["th > button", "th"],
  ] as const) {
    const rest = await style(face, "backgroundColor");
    await page.locator(button).hover();
    await page.mouse.down();
    expect(await style(face, "backgroundColor")).toBe(rest);
    await page.mouse.up();
  }
  await page.keyboard.press("Tab");
  for (const filled of [
    "button:text('Latched')",
    ".win2k-task:not(.win2k-flash)",
    ".win2k-flash",
    ".win2k-partition",
  ]) {
    await page.locator(filled).focus();
    expect(await style(filled, "outlineColor")).not.toBe(await style(filled, "backgroundColor"));
  }
});

test("forced colors draw a line below the strip of a partition", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "only Chromium emulates forced colors");
  await page.emulateMedia({ forcedColors: "active", colorScheme: "dark" });
  await show(page, '<ul class="win2k-partitions"><li class="win2k-partition" data-kind="unallocated"></li></ul>');
  const box = await page.locator(".win2k-partition").boundingBox();
  const rows = await colors(page, { x: (box?.x ?? 0) + 20, y: (box?.y ?? 0) + 1, width: 1, height: 12 });
  const [strip, line, face] = [rows[9]?.[0], rows[10]?.[0], rows[11]?.[0]];
  expect(strip).toBe(face);
  expect(line).not.toBe(face);
});

test("forced colors outline a disabled item under the pointer and keep drop-down arrows", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "only Chromium emulates forced colors");
  await page.emulateMedia({ forcedColors: "active" });
  await show(
    page,
    `<ul class="win2k-menu"><li><button class="win2k-menu-item" aria-disabled="true">Paste</button></li></ul>
<input class="win2k-edit" list="names"><datalist id="names"><option value="a"></option></datalist>
<input class="win2k-edit win2k-combo">`,
  );
  await page.locator(".win2k-menu-item").hover();
  const outline = await page.locator(".win2k-menu-item").evaluate((el) => getComputedStyle(el).outlineStyle);
  expect(outline).toBe("solid");
  const arrows = await page
    .locator("input")
    .evaluateAll((all) => all.map((el) => getComputedStyle(el).backgroundImage.startsWith("conic-gradient")));
  expect(arrows).toEqual([true, true]);
});

test("Firefox keeps group box frames, none around tools, and one color for fields and lines in its own forced colors", async ({
  playwright,
  browserName,
}) => {
  test.skip(browserName !== "firefox", "the others are emulated above, or have none");
  const browser = await playwright.firefox.launch({ firefoxUserPrefs: { "browser.display.document_color_use": 2 } });
  try {
    const page = await browser.newPage();
    await show(
      page,
      `<fieldset class="win2k-groupbox"><legend>Options</legend></fieldset><button class="win2k-tool">Back</button>
<button class="win2k-button win2k-default">OK</button><i style="color: ButtonFace"></i><b style="color: Highlight"></b>
<u style="color: ButtonBorder"></u><label class="win2k-file"><input type="file"><span class="win2k-edit"></span><span
class="win2k-button">Browse...</span></label><span class="win2k-gripper"></span><div class="win2k-details">Text</div>
<div class="win2k-wizard"><div class="win2k-buttons"></div></div>`,
    );
    const color = (selector: string, name: "color" | "borderTopColor") =>
      page.locator(selector).evaluate((el, key) => getComputedStyle(el)[key], name);
    expect(await page.evaluate(() => matchMedia("(forced-colors: active)").matches)).toBe(true);
    const face = await color("i", "color");
    expect(await color("fieldset", "borderTopColor")).not.toBe(face);
    expect(await color(".win2k-tool", "borderTopColor")).toBe(face);
    const edge = await color("u", "color");
    expect(await color("fieldset", "borderTopColor")).not.toBe(edge);
    for (const part of [
      ".win2k-file > .win2k-edit",
      ".win2k-file > .win2k-button",
      ".win2k-gripper",
      ".win2k-details",
      ".win2k-buttons",
    ])
      expect([part, await color(part, "borderTopColor")]).toEqual([part, edge]);
    await page.locator(".win2k-default").focus();
    expect(await color(".win2k-default", "borderTopColor")).toBe(await color("b", "color"));
  } finally {
    await browser.close();
  }
});

test("dividers stay in forced colors", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "only Chromium emulates forced colors");
  await page.emulateMedia({ forcedColors: "active" });
  await show(
    page,
    `<div class="win2k-details">Text</div><div class="win2k-tip-heading">Did you know...</div>
<div class="win2k-calendar"><table><thead><tr><th>Sun</th></tr></thead></table></div>
<div class="win2k-xp"><table class="win2k-table"><tbody><tr><th scope="rowgroup">Files</th></tr></tbody></table></div>`,
    { css: ["win2k", "xp"] },
  );
  const lines = (selector: string) =>
    page.locator(selector).evaluate((el) => {
      const { backgroundImage, borderTopWidth } = getComputedStyle(el);
      return backgroundImage !== "none" || Number.parseFloat(borderTopWidth) > 0;
    });
  for (const selector of [".win2k-details", ".win2k-tip-heading", ".win2k-calendar th", "th[scope]"]) {
    expect([selector, await lines(selector)]).toEqual([selector, true]);
  }
});

test("forced colors gray the border of disabled controls, and drop-down lists look alike", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "only Chromium emulates forced colors");
  await page.emulateMedia({ forcedColors: "active" });
  await show(
    page,
    `<i style="color:GrayText"></i><button class="win2k-button" disabled>A</button>
<button class="win2k-button" aria-disabled="true">B</button>
<input class="win2k-edit" disabled><input class="win2k-edit" list="l" disabled><input class="win2k-edit win2k-combo" disabled>
<select class="win2k-select" disabled></select>
<span class="win2k-spinner"><input class="win2k-edit" disabled></span>
<input type="range" class="win2k-trackbar" disabled>
<label class="win2k-file"><input type="file" disabled><span class="win2k-edit"></span><span class="win2k-button">C</span></label>
<p><select class="win2k-select"><option>One</option></select><input class="win2k-edit" list="l"></p>`,
    { mode: "win2k win2k-accurate" },
  );
  const gray = await page.locator("i").evaluate((el) => getComputedStyle(el).color);
  const borders = await page
    .locator("button, .win2k-spinner, .win2k-file > span, :is(input, select):disabled:not(.win2k-spinner > *, [type])")
    .evaluateAll((all) => all.map((el) => getComputedStyle(el).borderColor));
  expect(borders).toEqual(Array(9).fill(gray));
  const trackbar = await page.locator("[type=range]").boundingBox();
  if (!trackbar) throw new Error("no trackbar");
  const rgb = gray.replace(/rgb\(|\)| /g, "");
  expect([...new Set((await colors(page, trackbar)).flat())].sort()).toEqual([rgb, "255,255,255"].sort());
  const [select, edit] = await page.locator("p > *").evaluateAll((all) =>
    all.map((el) => {
      const { appearance, backgroundImage, backgroundPosition, height } = getComputedStyle(el);
      return { native: appearance !== "none" && el.matches("select"), backgroundImage, backgroundPosition, height };
    }),
  );
  expect(select).toEqual(edit);
  expect(select).toMatchObject({ native: false, height: "21px" });
});

test("forced colors give every field the same focus ring", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "only Chromium emulates forced colors");
  await page.emulateMedia({ forcedColors: "active" });
  await show(
    page,
    `<i style="color:Highlight"></i>
<p><input class="win2k-edit"></p><p><textarea class="win2k-edit"></textarea></p><p><input class="win2k-edit" readonly></p>
<p><select class="win2k-select"></select></p><p><input class="win2k-edit" list="l"></p><p><input class="win2k-edit win2k-combo"></p>
<p><span class="win2k-datefield"><input type="date" class="win2k-edit"><button type="button"></button></span></p>
<p><span class="win2k-spinner"><input type="time" class="win2k-edit"></span></p>
<p><span class="win2k-spinner"><input type="number" class="win2k-edit"></span></p>
<p><span class="win2k-ip"><input>.<input></span></p>`,
  );
  const highlight = await page.locator("i").evaluate((el) => getComputedStyle(el).color);
  await page.keyboard.press("Shift");
  for (const row of await page.locator("p").all()) {
    await row.locator("input, select, textarea").first().focus();
    const rings = await row.evaluate((el) =>
      [...el.querySelectorAll("*")]
        .map((part) => getComputedStyle(part))
        .filter((style) => style.outlineStyle !== "none" && Number.parseFloat(style.outlineWidth) > 0)
        .map((style) => [style.outlineStyle, style.outlineWidth, style.outlineColor, style.borderTopColor]),
    );
    expect(rings, await row.innerHTML()).toEqual([["solid", "2px", highlight, highlight]]);
  }
});

test("a focused drop-down list fills its value, also after a click, but not while its list is open", async ({
  page,
}) => {
  await show(
    page,
    '<button type="button" class="win2k-button">Open</button> <select class="win2k-select"><option>One<option>Two</select>',
  );
  await page.evaluate(() => {
    document.querySelector("button")?.addEventListener("click", () => document.querySelector("select")?.focus());
  });
  const list = page.locator("select");
  const filled = () => list.evaluate((el) => getComputedStyle(el).color === "rgb(255, 255, 255)");
  expect(await filled()).toBe(false);
  await page.locator("button").click();
  await expect(list).toBeFocused();
  expect(await filled()).toBe(true);
  await list.click();
  // Headless Firefox opens no list.
  const open = await list.evaluate((el) => CSS.supports("selector(:open)") && el.matches(":open"));
  expect(await filled()).toBe(!open);
});

test("forced colors give a focused button one solid ring, clear of its text and its menu", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "only Chromium emulates forced colors");
  await page.emulateMedia({ forcedColors: "active" });
  await show(
    page,
    `<i style="color:Highlight"></i><b style="color:HighlightText"></b>
<p data-ring="4"><button type="button" class="win2k-button">OK</button></p>
<p data-ring="4"><button type="button" class="win2k-button win2k-default">OK</button></p>
<p data-ring="4"><span class="win2k-file"><input type="file"><span class="win2k-button">Browse...</span></span></p>
<p data-ring="4"><label class="win2k-drop"><input type="file">Drop</label></p>
<p data-ring="2"><button type="button" class="win2k-tool">Cut</button></p>
<div class="win2k-menubar"><p data-ring="2"><button type="button" class="win2k-menubar-item">File</button></p></div>
<p data-ring="2"><span class="win2k-listbox" tabindex="0" style="display:block">A</span></p>`,
  );
  const color = (part: string) =>
    page.locator(part).evaluate((el) => getComputedStyle(el).color.replace(/[^\d,]/g, ""));
  const highlight = await color("i");
  await page.keyboard.press("Shift");
  for (const hover of [false, true]) {
    for (const row of await page.locator("[data-ring]").all()) {
      await row.locator("input, button, [tabindex]").first().focus();
      const part = row.locator(".win2k-button, .win2k-drop, .win2k-tool, .win2k-menubar-item, .win2k-listbox");
      const box = await part.boundingBox();
      if (!box) throw new Error("not shown");
      await page.mouse.move(hover ? box.x + 5 : 0, hover ? box.y + 5 : 0);
      const width = Number(await row.getAttribute("data-ring"));
      const [line = []] = await colors(page, { x: box.x, y: box.y + 8, width: width + 1, height: 1 });
      expect(line, `${hover} ${await row.innerHTML()}`).toEqual([...Array(width).fill(highlight), "255,255,255"]);
    }
  }

  await show(
    page,
    `<b style="color:HighlightText"></b><button type="button" class="win2k-tool" aria-pressed="true">On</button>
<ul class="win2k-menu" role="menu"><li><button type="button" class="win2k-menu-item" role="menuitem">Cut</button></li></ul>`,
  );
  await page.keyboard.press("Shift");
  const ring = async (part: string) => {
    await page.locator(part).focus();
    return page.locator(part).evaluate((el) => {
      const style = getComputedStyle(el);
      return [style.outlineStyle, style.outlineWidth, style.outlineColor.replace(/[^\d,]/g, "")];
    });
  };
  expect(await ring(".win2k-tool")).toEqual(["dotted", "1px", await color("b")]);
  expect((await ring(".win2k-menu-item"))[0]).toBe("none");
});

test("forced colors gray what is on and disabled", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "only Chromium emulates forced colors");
  await page.emulateMedia({ forcedColors: "active" });
  await show(
    page,
    `<i style="color:GrayText"></i><b style="color:Highlight"></b>
<button type="button" class="win2k-button" aria-pressed="true" disabled>A</button>
<button type="button" class="win2k-tool" aria-pressed="true" aria-disabled="true">B</button>
<button type="button" class="win2k-task" aria-pressed="true" disabled>C</button>
<button type="button" class="win2k-place" aria-current="page" disabled>D</button>
<div class="win2k-segmented"><button type="button" class="win2k-segment" aria-pressed="true" disabled>E</button></div>
<div class="win2k-segmented"><label class="win2k-segment"><input type="radio" checked disabled>F</label></div>
<div><input disabled><button type="button" class="win2k-tool" aria-pressed="true" data-on>G</button></div>`,
  );
  const look = (part: string, name: "color" | "backgroundColor") =>
    page.locator(part).evaluateAll((els, key) => els.map((el) => getComputedStyle(el)[key]), name);
  const [gray = ""] = await look("i", "color");
  expect(await look("[class*='win2k-']:is(:disabled, [aria-disabled], label)", "backgroundColor")).toEqual(
    Array(6).fill(gray),
  );
  // A disabled neighbor leaves the others alone.
  expect(await look("[data-on]", "backgroundColor")).toEqual(await look("b", "color"));
});

test("a click on a taskbar button keeps its focus ring off the icon", async ({ page }) => {
  await show(
    page,
    `<div class="win2k-taskbar"><button type="button" class="win2k-button win2k-start">Start</button><button type="button" class="win2k-button win2k-task">Notepad</button></div>`,
  );
  for (const part of [".win2k-start", ".win2k-task"]) {
    await page.locator(part).click();
    await expect(page.locator(part)).toHaveCSS("outline-offset", "-3px");
  }
});

test("the button of a file field gets the frame of a focused button", async ({ page }) => {
  await show(
    page,
    `<span class="win2k-file"><input type="file"><span class="win2k-button">Browse...</span></span><button type="button" class="win2k-button">Browse...</button>`,
  );
  const look = (part: string) =>
    page.locator(part).evaluate((el) => {
      const { borderTop, padding, outline } = getComputedStyle(el);
      return { borderTop, padding, outline };
    });
  await page.keyboard.press("Shift");
  await page.locator("input").focus();
  const field = await look("span.win2k-button");
  await page.locator("button").focus();
  expect(field).toEqual(await look("button"));
});

test("pressed check boxes, radio buttons and column headings show it", async ({ page }) => {
  await show(
    page,
    `<b style="color:var(--sys-face)"></b><label class="win2k-label"><input type="checkbox" class="win2k-checkbox"> On</label>
<input type="checkbox" class="win2k-checkbox" disabled><input type="radio" class="win2k-radio">
<table class="win2k-table"><tr><th scope="col"><button type="button">Name</button></th></tr></table>`,
  );
  const face = await page.locator("b").evaluate((el) => getComputedStyle(el).color);
  const press = async (target: Locator) => {
    await target.hover();
    await page.mouse.down();
  };
  const box = page.locator("input").first();
  expect(await box.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgb(255, 255, 255)");
  await press(page.getByText("On"));
  expect(await box.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(face);
  await page.mouse.up();

  const radio = page.locator("[type=radio]");
  const before = await radio.screenshot();
  await press(radio);
  expect((await radio.screenshot()).equals(before)).toBe(false);
  await page.mouse.up();

  const text = () =>
    page.locator("th button").evaluate((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      const { x, y } = range.getBoundingClientRect();
      return [x, y] as const;
    });
  const [x, y] = await text();
  await press(page.locator("th button"));
  expect(await text()).toEqual([x + 1, y + 1]);
  await page.mouse.up();
});

test("forced colors frame the menu title under the pointer and keep the height of headings", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "only Chromium emulates forced colors");
  const body = `<ul class="win2k-menubar"><li><button type="button" class="win2k-menubar-item">File</button></li></ul>
<table class="win2k-table"><tr><th scope="col">Name</th></tr></table>`;
  await show(page, body);
  const height = (await page.locator("th").boundingBox())?.height;
  await page.emulateMedia({ forcedColors: "active" });
  expect((await page.locator("th").boundingBox())?.height).toBe(height);
  const title = page.locator(".win2k-menubar-item");
  const outline = () => title.evaluate((el) => getComputedStyle(el).outlineStyle);
  expect(await outline()).toBe("none");
  await title.hover();
  expect(await outline()).toBe("solid");
});

test("forced colors give displays, swatches, and sliders the same edge on every side", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "only Chromium emulates forced colors");
  await page.emulateMedia({ forcedColors: "active" });
  await show(
    page,
    `<p style="width:120px"><span class="win2k-gauge" style="display:block"></span></p><p style="width:120px"><span class="win2k-graph" style="display:block"></span></p>
<p style="width:120px"><svg class="win2k-diskmap"></svg></p><p><input type="radio" class="win2k-swatch" style="background-color:red"></p>
<p><input type="color" class="win2k-color"></p>`,
  );
  for (const part of await page.locator("p > *").all()) {
    const box = await part.boundingBox();
    if (!box) throw new Error("not shown");
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    const sides = [
      { x: box.x, y, width: 2, height: 1 },
      { x: box.x + box.width - 2, y, width: 2, height: 1 },
      { x, y: box.y, width: 1, height: 2 },
      { x, y: box.y + box.height - 2, width: 1, height: 2 },
    ];
    const seen = new Set<string>();
    for (const side of sides) for (const color of (await colors(page, side)).flat()) seen.add(color);
    expect([...seen], await part.evaluate((el) => el.outerHTML)).toEqual(["0,0,0"]);
  }
  const slider = `<input type="range" class="win2k-trackbar win2k-trackbar-ticks" style="position:absolute;left:10px;top:10px;width:111px">`;
  await show(page, slider);
  const [row = []] = await colors(page, { x: 60, y: 24, width: 11, height: 1 });
  expect(row.join(" ")).toBe(
    [...Array(2).fill("0,0,0"), ...Array(7).fill("255,255,255"), ...Array(2).fill("0,0,0")].join(" "),
  );
});

test("the Start button looks pressed in forced colors while its menu is open", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "only Chromium emulates forced colors");
  await page.emulateMedia({ forcedColors: "active" });
  await show(
    page,
    `<i style="background:Highlight"></i>
<div class="win2k-taskbar"><button type="button" class="win2k-button win2k-start" aria-haspopup="menu" aria-expanded="false">Start</button></div>`,
  );
  const fill = (part: string) => page.locator(part).evaluate((el) => getComputedStyle(el).backgroundColor);
  const start = ".win2k-start";
  expect(await fill(start)).not.toBe(await fill("i"));
  await page.locator(start).evaluate((el) => el.setAttribute("aria-expanded", "true"));
  expect(await fill(start)).toBe(await fill("i"));
});

test("forced colors frame every field and button under the pointer", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "only Chromium emulates forced colors");
  await page.emulateMedia({ forcedColors: "active" });
  await show(
    page,
    `<i style="color:Highlight"></i>
<p><button type="button" class="win2k-button">OK</button></p><p><button type="button" class="win2k-button win2k-default">OK</button></p>
<p><input class="win2k-edit"></p><p><input type="password" class="win2k-edit"></p><p><input class="win2k-edit" list="l"></p>
<p><select class="win2k-select"></select></p><p><span class="win2k-spinner"><input type="number" class="win2k-edit"></span></p>
<p><span class="win2k-ip"><input>.<input></span></p><p><input type="color" class="win2k-color"></p>
<p><span class="win2k-file"><input type="file"><span class="win2k-edit">a</span><span class="win2k-button">Browse...</span></span></p>
<p><label class="win2k-drop"><input type="file">Drop</label></p>`,
  );
  const highlight = await page.locator("i").evaluate((el) => {
    return getComputedStyle(el).color.replace(/[^\d,]/g, "");
  });
  for (const part of await page.locator("p > *").all()) {
    const box = await part.boundingBox();
    if (!box) throw new Error("not shown");
    await part.hover();
    // The painted color: Chromium can compute the new one and keep the old one on screen.
    const [[edge] = []] = await colors(page, { x: box.x, y: box.y + box.height / 2, width: 1, height: 1 });
    expect(edge, await part.evaluate((el) => el.outerHTML)).toBe(highlight);
  }
});

test("forced colors leave tool buttons flat until hovered and draw one line between headings", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "only Chromium emulates forced colors");
  await page.emulateMedia({ forcedColors: "active" });
  await show(
    page,
    `<div class="win2k-toolbar"><button type="button" class="win2k-tool">A</button><button type="button" class="win2k-tool" disabled>B</button></div>
<div class="win2k-places" style="width:90px"><button type="button" class="win2k-place">C</button></div>
<div class="win2k-listview" style="width:200px"><table class="win2k-table"><tr><th scope="col">D</th><th scope="col"><button type="button">E</button></th></tr></table></div>`,
  );
  const edges = (selector: string) =>
    page.locator(selector).evaluateAll((all) => all.map((el) => getComputedStyle(el).borderTopColor));
  const canvas = "rgb(255, 255, 255)";
  expect(await edges(".win2k-tool, .win2k-place")).toEqual([canvas, canvas, canvas]);
  for (const part of await page.locator(":is(.win2k-tool, .win2k-place):enabled").all()) {
    await part.hover();
    expect(await part.evaluate((el) => getComputedStyle(el).borderTopColor)).not.toBe(canvas);
  }
  await page.mouse.move(0, 400);

  const list = await page.locator(".win2k-listview").boundingBox();
  if (!list) throw new Error("no list");
  // Below the text of the headings: the frame, the first heading, one line, the second heading, the frame.
  const [row = []] = await colors(page, { ...list, y: list.y + 4, height: 1 });
  const dark = row.map((color) => color === "0,0,0");
  expect(dark.filter(Boolean)).toHaveLength(5);
  // The line under the headings has no gaps.
  const [line = []] = await colors(page, { ...list, y: list.y + 18, height: 1 });
  expect(new Set(line)).toEqual(new Set(["0,0,0"]));
});

test("forced colors draw one line where two frames meet", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "only Chromium emulates forced colors");
  await page.emulateMedia({ forcedColors: "active" });
  await show(
    page,
    `<p><span class="win2k-segmented"><button type="button" class="win2k-segment" aria-pressed="false">A</button><button type="button" class="win2k-segment" aria-pressed="false">B</button></span></p>
<p><span class="win2k-split"><button type="button" class="win2k-button">C</button><button type="button" class="win2k-button win2k-split-arrow" aria-label="More"></button></span></p>
<div class="win2k-tabs" role="tablist"><button type="button" role="tab" class="win2k-tab" aria-selected="true">D</button><button type="button" role="tab" class="win2k-tab" aria-selected="false">E</button><button type="button" role="tab" class="win2k-tab" aria-selected="false">F</button></div>
<div class="win2k-tab-page" role="tabpanel" style="height:20px"></div>
<div class="win2k-window" style="width:120px"><div class="win2k-titlebar"><span class="win2k-titlebar-text">G</span></div><div class="win2k-content win2k-sunken" style="height:20px"></div></div>`,
  );
  const lines = async (clip: { x: number; y: number; width: number; height: number }) => {
    const run = (await colors(page, clip)).flat().map((color) => (color === "0,0,0" ? "#" : " "));
    return (
      run
        .join("")
        .match(/#+/g)
        ?.map((line) => line.length) ?? []
    );
  };
  const box = async (selector: string) => {
    const found = await page.locator(selector).first().boundingBox();
    if (!found) throw new Error(`no ${selector}`);
    return found;
  };
  // Rows above the text, columns beside it.
  const strip = await box(".win2k-segmented");
  expect(await lines({ ...strip, y: strip.y + 3, height: 1 }), "segments").toEqual([1, 1, 1]);
  const split = await box(".win2k-split");
  expect(await lines({ ...split, y: split.y + 3, height: 1 }), "split button").toEqual([2, 2, 2]);
  const last = await box(".win2k-tab:nth-child(2)");
  const end = await box(".win2k-tab:nth-child(3)");
  const width = Math.ceil(end.x + end.width - last.x) - 8;
  expect(await lines({ x: last.x + 4, y: last.y + 4, width, height: 1 }), "tabs").toEqual([2]);
  const open = await box(".win2k-tab");
  const pane = await box(".win2k-tab-page");
  const column = { x: open.x + 5, y: open.y + 4, width: 1 };
  expect(await lines({ ...column, height: pane.y + 10 - column.y }), "selected tab").toEqual([]);
  const title = await box(".win2k-titlebar");
  const content = await box(".win2k-content");
  const height = content.y + 10 - title.y - 1;
  expect(await lines({ x: title.x + title.width - 8, y: title.y + 1, width: 1, height }), "title bar").toEqual([2]);
});

test("forced colors keep the lines of a drop-down or spin button while it is pressed", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "only Chromium emulates forced colors");
  await page.emulateMedia({ forcedColors: "active" });
  await show(
    page,
    `<span class="win2k-datefield"><input type="date" class="win2k-edit"><button type="button" aria-label="Open"></button></span>
<span class="win2k-spinner"><input type="number" class="win2k-edit"><button type="button" class="win2k-spin-up" aria-label="More"></button><button type="button" class="win2k-spin-down" aria-label="Less"></button></span>`,
  );
  for (const part of ["button[aria-label=Open]", ".win2k-spin-up", ".win2k-spin-down"]) {
    await page.locator(part).hover();
    const box = await page.locator(part).boundingBox();
    if (!box) throw new Error("not shown");
    const row = { x: box.x, y: box.y + 1, width: box.width, height: 1 }; // above the arrow
    const rest = await colors(page, row);
    await page.mouse.down();
    expect(await colors(page, row), part).toEqual(rest);
    await page.mouse.up();
  }
});

test("the focus ring of a place stays below its name", async ({ page }) => {
  await show(
    page,
    `<div class="win2k-places" style="width:92px"><button type="button" class="win2k-place"><svg></svg><span>Copy</span></button></div>`,
  );
  const place = page.locator(".win2k-place");
  await page.keyboard.press("Shift");
  await place.focus();
  const [room, ring] = await place.evaluate((el) => {
    const text = el.querySelector("span")?.getBoundingClientRect().bottom ?? 0;
    return [el.getBoundingClientRect().bottom - text, -Number.parseFloat(getComputedStyle(el).outlineOffset)];
  });
  expect(ring).toBeGreaterThan(0);
  expect(room).toBeGreaterThan(ring ?? 0);
});

test("text stands on the same pixels in forced colors", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "only Chromium emulates forced colors");
  const texts = () =>
    page.evaluate(() => {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const range = document.createRange();
      const out: string[] = [];
      while (walker.nextNode()) {
        range.selectNodeContents(walker.currentNode);
        const { x, y, width } = range.getBoundingClientRect();
        if (width) out.push(`${walker.currentNode.textContent?.trim()} ${x.toFixed(1)} ${y.toFixed(1)}`);
      }
      return out;
    });
  for (const name of ["window", "listview", "sortable", "perms", "taskbar", "wizard", "thumbs", "mmc", "fields"]) {
    await page.emulateMedia({ forcedColors: "none" });
    await show(page, example(name));
    const before = await texts();
    expect(before.length).toBeGreaterThan(0);
    await page.emulateMedia({ forcedColors: "active" });
    expect(await texts(), name).toEqual(before);
  }
});

test("the Start menu and the line above the buttons of a wizard stay where they are in forced colors", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "only Chromium emulates forced colors");
  await show(
    page,
    `<div class="win2k-taskbar" style="position:absolute;top:120px;left:0;width:300px"><button type="button" class="win2k-button win2k-start" aria-haspopup="menu" aria-expanded="true">Start</button><ul class="win2k-menu win2k-start-menu"><li><button type="button" class="win2k-menu-item">Help</button></li></ul></div>
<div class="win2k-wizard"><div class="win2k-buttons"><button type="button" class="win2k-button">Next</button></div></div>`,
  );
  const places = () =>
    page
      .locator(".win2k-start-menu, .win2k-wizard .win2k-button")
      .evaluateAll((all) => all.map((el) => JSON.stringify(el.getBoundingClientRect())));
  const line = () =>
    page.locator(".win2k-wizard > .win2k-buttons").evaluate((el) => getComputedStyle(el).borderTopWidth);
  const before = await places();
  await page.emulateMedia({ forcedColors: "active" });
  expect(await places()).toEqual(before);
  expect(await line()).toBe("2px");
});

test("forced colors give a window no focus ring", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "only Chromium emulates forced colors");
  await page.emulateMedia({ forcedColors: "active" });
  await show(page, '<div class="win2k-window" tabindex="-1">Text</div>');
  await page.locator(".win2k-window").evaluate((el) => (el as HTMLElement).focus());
  await expect(page.locator(".win2k-window:focus-visible")).toHaveCSS("outline-style", "none");
});

test("the cells of Mines and the colors of Paint have single lines in forced colors", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "only Chromium emulates forced colors");
  await page.emulateMedia({ forcedColors: "active" });
  await visit(page, "/");
  await page.locator('.win2k-icons [data-open="mines"]').dblclick();
  const cells = page.locator("#mines-field button");
  await cells.first().click({ button: "right" });
  await cells.last().click();
  /** The first pixels of a row through the cell; "#" is the line. */
  const edge = async (nth: number) => {
    const box = await cells.nth(nth).boundingBox();
    if (!box) throw new Error("no cell");
    const row = (await colors(page, { x: box.x, y: box.y + 3, width: 4, height: 1 })).flat();
    return row.map((color) => (color === row[3] ? " " : "#")).join("");
  };
  expect(await edge(0), "flag").toBe("#   ");
  expect(await edge(1), "covered").toBe("#   ");
  expect(await edge(80), "open").toBe("#   ");
  await page.locator('[data-open="paint"]').first().dispatchEvent("click");
  await expect(page.locator("#paint")).toBeVisible();
  for (const part of [".paint-swatch", ".paint-bg", ".paint-fg"]) {
    await expect(page.locator(part).first()).toHaveCSS("border-top-width", "1px");
    await expect(page.locator(part).first()).toHaveCSS("background-image", "none");
  }
});

test("the keys, cards, counters and tools of the demo stand on whole pixels", async ({ page }) => {
  await visit(page, "/");
  /** Left edges and widths of all matches, from the first left edge. */
  const columns = (sel: string) =>
    page.locator(sel).evaluateAll((all) => {
      const boxes = all.map((el) => el.getBoundingClientRect());
      return boxes.map((box) => [box.left - (boxes[0]?.left ?? 0), box.width]);
    });
  const open = async (id: string) => {
    await page.locator(`[data-open="${id}"]`).first().dispatchEvent("click");
    await expect(page.locator(`#${id}`)).toBeVisible();
  };
  await open("calc");
  expect((await columns(".calc-grid > button")).slice(0, 6)).toEqual([0, 1, 2, 3, 4, 5].map((n) => [n * 39, 35]));
  expect(await columns(".calc-top > button")).toEqual([0, 1, 2].map((n) => [n * 65, 61]));
  await open("solitaire");
  expect(await columns(".sol-col")).toEqual([0, 1, 2, 3, 4, 5, 6].map((n) => [n * 81, 71]));
  await open("mines");
  expect(await columns(".score > *")).toEqual([
    [0, 41],
    [53, 26],
    [91, 41],
  ]);
  await open("paint");
  const pictures = await page
    .locator(".paint-tools svg")
    .evaluateAll((all) => all.flatMap((el) => [el.getBoundingClientRect().x % 1, el.getBoundingClientRect().y % 1]));
  expect(new Set(pictures)).toEqual(new Set([0]));
});

test("every window has a button on the taskbar, in one row or two", async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 760 });
  await visit(page, "/");
  const programs = ["notepad", "display", "tasks", "defrag", "mines", "trash", "calc", "paint", "charmap", "solitaire"];
  for (const id of programs) await page.locator(`[data-open="${id}"]`).first().dispatchEvent("click");
  const tasks = page.locator(".win2k-task:visible");
  const count = await tasks.count();
  expect(count).toBeGreaterThan(programs.length - 1);
  const fit = () =>
    page.locator(".win2k-tasks").evaluate((box) => {
      const { right, bottom } = box.getBoundingClientRect();
      const all = [...box.children].map((el) => el.getBoundingClientRect()).filter((el) => el.width);
      const tops = new Set(all.map((el) => el.top));
      return {
        inside: all.filter((el) => el.right <= right && el.bottom <= bottom + 1).length,
        widths: [...new Set(all.map((el) => el.width))].filter((width) => Number.isInteger(width)).length,
        rows: tops.size,
      };
    });
  expect(await fit()).toEqual({ inside: count, widths: 1, rows: 1 });
  const bar = await page.locator(".win2k-taskbar").boundingBox();
  if (!bar) throw new Error("no taskbar");
  await page.mouse.move(600, bar.y + 1);
  await page.mouse.down();
  await page.mouse.move(600, bar.y - 28, { steps: 4 });
  await page.mouse.up();
  await expect(page.locator(".win2k-taskbar")).toHaveAttribute("data-rows", "2");
  expect(await fit()).toEqual({ inside: count, widths: 1, rows: 2 });
});

test("a narrow title bar keeps its close button, and a crowded taskbar scrolls", async ({ page }) => {
  await show(
    page,
    `<div class="win2k-window" style="width: 80px"><div class="win2k-titlebar"><img src="/icons/logo.svg" width="16" height="16" alt="">
     <span class="win2k-titlebar-text">Notes</span><button type="button" class="win2k-titlebar-btn win2k-minimize" aria-label="Minimize"></button>
     <button type="button" class="win2k-titlebar-btn win2k-maximize" aria-label="Maximize"></button>
     <button type="button" class="win2k-titlebar-btn win2k-close" aria-label="Close"></button></div></div>
     <div class="win2k-taskbar" style="width: 200px"><div class="win2k-tasks">${'<button type="button" class="win2k-button win2k-task"><span>A</span></button>'.repeat(12)}</div></div>`,
  );
  await page.evaluate(() => document.documentElement.style.setProperty("--win2k-target", "30px"));
  const right = (sel: string) => page.locator(sel).evaluate((el) => el.getBoundingClientRect().right);
  expect(await right(".win2k-close")).toBeLessThanOrEqual(await right(".win2k-titlebar"));
  await page.locator(".win2k-tasks").evaluate((el) => el.scrollTo(1000, 0));
  expect(await right(".win2k-task:last-child")).toBeLessThanOrEqual((await right(".win2k-tasks")) + 0.5);
});

test("windows on a taskbar without a script share whole pixels", async ({ page }) => {
  await show(
    page,
    `<div class="win2k-taskbar" style="width: 503px"><div class="win2k-tasks">${'<button type="button" class="win2k-button win2k-task"><span>Notes</span></button>'.repeat(5)}</div></div>`,
  );
  const widths = await page
    .locator(".win2k-task")
    .evaluateAll((all) => all.map((el) => el.getBoundingClientRect().width));
  expect(new Set(widths).size).toBe(1);
  expect(widths[0]).toBe(Math.round(widths[0] ?? 0));
});

test("on touch screens, windows that do not fit get another row on the taskbar", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 760 });
  await visit(page, "/");
  await assume(page, "(hover: none), (pointer: coarse)");
  await page.locator("#welcome-close").click();
  const bar = page.locator(".win2k-taskbar");
  await page.locator('[data-open="notepad"]').first().dispatchEvent("click");
  await expect(bar).toHaveJSProperty("offsetHeight", 42);
  for (const id of ["components", "display", "tasks", "defrag", "mines", "trash", "calc", "paint", "charmap"]) {
    await page.locator(`[data-open="${id}"]`).first().dispatchEvent("click");
  }
  await expect(bar).toHaveJSProperty("offsetHeight", 81);
  const cut = await page.locator(".win2k-tasks").evaluate((tasks) => {
    const { right, bottom } = tasks.getBoundingClientRect();
    return [...tasks.children].filter((el) => {
      const box = el.getBoundingClientRect();
      return box.right > right || box.bottom > bottom;
    }).length;
  });
  expect(cut).toBe(0);
});

test("phones that also take a pen have touch targets in Firefox, which calls their pointer fine", async ({
  playwright,
  browserName,
}) => {
  test.skip(browserName !== "firefox", "the others report a coarse pointer");
  const browser = await playwright.firefox.launch({ firefoxUserPrefs: { "ui.primaryPointerCapabilities": 2 } });
  try {
    const page = await browser.newPage();
    await show(page, `<button class="win2k-button">OK</button>`);
    expect(
      await page.evaluate(() => [matchMedia("(pointer: fine)").matches, matchMedia("(hover: none)").matches]),
    ).toEqual([true, true]);
    await expect(page.locator("button")).toHaveJSProperty("offsetHeight", 36);
  } finally {
    await browser.close();
  }
});

test("fields have the text size of their labels, except on iOS, which zooms in below 16px", async ({ page }) => {
  await show(page, `${example("fields")}${example("ip")}`);
  const sizes = () =>
    page
      .locator(".win2k-edit:not([readonly]), .win2k-select, .win2k-ip > input")
      .evaluateAll((all) => [...new Set(all.map((el) => getComputedStyle(el).fontSize))]);
  await assume(page, "(hover: none), (pointer: coarse)");
  expect(await sizes()).toEqual(["11px"]);
  await assume(page, "(-webkit-touch-callout: none)");
  expect(await sizes()).toEqual(["16px"]);
});

test("a tooltip and the name of a file stay whole in a narrow place", async ({ page }) => {
  const body = `<div style="width: 150px"><button type="button" class="win2k-button">Show Desktop</button>
      <span class="win2k-tooltip" role="tooltip">Every window</span></div>
    <div class="win2k-listview" style="width: 60px"><table class="win2k-table"><tbody><tr>
      <td><img src="/icons/image.svg" alt=""><span class="win2k-listview-label">window.png</span></td></tr></tbody></table></div>`;
  await show(page, body);
  const tip = page.locator(".win2k-tooltip");
  expect(await tip.evaluate((el) => el.getClientRects().length)).toBe(1);
  await tip.evaluate((el) => el.setAttribute("hidden", ""));
  await expect(tip).toBeHidden();
  const [picture, name] = await page
    .locator(".win2k-table :is(img, span)")
    .evaluateAll((all) => all.map((el) => el.getBoundingClientRect()));
  expect(name?.left).toBeGreaterThanOrEqual(picture?.right as number);
  expect(name?.top).toBeLessThan(picture?.bottom as number);
});

test("Character Map has 16 columns beside the scroll bar of every browser", async ({ page }) => {
  await visit(page, "/");
  await page.locator('[data-open="charmap"]').first().dispatchEvent("click");
  const grid = page.locator("#charmap-grid");
  const columns = () => grid.evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(" ").length);
  await expect.poll(columns).toBe(16);
  const [box, last] = await grid.evaluate((el) => {
    const { left } = el.getBoundingClientRect();
    return [left + el.clientLeft + el.clientWidth, el.children[15]?.getBoundingClientRect().right ?? 0];
  });
  expect(Math.abs(box - last)).toBeLessThan(0.1);
});

test("native list boxes keep the scroll bar of other lists in Firefox on macOS", async ({
  page,
  browserName,
  headless,
}) => {
  test.skip(browserName === "firefox" && headless, "Playwright hides the scroll bars of a headless Firefox");
  await show(page, "<select multiple><option>One</option></select>", {
    css: ["native"],
    head: "<style>@layer own { select { scrollbar-width: thin; } }</style>",
  });
  await expect(page.locator("select")).toHaveCSS("scrollbar-width", "auto");
});

test("the thumb of a scroll bar in Firefox shows on white and on the face", async ({ page, browserName }) => {
  test.skip(browserName !== "firefox", "the others draw the one of the library");
  for (const look of ["", "win2k-accessible", "win2k-dark"]) {
    await show(page, `<div class="${look}"><div class="win2k-content">Text</div></div>`, { css: ["win2k", "dark"] });
    const ratios = await page.locator(".win2k-content").evaluate((el) => {
      const paint = document.createElement("canvas").getContext("2d") as CanvasRenderingContext2D;
      const light = (color: string) => {
        paint.fillStyle = color;
        paint.fillRect(0, 0, 1, 1);
        const [r, g, b] = [...paint.getImageData(0, 0, 1, 1).data].map((v) =>
          v <= 10 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4,
        ) as [number, number, number];
        return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05;
      };
      const style = getComputedStyle(el);
      const thumb = light(style.scrollbarColor.split(/(?<=\)) /)[0] as string);
      return ["--sys-window", "--sys-face"].map((name) => {
        const back = light(style.getPropertyValue(name));
        return Math.max(thumb, back) / Math.min(thumb, back);
      });
    });
    expect(Math.min(...ratios), look).toBeGreaterThan(2.5);
  }
});

test("the rows of a native list box look like those of a list", async ({ page, browserName }) => {
  test.skip(browserName === "webkit", "Safari draws its own rows");
  const list = `<ul class="win2k-listbox">
    <li class="win2k-listbox-item">One</li><li class="win2k-listbox-item" aria-selected="true">Two</li>
    <li class="win2k-listbox-item">Three</li></ul>`;
  const looks = (selector: string) =>
    page
      .locator(selector)
      .evaluateAll((all) =>
        all.map((el) => [el.getBoundingClientRect().height, getComputedStyle(el).webkitTextFillColor]),
      );
  for (const target of [0, 24, 36]) {
    for (const name of ["", 'class="win2k-listbox"']) {
      const select = `<select multiple ${name}><option>One</option><option selected>Two</option><option>Three</option></select>`;
      await show(page, list + select, {
        css: ["win2k", "native"],
        head: `<style>:root{--win2k-target:${target}px}</style>`,
      });
      await page.locator("select").focus();
      expect(await looks("option")).toEqual(await looks("li"));
      /* The browser's own color stays below this one. */
      await expect(page.locator("option:checked")).toHaveCSS(
        "background-image",
        /^linear-gradient\(rgb\(10, 36, 106\)/,
      );
    }
  }
});

test("a disabled native list box and its disabled rows are gray", async ({ page, browserName }) => {
  test.skip(browserName === "webkit", "Safari draws its own rows");
  const body = `<select multiple><option disabled>One</option></select>
    <select multiple disabled><option>One</option><option selected>Two</option></select>`;
  await show(page, body, { css: ["win2k", "native"] });
  await expect(page.locator("select").last()).toHaveCSS("opacity", "1");
  for (const row of await page.locator("option").all()) {
    await expect(row).toHaveCSS("color", "rgb(128, 128, 128)");
    await expect(row).toHaveCSS("-webkit-text-fill-color", "rgb(128, 128, 128)");
  }
});

test("what iOS does to its own controls does not show", async ({ page }) => {
  /* In a layer, these lose to the library as the browser's own do. */
  const own = `@layer own {
    input:is([type="radio"], [type="checkbox"]) { border-radius: 50%; }
    input[type="range"]::-webkit-slider-thumb { box-shadow: 0 6px 13px #0003; }
    input:disabled:not([type="radio"], [type="checkbox"]), textarea:disabled { opacity: 0.4; }
  }`;
  const body = examples.map((name) => example(name).replaceAll("<input", "<input disabled")).join("");
  await show(page, body, { head: `<style>${own}</style>` });
  const inputs = page.locator('input:not([type="file"])');
  expect(await inputs.count()).toBeGreaterThan(30);
  const changed = await inputs.evaluateAll((all) =>
    all.flatMap((el) => {
      const { borderTopLeftRadius: radius, opacity } = getComputedStyle(el);
      const { boxShadow } = getComputedStyle(el, "::-webkit-slider-thumb");
      const shadow =
        el.matches('[type="range"]') && CSS.supports("selector(::-webkit-slider-thumb)") ? boxShadow : "none";
      return radius === "0px" && opacity === "1" && /^(none)?$/.test(shadow)
        ? []
        : [[el.className, radius, opacity, shadow]];
    }),
  );
  expect(changed).toEqual([]);
});

for (const [target, width] of [
  [0, 21],
  [24, 24],
  [36, 36],
] as const) {
  test(`the parts of an IP address are ${width}px wide at a target of ${target}px`, async ({ page }) => {
    await show(page, example("ip"), { head: `<style>:root{--win2k-target:${target}px}</style>` });
    const widths = await page
      .locator(".win2k-ip > input")
      .evaluateAll((all) => all.map((el) => el.getBoundingClientRect().width));
    expect(widths).toEqual([width, width, width, width]);
  });
}

test("tiled windows cover the desktop", async ({ page }) => {
  await visit(page, "/");
  await page.locator("#welcome-close").click();
  for (const id of ["notepad", "trash"]) await page.locator(`[data-open="${id}"]`).first().dispatchEvent("click");
  await page.locator(".win2k-tray").click({ button: "right", position: { x: 3, y: 3 } });
  await page.getByRole("menuitem", { name: "Tile Windows Vertically" }).click();
  const size = (sel: string) => page.locator(sel).evaluate((el) => [el.clientWidth, el.clientHeight]);
  const [width = 0, height = 0] = await size("#desktop");
  for (const id of ["#notepad", "#trash"]) {
    await expect.poll(() => page.locator(id).evaluate((el) => (el as HTMLElement).offsetWidth)).toBe(width / 2);
    expect(await page.locator(id).evaluate((el) => (el as HTMLElement).offsetHeight)).toBe(height);
  }
});

test("the columns of the demo lists stay when their contents change", async ({ page }) => {
  await visit(page, "/");
  await page.locator('[data-open="trash"]').first().dispatchEvent("click");
  const widths = () => page.locator("#trash-list th").evaluateAll((all) => all.map((th) => th.clientWidth));
  const before = await widths();
  await page.locator("#empty-trash").click();
  await page.getByRole("button", { name: "Yes" }).click();
  await expect(page.locator("#trash-list tbody tr")).toHaveCount(0);
  expect(await widths()).toEqual(before);
});

test("a dividing line in a dialog is as wide as the fields", async ({ page }) => {
  await show(
    page,
    `<div class="win2k-dialog-body"><input class="win2k-edit" style="width: 100%">
     <hr class="win2k-separator"></div>
     <ul class="win2k-menu"><li><button type="button" class="win2k-menu-item">Cut</button></li>
     <li class="win2k-separator"></li></ul>`,
  );
  const sides = (sel: string) =>
    page.locator(sel).evaluate((el) => {
      const r = el.getBoundingClientRect();
      return [r.left, r.right];
    });
  expect(await sides("hr")).toEqual(await sides("input"));
  const [left = 0, right = 0] = await sides(".win2k-menu-item");
  expect(await sides("li.win2k-separator")).toEqual([left + 1, right - 1]);
});

test("a pressed menu title is sunken", async ({ page }) => {
  await show(
    page,
    '<ul class="win2k-menubar"><li><button type="button" class="win2k-menubar-item">File</button></li></ul>',
  );
  const title = page.locator(".win2k-menubar-item");
  const edges = () => title.evaluate((el) => getComputedStyle(el).backgroundImage);
  await title.hover();
  const raised = await edges();
  await page.mouse.down();
  const pressed = await edges();
  await title.evaluate((el) => el.setAttribute("aria-expanded", "true"));
  await page.mouse.up();
  expect(pressed).not.toBe(raised);
  expect(pressed).toBe(await edges());
});

test("lists of the font dialog and text areas show whole rows", async ({ page }) => {
  const list = `<div class="win2k-simple-combo"><input class="win2k-edit"><ul class="win2k-listbox">${'<li class="win2k-listbox-item">8</li>'.repeat(9)}</ul></div>`;
  for (const [mode, rows] of [
    ["win2k win2k-accurate", 6],
    ["win2k win2k-accessible", 4],
  ] as const) {
    await show(page, list, { mode });
    const shown = await page.locator("ul").evaluate((el) => {
      return el.clientHeight / (el.firstElementChild as HTMLElement).getBoundingClientRect().height;
    });
    expect(shown).toBeCloseTo(rows, 1);
  }
  await show(page, '<textarea class="win2k-edit" rows="3"></textarea>', { mode: "win2k win2k-accurate" });
  expect((await page.locator("textarea").boundingBox())?.height).toBe(45);
});

test("the buttons under a tip stay on the right when they wrap", async ({ page }) => {
  await show(page, example("tip").replaceAll('"icons/', '"/icons/'));
  for (const width of [420, 240]) {
    const gap = await page.locator(".win2k-tip-foot").evaluate((el, w) => {
      (el.closest(".win2k-window") as HTMLElement).style.width = `${w}px`;
      const buttons = el.querySelector(".win2k-buttons") as HTMLElement;
      return el.getBoundingClientRect().right - buttons.getBoundingClientRect().right;
    }, width);
    expect([width, Math.round(gap)]).toEqual([width, 0]);
  }
});

test("short code stays whole and reference tables fit at every width", async ({ page }) => {
  for (const path of ["/docs/classes/", "/docs/properties/", "/docs/modules/"]) {
    await visit(page, path);
    for (const width of [360, 509, 720, 841, 1000, 1280]) {
      await page.setViewportSize({ width, height: 700 });
      const { broken, wide } = await page.evaluate(() => ({
        broken: [...document.querySelectorAll("article :is(p, li, dd, td) > code.name")]
          .filter((code) => new Set([...code.getClientRects()].map((rect) => Math.round(rect.top))).size > 1)
          .map((code) => code.textContent),
        wide: [...document.querySelectorAll("article > .win2k-listview")]
          .filter((list) => list.scrollWidth > list.clientWidth + 1)
          .map((list) => list.getAttribute("aria-label")),
      }));
      expect({ path, width, broken, wide }).toEqual({ path, width, broken: [], wide: [] });
    }
  }
});

test("the contents fit beside their scroll bar, and a copy button keeps its width", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 500 });
  await visit(page, "/docs/buttons/");
  const free = await page.locator("#contents").evaluate((pane) => {
    const right = Math.max(...[...pane.querySelectorAll("li a")].map((el) => el.getBoundingClientRect().right));
    return pane.getBoundingClientRect().left + pane.clientLeft + pane.clientWidth - right;
  });
  expect(free).toBeGreaterThanOrEqual(0);
  const button = page.locator(".code-bar > .win2k-button").first();
  const width = await button.evaluate((el) => el.getBoundingClientRect().width);
  await button.evaluate((el) => {
    el.textContent = "Copied";
  });
  expect(await button.evaluate((el) => el.getBoundingClientRect().width)).toBe(width);
});

test("the boxes in the contents stand beside their titles on a narrow screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await visit(page, "/docs/buttons/#contents");
  for (const accessible of [false, true]) {
    const off = await page.locator("#contents summary").evaluateAll((all, on) => {
      document.documentElement.classList.toggle("win2k-accessible", on);
      return all.map((el) => {
        const box = getComputedStyle(el, "::before");
        const label = (el.querySelector(".win2k-tree-label") ?? el).getBoundingClientRect();
        const row = (el.parentElement as HTMLElement).getBoundingClientRect();
        return Math.abs(row.top + parseFloat(box.top) + 4 - (label.top + label.height / 2));
      });
    }, accessible);
    expect(Math.max(...off)).toBeLessThanOrEqual(1);
  }
});

test("the Icons page finds icons by name and category, shows both drawings, and offers the file", async ({ page }) => {
  await visit(page, "/docs/icons/");
  const shown = page.locator(".icons li:not([hidden]) a");
  const all = await shown.count();
  const count = page.locator("#icon-tools output");
  await expect(count).toContainText(`${all} icons`);
  await page.fill("#icon-find", "folder net");
  await expect(shown).toHaveCount(1);
  await expect(shown).toHaveAttribute("download", "folder-network.svg");
  await expect(count).toContainText("1 icon ");
  await expect(page.getByRole("heading", { name: "Printing" })).toBeHidden();
  await expect(shown.locator("img:visible")).toHaveCount(1);
  await page.selectOption("#icon-tools select", "both");
  await expect(shown.locator("img:visible")).toHaveCount(2);

  await page.fill("#icon-find", "drives network");
  await shown.first().focus();
  await page.keyboard.press("ArrowRight");
  await expect(shown.nth(1)).toBeFocused();

  await page.fill("#icon-find", "no such icon");
  await expect(shown).toHaveCount(0);
  await expect(count).toContainText("No matches");
  await page.fill("#icon-find", "");
  await expect(shown).toHaveCount(all);
});

test("a scroll bar does not narrow the code beside it", async ({ page }) => {
  await visit(page, "/docs/common-dialogs/");
  const blocks = await page.locator(".code > pre").evaluateAll((all) =>
    all.map((el) => ({
      long: el.scrollHeight > el.clientHeight,
      width: el.querySelector(".line")?.clientWidth,
      wide: el.scrollWidth > el.clientWidth,
    })),
  );
  expect(blocks.filter(({ wide }) => wide)).toEqual([]);
  expect(new Set(blocks.map(({ long }) => long)).size).toBe(2);
  expect(new Set(blocks.map(({ width }) => width)).size).toBe(1);
});

test("a printed page shows the whole code", async ({ page }) => {
  await page.emulateMedia({ media: "print" });
  await visit(page, "/docs/common-dialogs/");
  const hidden = await page
    .locator(".code > pre")
    .evaluateAll((all) => all.map((pre) => pre.scrollHeight - pre.clientHeight));
  expect(hidden.length).toBeGreaterThan(0);
  expect(Math.max(...hidden)).toBeLessThanOrEqual(1);
});

test("signatures on the Modules page keep their lines apart", async ({ page }) => {
  for (const width of [1000, 360]) {
    await page.setViewportSize({ width, height: 700 });
    await visit(page, "/docs/modules/");
    const steps = await page.locator(".functions dt code").evaluateAll((all) =>
      all.flatMap((code) => {
        const tops = [...code.querySelectorAll(".line")].map((line) => line.getBoundingClientRect().top);
        return tops.slice(1).map((top, i) => top - (tops[i] ?? 0));
      }),
    );
    expect(steps.length).toBeGreaterThan(0);
    expect(Math.min(...steps)).toBeGreaterThan(12);

    // A wrapped line never leaves its brace alone.
    const lone = await page.locator(".functions dt .line").evaluateAll((all) =>
      all
        .filter((line) => /\S \{\n$/.test(line.textContent ?? ""))
        .filter((line) => {
          const text = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
          const range = document.createRange();
          const tops: number[] = [];
          while (text.nextNode()) {
            const node = text.currentNode as Text;
            for (const { index } of node.data.matchAll(/\S/g)) {
              range.setStart(node, index);
              range.setEnd(node, index + 1);
              tops.push(range.getBoundingClientRect().top);
            }
          }
          return tops.filter((top) => Math.abs(top - (tops.at(-1) ?? 0)) < 5).length < 2;
        })
        .map((line) => line.textContent),
    );
    expect(lone).toEqual([]);
  }
});
