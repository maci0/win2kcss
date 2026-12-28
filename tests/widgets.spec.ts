/** Behavior tests for extended widgets: Details, transfer, permissions, What's This?, reorder, expandlist, media, thumbnails, personalized menus, tips, clock/tzmap, taskbar, and screen savers. */
import { expect, test } from "@playwright/test";
import { example, show, strict } from "./page.ts";

test("details toggle expands and collapses technical text and messageBox supports details", async ({ page }) => {
  await show(page, example("details").replaceAll('"icons/', '"/icons/'), { auto: true });
  const btn = page.locator("button[aria-controls='ex-details-panel']");
  const panel = page.locator("#ex-details-panel");
  await expect(panel).toBeVisible();
  await btn.click();
  await expect(panel).toBeHidden();
  await expect(btn).toHaveAttribute("aria-expanded", "false");
  await expect(btn).toHaveText("Details >>");
  await btn.click();
  await expect(panel).toBeVisible();
  await expect(btn).toHaveAttribute("aria-expanded", "true");
  await expect(btn).toHaveText("<< Details");

  const opened = await page.evaluate(async () => {
    const { messageBox } = await import(`${location.origin}/js/index.js`);
    const promise = messageBox({ title: "Oops", text: "Failed", icon: "error", details: "Stack trace line 1" });
    const more = document.querySelector("dialog.win2k-msgbox button[aria-controls]") as HTMLButtonElement;
    const before = more.getAttribute("aria-expanded");
    more.click();
    const after = more.getAttribute("aria-expanded");
    const text = (document.querySelector("dialog.win2k-msgbox .win2k-details textarea") as HTMLTextAreaElement).value;
    (document.querySelector("dialog.win2k-msgbox .win2k-default") as HTMLButtonElement).click();
    const result = await promise;
    return { before, after, text, result };
  });
  expect(opened).toEqual({ before: "false", after: "true", text: "Stack trace line 1", result: "OK" });
});

test("dual list transfer moves and reorders items and updates disabled buttons", async ({ page }) => {
  await show(page, example("transfer").replaceAll('"icons/', '"/icons/'), { auto: true });
  const avail = page.locator("#ex-tr-avail [role=option]");
  const curr = page.locator("#ex-tr-curr [role=option]");
  await expect(avail).toHaveCount(3);
  await expect(curr).toHaveCount(2);
  await expect(page.locator('[data-transfer="up"]')).toBeDisabled();
  await expect(page.locator('[data-transfer="down"]')).toBeEnabled();

  await page.locator('[data-transfer="add"]').click();
  await expect(avail).toHaveCount(2);
  await expect(curr).toHaveCount(3);
  await expect(curr.last()).toContainText("Cut");
  await expect(page.locator('[data-transfer="up"]')).toBeEnabled();
  await expect(page.locator('[data-transfer="down"]')).toBeDisabled();

  await page.locator('[data-transfer="up"]').click();
  await expect(curr.nth(1)).toContainText("Cut");

  await page.locator('[data-transfer="remove"]').click();
  await expect(avail).toHaveCount(3);
  await expect(curr).toHaveCount(2);
});

test("permission grid keeps Allow and Deny mutually exclusive per row", async ({ page }) => {
  await show(page, example("perms"), { auto: true });
  const allowFull = page.getByLabel("Allow Full Control");
  const denyFull = page.getByLabel("Deny Full Control");
  await allowFull.check();
  await expect(allowFull).toBeChecked();
  await expect(denyFull).not.toBeChecked();
  await denyFull.check();
  await expect(denyFull).toBeChecked();
  await expect(allowFull).not.toBeChecked();
  // Inherited disabled row stays locked.
  await expect(page.getByLabel("Allow Read and Execute")).toBeDisabled();
});

