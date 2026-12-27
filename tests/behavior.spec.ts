/** The modules, driven the way a person would, on the documented examples. */
import { extname } from "node:path";
import { expect, type Locator, test } from "@playwright/test";
import { example, origin, show, strict } from "./page.ts";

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
          return { parent, moved: at.map((left) => Math.round(((left - x) / width) * 100) / 100) };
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
  await show(page, '<button data-tooltip="Copies the text">Copy</button><button>Other</button>', auto);
  const tip = page.getByRole("tooltip");
  await page.keyboard.press("Tab");
  await expect(tip).toHaveText("Copies the text");
  await expect(page.getByRole("button", { name: "Copy" })).toHaveAccessibleDescription("Copies the text");
  await page.keyboard.press("Escape");
  await expect(tip).toBeHidden();
  await page.getByRole("button", { name: "Copy" }).hover();
  await expect(tip).toBeVisible();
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
  const siteRoot = new URL("../_site", import.meta.url).pathname;
  const mime: Record<string, string> = {
    ".css": "text/css",
    ".js": "text/javascript",
    ".svg": "image/svg+xml",
    ".html": "text/html",
  };
  await page.route("**/*", (route) => {
    const { pathname, origin: from } = new URL(route.request().url());
    if (from !== origin) return route.abort();
    const rel = pathname === "/" ? "/index.html" : pathname;
    return route.fulfill({ path: `${siteRoot}${rel}`, contentType: mime[extname(rel)] });
  });
  await page.goto(`${origin}/`);
  await expect(page.locator("#welcome")).toBeVisible();
  // Hidden programs defer DOM build until opened.
  await expect(page.locator("#charmap-grid button")).toHaveCount(0);
  await expect(page.locator("#mines-field button")).toHaveCount(0);
  // Opening Mines builds its 9x9 grid on demand.
  await page.locator('.win2k-icons [data-open="mines"]').dblclick();
  await expect(page.locator("#mines")).toBeVisible();
  await expect(page.locator("#mines-field button")).toHaveCount(81);

  // Task Manager Performance keeps a stable layout from open through live ticks.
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