test("What's This? help shows control help text without activating the control", async ({ page }) => {
  await show(page, example("whatsthis"), { auto: true });
  const helpBtn = page.locator(".win2k-help");
  const firstCb = page.locator('input[type="checkbox"]').first();
  await expect(firstCb).toBeChecked();

  await helpBtn.click();
  await expect(helpBtn).toHaveAttribute("aria-pressed", "true");
  await page.locator("label").first().click();

  await expect(helpBtn).toHaveAttribute("aria-pressed", "false");
  await expect(firstCb).toBeChecked(); // Click was intercepted.
  const popup = page.locator(".win2k-whatsthis");
  await expect(popup).toBeVisible();
  await expect(popup).toContainText("Shows hidden and system files");

  await page.keyboard.press("Escape");
  await expect(popup).toBeHidden();
});

test("movable columns and toolbar bands reorder cleanly", async ({ page }) => {
  const html = `${example("rebar").replaceAll('"icons/', '"/icons/')}
    <table class="win2k-table" data-reorder>
      <thead><tr><th>Name</th><th>Type</th><th>Size</th></tr></thead>
      <tbody><tr><td>a.txt</td><td>Text</td><td>1 KB</td></tr></tbody>
    </table>`;
  await show(page, html, { auto: true });

  // Reorder rebar bands via keyboard Alt+ArrowRight on first gripper.
  const grippers = page.locator(".win2k-rebar .win2k-gripper");
  await grippers.first().focus();
  await page.keyboard.press("Alt+ArrowRight");
  await expect(page.locator(".win2k-rebar > .win2k-toolbar").first()).toHaveAttribute("aria-label", "Address");

  // Reorder columns by dragging first header past the third.
  const firstTh = page.locator("thead th").nth(0);
  const thirdTh = page.locator("thead th").nth(2);
  const b1 = await firstTh.boundingBox();
  const b3 = await thirdTh.boundingBox();
  if (!b1 || !b3) throw new Error("missing headers");
  await page.mouse.move(b1.x + b1.width / 2, b1.y + b1.height / 2);
  await page.mouse.down();
  await page.mouse.move(b3.x + b3.width - 2, b3.y + b3.height / 2, { steps: 6 });
  await page.mouse.up();
  await expect(page.locator("thead th").nth(2)).toHaveText("Name");
  await expect(page.locator("tbody td").nth(2)).toHaveText("a.txt");
});

test("sortable table with data-reorder sorts on click and reorders without sorting on drag", async ({ page }) => {
  const html = `<table class="win2k-table" data-reorder style="width: 360px">
    <thead>
      <tr>
        <th scope="col" aria-sort="ascending"><button type="button">Stage</button></th>
        <th scope="col"><button type="button">Name</button></th>
        <th scope="col"><button type="button">Size</button></th>
      </tr>
    </thead>
    <tbody>
      <tr><th scope="row">1</th><td>Alpha</td><td>10</td></tr>
      <tr><th scope="row">2</th><td>Beta</td><td>2</td></tr>
      <tr><th scope="row">3</th><td>Gamma</td><td>30</td></tr>
    </tbody>
  </table>`;
  await show(page, html, { auto: true });

  // Plain click on a header button sorts rows instead of being swallowed by pointer capture.
  const firstBtn = page.locator("thead th").nth(0).locator("button");
  await firstBtn.click();
  await expect(page.locator("thead th").nth(0)).toHaveAttribute("aria-sort", "descending");
  await expect(page.locator("tbody tr").first().locator("th")).toHaveText("3");

  // Dragging a sortable header reorders columns without firing a sort click on release.
  const b0 = await firstBtn.boundingBox();
  const b2 = await page.locator("thead th").nth(2).boundingBox();
  if (!b0 || !b2) throw new Error("missing headers");
  await page.mouse.move(b0.x + b0.width / 2, b0.y + b0.height / 2);
  await page.mouse.down();
  await page.mouse.move(b2.x + b2.width - 2, b2.y + b2.height / 2, { steps: 6 });
  await page.mouse.up();
  await expect(page.locator("thead th").nth(2)).toHaveText("Stage");
  await expect(page.locator("thead th").nth(2)).toHaveAttribute("aria-sort", "descending");
  await expect(page.locator("tbody tr").first().locator("th")).toHaveText("3");

  // Cancelling a drag with Escape keeps order and suppresses the eventual release click.
  const movedBtn = page.locator("thead th").nth(2).locator("button");
  const bm = await movedBtn.boundingBox();
  const bLeft = await page.locator("thead th").nth(0).boundingBox();
  if (!bm || !bLeft) throw new Error("missing headers after reorder");
  await page.mouse.move(bm.x + bm.width / 2, bm.y + bm.height / 2);
  await page.mouse.down();
  await page.mouse.move(bLeft.x + 4, bLeft.y + bLeft.height / 2, { steps: 6 });
  await page.keyboard.press("Escape");
  await page.mouse.up();
  await expect(page.locator("thead th").nth(2)).toHaveText("Stage");
  await expect(page.locator("thead th").nth(2)).toHaveAttribute("aria-sort", "descending");

  // Clicking the moved header button afterwards sorts by its new column position.
  await movedBtn.click();
  await expect(page.locator("thead th").nth(2)).toHaveAttribute("aria-sort", "ascending");
  await expect(page.locator("tbody tr").first().locator("th")).toHaveText("1");
});

test("mmc pane header truncates wrapped titles with ellipsis without shrinking its icon", async ({ page }) => {
  const html = `<div class="win2k-mmc-pane" style="width: 140px">
    <div class="win2k-mmc-head">
      <img src="/icons/admin-tools.svg" width="16" height="16" alt="">
      <span>Very long management console pane title that overflows</span>
    </div>
  </div>`;
  await show(page, html);
  const head = page.locator(".win2k-mmc-head");
  const img = head.locator("img");
  const label = head.locator("span");
  expect((await img.boundingBox())?.width).toBe(16);
  const metrics = await label.evaluate((el) => ({
    overflow: getComputedStyle(el).overflow,
    textOverflow: getComputedStyle(el).textOverflow,
    fits:
      el.clientWidth < el.scrollWidth &&
      el.getBoundingClientRect().right <= (el.parentElement?.getBoundingClientRect().right ?? 0),
  }));
  expect(metrics).toEqual({ overflow: "hidden", textOverflow: "ellipsis", fits: true });
});

test("expanding list rows switch selection on click and arrow keys", async ({ page }) => {
  await show(page, example("expandlist").replaceAll('"icons/', '"/icons/'), { auto: true });
  const items = page.locator(".win2k-expandlist-item");
  await expect(items.nth(0)).toHaveAttribute("aria-selected", "true");
  await expect(items.nth(1).locator(".win2k-expandlist-body")).toBeHidden();

  await items.nth(1).locator(".win2k-expandlist-head").click();
  await expect(items.nth(1)).toHaveAttribute("aria-selected", "true");
  await expect(items.nth(1).locator(".win2k-expandlist-body")).toBeVisible();
  await expect(items.nth(0).locator(".win2k-expandlist-body")).toBeHidden();

  await items.nth(1).locator(".win2k-expandlist-head").press("ArrowUp");
  await expect(items.nth(0)).toHaveAttribute("aria-selected", "true");
});

test("the volume of a media bar stays beside its button when the bar wraps", async ({ page }) => {
  await show(page, example("media").replaceAll('"icons/', '"/icons/'));
  const rows = new Set<number>();
  for (let width = 220; width <= 480; width += 10) {
    const [button, volume, height, over] = await page.locator(".win2k-media").evaluate((el, w) => {
      Object.assign((el as HTMLElement).style, { width: `${w}px`, maxWidth: "none", boxSizing: "border-box" });
      const middle = (n: string) => {
        const { top, bottom, left, right } = (el.querySelector(n) as Element).getBoundingClientRect();
        return { y: (top + bottom) / 2, left, right };
      };
      const [a, b, box] = [middle('[data-media="mute"]'), middle(".win2k-media-volume"), el.getBoundingClientRect()];
      return [a, b, Math.round(box.height), b.right > box.right] as const;
    }, width);
    rows.add(height);
    expect([width, Math.abs(button.y - volume.y) < 2, volume.left - button.right, over]).toEqual([
      width,
      true,
      4,
      false,
    ]);
  }
  expect(rows.size).toBeGreaterThan(1);
});

test("media bar toggles mute and updates volume and time", async ({ page }) => {
  await show(page, example("media").replaceAll('"icons/', '"/icons/'), { auto: true });
  const mute = page.locator('[data-media="mute"]');
  const vol = page.locator('[data-media="volume"]');
  const time = page.locator(".win2k-media-time");
  await expect(time).toHaveText("00:00 / 00:00");
  await mute.click();
  await expect(mute).toHaveAttribute("aria-pressed", "true");
  await mute.click();
  await expect(mute).toHaveAttribute("aria-pressed", "false");
  await vol.fill("40");
  await expect(page.locator("audio")).toHaveJSProperty("volume", 0.4);
  await vol.fill("0");
  await expect(mute).toHaveAttribute("aria-pressed", "true");
});

test("thumbnail grid updates selection and fires win2k:change", async ({ page }) => {
  await show(page, example("thumbs").replaceAll('"icons/', '"/icons/'), { auto: true });
  await page.evaluate(() => {
    const win = window as unknown as { changed: number };
    win.changed = 0;
    document.querySelector(".win2k-thumbs")?.addEventListener("win2k:change", () => win.changed++);
  });
  const thumbs = page.locator(".win2k-thumb");
  await expect(thumbs.nth(0)).toHaveAttribute("aria-selected", "true");
  await thumbs.nth(1).click();
  await expect(thumbs.nth(1)).toHaveAttribute("aria-selected", "true");
  await expect(thumbs.nth(0)).toHaveAttribute("aria-selected", "false");
  expect(await page.evaluate(() => (window as unknown as { changed: number }).changed)).toBe(1);
});

test("personalized menu hides rare items until the chevron is clicked, stays open on arrow keys, and resets on close", async ({
  page,
}) => {
  const html = `<button type="button" class="win2k-button win2k-start" aria-haspopup="menu" aria-expanded="false">Start</button>
    <ul class="win2k-menu" role="menu">
      <li role="none"><button type="button" class="win2k-menu-item" role="menuitem">Notepad</button></li>
      <li role="none"><button type="button" class="win2k-menu-item" role="menuitem" data-rare>Calculator</button></li>
      <li role="none"><button type="button" class="win2k-menu-item win2k-menu-more" role="menuitem" aria-label="More"></button></li>
    </ul>`;
  await show(page, html, { auto: true });
  await page.locator(".win2k-start").click();
  const rare = page.locator("[data-rare]");
  const more = page.locator(".win2k-menu-more");
  await expect(rare).toBeHidden();
  await expect(more).toBeVisible();
  await more.click();
  await expect(rare).toBeVisible();
  await expect(more).toBeHidden();
  await page.keyboard.press("ArrowUp");
  await expect(rare).toBeVisible();
  await page.keyboard.press("Escape");
  await page.locator(".win2k-start").click();
  await expect(rare).toBeHidden();
});

test("Tip of the Day cycles through tips", async ({ page }) => {
  await show(page, example("tip").replaceAll('"icons/', '"/icons/'));
  await page.evaluate(async () => {
    const { tipOfTheDay } = await import(`${location.origin}/js/index.js`);
    tipOfTheDay(document.querySelector("#ex-tip") as HTMLElement, ["First tip", "Second tip"]);
  });
  await expect(page.locator(".win2k-tip-text > p")).toHaveText("First tip");
  await page.locator('[data-tip="next"]').click();
  await expect(page.locator(".win2k-tip-text > p")).toHaveText("Second tip");
  await page.locator('[data-tip="next"]').click();
  await expect(page.locator(".win2k-tip-text > p")).toHaveText("First tip");
});

test("analog clock and time zone map render and respond to keyboard", async ({ page }) => {
  await show(page, example("clock-tz"), { auto: true });
  await expect(page.locator(".win2k-analog polygon")).toHaveCount(2);
  const tz = page.locator(".win2k-tzmap");
  await tz.focus();
  const initial = Number(await tz.getAttribute("aria-valuenow"));
  await page.keyboard.press(initial < 12 ? "ArrowRight" : "ArrowLeft");
  const updated = Number(await tz.getAttribute("aria-valuenow"));
  expect(updated).toBe(initial < 12 ? initial + 1 : initial - 1);
});

test("taskbar supports multi-row resize and auto-hide", async ({ page }) => {
  await show(page, example("taskbar").replaceAll('"icons/', '"/icons/'));
  const result = await page.evaluate(async () => {
    const { taskbar } = await import(`${location.origin}/js/index.js`);
    const bar = document.querySelector(".win2k-taskbar") as HTMLElement;
    const ac = new AbortController();
    const ctrl = taskbar(bar, { signal: ac.signal });
    ctrl.setRows(2);
    const rows = bar.dataset.rows;
    const hasHandle = bar.querySelector(".win2k-taskbar-handle") !== null;
    ctrl.setAutoHide(true);
    const hasAuto = bar.hasAttribute("data-autohide");
    ac.abort();
    const handleAfterAbort = bar.querySelector(".win2k-taskbar-handle") !== null;
    return { rows, hasHandle, hasAuto, handleAfterAbort };
  });
  expect(result).toEqual({ rows: "2", hasHandle: true, hasAuto: true, handleAfterAbort: false });
});

test("a taskbar row follows the pointer with touch targets", async ({ page }) => {
  await show(page, example("taskbar").replaceAll('"icons/', '"/icons/'));
  await page.evaluate(async () => {
    document.documentElement.style.setProperty("--win2k-target", "36px");
    const { taskbar } = await import(`${location.origin}/js/index.js`);
    const bar = document.querySelector(".win2k-taskbar") as HTMLElement;
    bar.style.marginTop = "200px";
    bar.addEventListener("win2k:resize", (event) => {
      bar.title = String((event as CustomEvent<{ height: number }>).detail.height);
    });
    taskbar(bar);
  });
  const bar = page.locator(".win2k-taskbar");
  const box = await bar.boundingBox();
  if (!box) throw new Error("no taskbar");
  await page.mouse.move(box.x + 100, box.y);
  await page.mouse.down();
  await page.mouse.move(box.x + 100, box.y - 39, { steps: 3 });
  await page.mouse.up();
  await expect(bar).toHaveAttribute("data-rows", "2");
  await expect(bar).toHaveAttribute("title", String(await bar.evaluate((el) => (el as HTMLElement).offsetHeight)));
});

test("screen saver draws on canvas and opens/closes fullscreen preview", async ({ page }) => {
  await show(page, example("screensaver"), { csp: strict });
  const drew = await page.evaluate(async () => {
    const { screenSaver } = await import(`${location.origin}/js/index.js`);
    const canvas = document.querySelector("#ex-saver") as HTMLCanvasElement;
    const hasLit = () => {
      const ctx = canvas.getContext("2d");
      const pixels = ctx ? ctx.getImageData(0, 0, canvas.width, canvas.height).data : new Uint8ClampedArray();
      return pixels.some((v, i) => i % 4 !== 3 && v > 0);
    };
    const ctrl = screenSaver(canvas, { kind: "pipes" });
    const pipesLit = hasLit();
    ctrl.setKind("marquee");
    ctrl.setText("Win2k");
    const marqueeLit = hasLit();
    ctrl.setKind("starfield");
    const starfieldLit = hasLit();
    ctrl.preview();
    return { pipesLit, marqueeLit, starfieldLit, hasOverlay: document.querySelector(".win2k-screensaver") !== null };
  });
  expect(drew).toEqual({ pipesLit: true, marqueeLit: true, starfieldLit: true, hasOverlay: true });
  await expect
    .poll(async () => {
      await page.keyboard.press("Escape");
      return page.locator(".win2k-screensaver").count();
    })
    .toBe(0);
});

test("horizontal splitter preserves aria-orientation and resizes pane height", async ({ page }) => {
  await show(
    page,
    `<div class="win2k-panes" style="flex-direction:column;height:300px;width:200px">
      <div id="top" style="height:100px">Top</div>
      <div class="win2k-splitter" aria-orientation="horizontal"></div>
      <div style="flex:1">Bottom</div>
    </div>`,
    { auto: true },
  );
  const bar = page.locator(".win2k-splitter");
  await expect(bar).toHaveAttribute("aria-orientation", "horizontal");
  await bar.focus();
  await page.keyboard.press("ArrowDown");
  expect(await page.locator("#top").evaluate((el) => Math.round(el.getBoundingClientRect().height))).toBe(110);
});

test("the starfield fills the picture, and no saver shows the desktop", async ({ page }) => {
  await show(page, example("screensaver"), { csp: strict });
  const lit = await page.evaluate(async () => {
    const { screenSaver } = await import(`${location.origin}/js/index.js`);
    const canvas = document.querySelector("#ex-saver") as HTMLCanvasElement;
    const read = () => {
      const { data } = (canvas.getContext("2d") as CanvasRenderingContext2D).getImageData(
        0,
        0,
        canvas.width,
        canvas.height,
      );
      const half = data.length / 2;
      const bright = (part: Uint8ClampedArray) => part.filter((value, i) => i % 4 === 0 && value > 100).length;
      return { top: bright(data.subarray(0, half)), bottom: bright(data.subarray(half)), solid: data[3] };
    };
    const ctrl = screenSaver(canvas, { kind: "starfield" });
    const stars = read();
    ctrl.setKind("none");
    return { stars, none: read() };
  });
  expect(lit.stars.top).toBeGreaterThan(15);
  expect(lit.stars.bottom).toBeGreaterThan(15);
  expect(lit.none).toEqual({ top: 0, bottom: 0, solid: 0 });
  const back = (selector: string) =>
    page.locator(selector).evaluate((el) => getComputedStyle(el).getPropertyValue("background-color"));
  expect(await back("#ex-saver")).toBe("rgb(58, 110, 165)");
});

test("a double click in a list, tree or header selects no text", async ({ page }) => {
  const plain = (name: string) => example(name).replaceAll('"icons/', '"/icons/');
  await show(page, ["listbox", "tree", "sortable"].map(plain).join(""), { auto: true });
  for (const target of [".win2k-listbox-item", ".win2k-tree-label", ".win2k-listview tbody td:last-child", "th"]) {
    await page
      .locator(target)
      .first()
      .dblclick({ position: { x: 12, y: 8 } });
    expect([target, await page.evaluate(() => getSelection()?.toString())]).toEqual([target, ""]);
  }
});

test("dialogs and panes fit a phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const name of ["filedlg", "fontdlg", "find", "print", "pagesetup", "wizard", "signin", "logon", "infopane"]) {
    await show(page, example(name).replaceAll('"icons/', '"/icons/'), {
      head: '<meta name="viewport" content="width=device-width">',
    });
    const over = await page.evaluate(() => {
      const wide = [...document.querySelectorAll("body *")].filter(
        (el) => el.checkVisibility() && !el.closest("svg") && el.getBoundingClientRect().right > innerWidth + 0.5,
      );
      return wide.map((el) => el.className || el.tagName);
    });
    expect([name, over]).toEqual([name, []]);
  }
});

test("a crowded taskbar keeps one row: icons only, and quick launch wraps out of sight", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 200 });
  const icon = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg'/>";
  const tool = `<button class="win2k-tool"><img src="${icon}" alt="" width="16" height="16"></button>`;
  const task = `<button class="win2k-button win2k-task"><img src="${icon}" alt=""><span>Notepad</span></button>`;
  const bar = (
    tasks: number,
  ) => `<div class="win2k-taskbar"><button class="win2k-button win2k-start"><b>Start</b></button>
<div class="win2k-quick-launch">${tool.repeat(8)}</div><div class="win2k-tasks">${task.repeat(tasks)}</div>
<div class="win2k-tray"><span class="win2k-clock">12:00 PM</span></div></div>`;
  await show(page, bar(4));
  const boxes = await page.evaluate(() => {
    const rect = (selector: string) => (document.querySelector(selector) as HTMLElement).getBoundingClientRect();
    const launch = rect(".win2k-quick-launch");
    return {
      bar: rect(".win2k-taskbar").height,
      right: rect(".win2k-tray").right,
      tasks: rect(".win2k-tasks").width,
      cut: launch.bottom <= rect(".win2k-taskbar").bottom,
    };
  });
  expect(boxes.bar).toBe(28);
  expect(boxes.right).toBeLessThanOrEqual(320);
  expect(boxes.tasks).toBeGreaterThanOrEqual(51);
  expect(boxes.cut).toBe(true);
  await expect(page.locator(".win2k-task > span").first()).toBeHidden();
  await expect(page.locator(".win2k-task > img").first()).toBeVisible();
  await page.setViewportSize({ width: 900, height: 200 });
  await expect(page.locator(".win2k-task > span").first()).toBeVisible();
});

test("split button arrow auto-wires its sibling menu anchored under .win2k-split", async ({ page }) => {
  await show(
    page,
    `<div class="win2k-buttons" style="justify-content:flex-start;margin:40px">
      <span class="win2k-split">
        <button type="button" class="win2k-button">Download</button>
        <button type="button" class="win2k-button win2k-split-arrow" aria-haspopup="menu" aria-expanded="false" aria-label="More downloads"></button>
        <ul class="win2k-menu" role="menu">
          <li role="none"><button type="button" class="win2k-menu-item" role="menuitem">Source (.tar.gz)</button></li>
          <li role="none"><button type="button" class="win2k-menu-item" role="menuitem">Source (.zip)</button></li>
        </ul>
      </span>
    </div>`,
    { auto: true },
  );
  const split = page.locator(".win2k-split");
  const arrow = page.locator(".win2k-split-arrow");
  const menu = page.locator(".win2k-menu");
  await expect(menu).toBeHidden();
  await arrow.click();
  await expect(arrow).toHaveAttribute("aria-expanded", "true");
  await expect(menu).toBeVisible();
  const [splitBox, menuBox] = [await split.boundingBox(), await menu.boundingBox()];
  if (!splitBox || !menuBox) throw new Error("missing split or menu bounds");
  expect(Math.abs(menuBox.x - splitBox.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(menuBox.y - (splitBox.y + splitBox.height))).toBeLessThanOrEqual(1);
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(arrow).toHaveAttribute("aria-expanded", "false");
});

test("expandList works with disclosure aria-expanded markup without injecting aria-selected", async ({ page }) => {
  await show(
    page,
    `<ul class="win2k-expandlist" aria-label="Tools" style="max-width:320px">
      <li class="win2k-expandlist-item">
        <button type="button" class="win2k-expandlist-head" aria-expanded="true"><span>First</span></button>
        <div class="win2k-expandlist-body"><p>Body one</p></div>
      </li>
      <li class="win2k-expandlist-item">
        <button type="button" class="win2k-expandlist-head" aria-expanded="false"><span>Second</span></button>
        <div class="win2k-expandlist-body"><p>Body two</p></div>
      </li>
    </ul>`,
    { auto: true },
  );
  const items = page.locator(".win2k-expandlist-item");
  await expect(items.nth(0)).not.toHaveAttribute("aria-selected");
  await expect(items.nth(0).locator(".win2k-expandlist-body")).toBeVisible();
  await expect(items.nth(1).locator(".win2k-expandlist-body")).toBeHidden();

  await items.nth(1).locator(".win2k-expandlist-head").click();
  await expect(items.nth(1)).not.toHaveAttribute("aria-selected");
  await expect(items.nth(1).locator(".win2k-expandlist-head")).toHaveAttribute("aria-expanded", "true");
  await expect(items.nth(1).locator(".win2k-expandlist-body")).toBeVisible();
  await expect(items.nth(0).locator(".win2k-expandlist-body")).toBeHidden();

  await items.nth(1).locator(".win2k-expandlist-head").press("ArrowUp");
  await expect(items.nth(0).locator(".win2k-expandlist-head")).toHaveAttribute("aria-expanded", "true");
  await expect(items.nth(0).locator(".win2k-expandlist-body")).toBeVisible();
});
