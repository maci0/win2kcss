/** Rubber band, icon drags, balloon, Alt+Tab window, volume control, gauge and graph. */
import { expect, type Page, test } from "@playwright/test";
import { colors, example, show, strict } from "./page.ts";

const plain = (html: string) => html.replace(/ style="[^"]*"/g, "").replaceAll('"icons/', '"/icons/');
const read = <T>(page: Page, name: string) =>
  page.evaluate((key) => (window as unknown as Record<string, T>)[key], name);
const middle = async (page: Page, selector: string) => {
  const box = await page.locator(selector).boundingBox();
  if (!box) throw new Error(`no ${selector}`);
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

test.describe("desktop icons", () => {
  const names = ["Computer", "Trash", "Documents", "Network", "Notes"];
  test.beforeEach(async ({ page }) => {
    const icons = names.map(
      (name) =>
        `<button type="button" class="win2k-icon" id="${name}"><img src="/icons/file.svg" alt=""><span class="win2k-icon-label">${name}</span></button>`,
    );
    await show(
      page,
      `<div class="win2k-desktop" id="desk"><div class="win2k-icons" role="group" aria-label="Desktop">${icons.join("")}</div></div>`,
      { csp: strict },
    );
    await page.evaluate(async () => {
      const { icons, arrange } = await import(`${location.origin}/js/index.js`);
      const desk = document.querySelector("#desk") as HTMLElement;
      Object.assign(desk.style, { width: "400px", height: "310px" });
      const root = desk.firstElementChild as HTMLElement;
      const log: unknown[] = [];
      icons(root);
      const shell = arrange(root);
      root.addEventListener("win2k:change", (event) => {
        log.push((event as CustomEvent).detail.items.map((item: HTMLElement) => item.id).join());
      });
      root.addEventListener("win2k:activate", () => log.push("activate"));
      Object.assign(window, { shell, log, root });
    });
  });
  const pressed = (page: Page) =>
    page.locator('.win2k-icon[aria-pressed="true"]').evaluateAll((all) => all.map((el) => el.id));
  /** Column and row of each icon. */
  const cells = (page: Page) =>
    page.locator(".win2k-icon").evaluateAll((all) =>
      Object.fromEntries(
        all.map((el) => {
          const [a, b] = [el.getBoundingClientRect(), (el.parentElement as Element).getBoundingClientRect()];
          return [el.id, `${Math.round((a.left - b.left) / 75)},${Math.round((a.top - b.top) / 75)}`];
        }),
      ),
    );
  const drag = async (page: Page, from: string, dx: number, dy: number) => {
    const { x, y } = await middle(page, from);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + dx, y + dy, { steps: 4 });
  };

  test("a rubber band selects what it touches", async ({ page }) => {
    const { x, y } = await middle(page, "#desk");
    await page.mouse.move(x, y + 40);
    await page.mouse.down();
    await page.mouse.move(20, 100, { steps: 4 });
    await expect(page.locator(".win2k-rubber-band")).toBeVisible();
    await page.mouse.up();
    await expect(page.locator(".win2k-rubber-band")).toHaveCount(0);
    expect(await pressed(page)).toEqual(["Trash", "Documents"]);
    await page.mouse.click(x, y);
    expect(await pressed(page)).toEqual([]);
  });

  test("rubber-band drag caches icon rects and skips redundant aria-pressed writes", async ({ page }) => {
    const { x, y } = await middle(page, "#desk");
    await page.mouse.move(x, y + 40);
    await page.mouse.down();
    // Spy on icon rects and aria-pressed writes after pointerdown.
    await page.evaluate(() => {
      const root = document.querySelector("#desk .win2k-icons") as HTMLElement;
      let rectReads = 0;
      let ariaMutations = 0;
      for (const icon of root.querySelectorAll<HTMLElement>(".win2k-icon")) {
        const orig = icon.getBoundingClientRect.bind(icon);
        icon.getBoundingClientRect = () => {
          rectReads++;
          return orig();
        };
      }
      const mo = new MutationObserver((list) => {
        ariaMutations += list.length;
      });
      mo.observe(root, { subtree: true, attributes: true, attributeFilter: ["aria-pressed"] });
      Object.assign(window, {
        dragStats: () => {
          ariaMutations += mo.takeRecords().length;
          return { rectReads, ariaMutations };
        },
      });
    });
    await page.mouse.move(20, 100, { steps: 20 });
    await page.mouse.up();
    const stats = await page.evaluate(() =>
      (window as unknown as { dragStats(): { rectReads: number; ariaMutations: number } }).dragStats(),
    );
    expect(stats.rectReads).toBe(0);
    // Each selected icon mutates aria-pressed once, not 20 * 5 times.
    expect(stats.ariaMutations).toBeLessThanOrEqual(names.length);
    expect(await pressed(page)).toEqual(["Trash", "Documents"]);
  });

  test("Escape during a rubber band brings the selection back", async ({ page }) => {
    await page.click("#Computer");
    const { x, y } = await middle(page, "#desk");
    await page.mouse.move(x, y + 40);
    await page.mouse.down();
    await page.mouse.move(20, 100, { steps: 4 });
    await page.keyboard.press("Escape");
    expect(await pressed(page)).toEqual(["Computer"]);
    await page.mouse.up();
    expect(await pressed(page)).toEqual(["Computer"]);
  });

  test("Ctrl and a click, Ctrl+A and arrow keys", async ({ page }) => {
    await page.click("#Computer");
    await page.click("#Trash", { modifiers: ["Control"] });
    expect(await pressed(page)).toEqual(["Computer", "Trash"]);
    await page.click("#Trash", { modifiers: ["Control"] });
    expect(await pressed(page)).toEqual(["Computer"]);
    // It has the focus, and is not painted as selected.
    const label = page.locator("#Trash .win2k-icon-label");
    await expect(page.locator("#Trash")).toBeFocused();
    await expect(label).toHaveCSS("background-color", "rgb(58, 110, 165)");
    await page.keyboard.press("Control+a");
    expect((await pressed(page)).length).toBe(5);
    await page.keyboard.press("ArrowUp");
    await expect(page.locator("#Computer")).toBeFocused();
    await page.click("#Computer");
    expect(await pressed(page)).toEqual(["Computer"]);
    await page.keyboard.press("ArrowDown");
    expect(await pressed(page)).toEqual(["Trash"]);
    expect(await read<unknown[]>(page, "log")).not.toContain("activate");
  });

  test("a drag moves the selected icons to free cells and leaves the rest", async ({ page }) => {
    const before = await cells(page);
    expect(before).toEqual({ Computer: "0,0", Trash: "0,1", Documents: "0,2", Network: "0,3", Notes: "1,0" });
    await page.click("#Computer");
    await page.click("#Trash", { modifiers: ["Control"] });
    await drag(page, "#Computer", 155, 80);
    await expect(page.locator(".win2k-icon-ghost")).toHaveCount(2);
    await page.mouse.up();
    await expect(page.locator(".win2k-icon-ghost")).toHaveCount(0);
    expect(await cells(page)).toEqual({ ...before, Computer: "2,1", Trash: "2,2" });
    expect(await pressed(page)).toEqual(["Computer", "Trash"]);
    // An occupied cell sends it back.
    await page.mouse.click(350, 280);
    await drag(page, "#Notes", -75, 150);
    await page.mouse.up();
    expect((await cells(page)).Notes).toBe("1,0");
    // Too small for its cell: it flows, and returns with the room.
    await page.evaluate(() => {
      (document.querySelector("#desk") as HTMLElement).style.width = "150px";
    });
    await expect.poll(async () => Number((await cells(page)).Computer?.split(",")[0])).toBeLessThan(2);
    await page.evaluate(() => {
      (document.querySelector("#desk") as HTMLElement).style.width = "400px";
    });
    await expect.poll(async () => (await cells(page)).Computer).toBe("2,1");
    await page.evaluate(() => (window as unknown as { shell: { arrange(): void } }).shell.arrange());
    expect(await cells(page)).toEqual(before);
  });

  test("Escape and a prevented drop leave everything in place", async ({ page }) => {
    const before = await cells(page);
    await drag(page, "#Notes", 100, 100);
    await page.keyboard.press("Escape");
    await expect(page.locator(".win2k-icon-ghost")).toHaveCount(0);
    await page.mouse.up();
    expect(await cells(page)).toEqual(before);
    await page.evaluate(() => {
      document.addEventListener("win2k:move", (event) => {
        const { items, target } = (event as CustomEvent).detail;
        Object.assign(window, { dropped: `${items.map((item: HTMLElement) => item.id)} on ${target?.id}` });
        event.preventDefault();
      });
    });
    await drag(page, "#Notes", -75, 75);
    await page.mouse.up();
    expect(await read(page, "dropped")).toBe("Notes on Trash");
    expect(await cells(page)).toEqual(before);
  });

  test("arranging by name orders the page as well", async ({ page }) => {
    await page.evaluate(() => {
      const { shell } = window as unknown as {
        shell: { arrange(by: (a: HTMLElement, b: HTMLElement) => number): void };
      };
      shell.arrange((a, b) => a.id.localeCompare(b.id));
    });
    expect(Object.keys(await cells(page))).toEqual([...names].sort());
    expect(await cells(page)).toMatchObject({ Computer: "0,0", Documents: "0,1", Trash: "1,0" });
  });
});

test.describe("balloon", () => {
  const start = async (page: Page, timeout: number) => {
    await show(page, '<button id="tray">Tray</button>', { csp: strict });
    await page.evaluate(async (timeout) => {
      const { balloon } = await import(`${location.origin}/js/balloon.js`);
      const anchor = document.querySelector("#tray") as HTMLElement;
      Object.assign(anchor.style, { position: "fixed", right: "60px", bottom: "4px", width: "20px" });
      const log: string[] = [];
      for (const verb of ["activate", "close"]) anchor.addEventListener(`win2k:${verb}`, () => log.push(verb));
      balloon(anchor, { title: "Connected", text: "3 programs <b>run</b>.", timeout });
      Object.assign(window, { log });
    }, timeout);
  };
  const el = (page: Page) => page.locator(".win2k-balloon");

  test("stands over its anchor inside the page and says its text", async ({ page }) => {
    await start(page, 0);
    await expect(page.getByRole("status")).toHaveText("Connected3 programs <b>run</b>.");
    const [box, anchor, view] = [
      await el(page).boundingBox(),
      await page.locator("#tray").boundingBox(),
      page.viewportSize(),
    ];
    if (!box || !anchor || !view) throw new Error("not shown");
    expect(box.y + box.height).toBeLessThan(anchor.y);
    expect(box.x + box.width).toBeLessThanOrEqual(view.width);
    expect(box.x < anchor.x && box.x + box.width > anchor.x + 10).toBe(true);
    await expect(page.locator("#tray")).not.toBeFocused();
    await page.getByRole("button", { name: "Close" }).click();
    await expect(el(page)).toHaveCount(0);
    expect(await read(page, "log")).toEqual(["close"]);
  });

  test("a click on it activates, and it leaves by itself unless the pointer is on it", async ({ page }) => {
    await start(page, 0);
    await page.getByText("Connected").click();
    expect(await read(page, "log")).toEqual(["activate", "close"]);
    await page.clock.install();
    await start(page, 5000);
    await page.getByText("Connected").hover();
    await page.clock.runFor(9000);
    await expect(el(page)).toBeVisible();
    await page.mouse.move(5, 5);
    await page.clock.runFor(5100);
    await expect(el(page)).toHaveCount(0);
  });
});

test("the switcher steps through the windows and opens one", async ({ page }) => {
  const win = (id: string) =>
    `<section class="win2k-window" id="${id}" data-icon="/icons/file.svg"><div class="win2k-titlebar"><h2 class="win2k-titlebar-text">${id}</h2></div></section>`;
  await show(page, `<div class="win2k-desktop" id="desk">${["One", "Two", "Three"].map(win).join("")}</div>`, {
    csp: strict,
  });
  await page.evaluate(async () => {
    const { desktop, switcher } = await import(`${location.origin}/js/index.js`);
    const root = document.querySelector("#desk") as HTMLElement;
    root.style.height = "300px";
    const shell = desktop(root);
    switcher(shell);
    Object.assign(window, { shell });
  });
  const name = page.locator(".win2k-switcher-name");
  await page.keyboard.down("Control");
  await page.keyboard.press("Backquote");
  await expect(name).toHaveText("Two");
  await page.keyboard.press("Backquote");
  await expect(name).toHaveText("One");
  await expect(page.locator(".win2k-switcher-icons > *").nth(2)).toHaveAttribute("aria-current", "true");
  await page.keyboard.press("Shift+Backquote");
  await expect(name).toHaveText("Two");
  await page.keyboard.up("Control");
  await expect(page.locator(".win2k-switcher")).toHaveCount(0);
  await expect(page.locator("#Two")).not.toHaveClass(/win2k-inactive/);
  await page.keyboard.down("Control");
  await page.keyboard.press("Backquote");
  await expect(name).toHaveText("Three");
  await page.keyboard.press("Escape");
  await page.keyboard.up("Control");
  await expect(page.locator("#Two")).not.toHaveClass(/win2k-inactive/);
  // It offers minimized windows, and not closed ones.
  await page.evaluate(() => {
    const { shell } = window as unknown as { shell: { close(w: unknown): void; minimize(w: unknown): void } };
    shell.close(document.querySelector("#Three"));
    shell.minimize(document.querySelector("#One"));
  });
  await page.keyboard.down("Control");
  await page.keyboard.press("Backquote");
  await expect(page.locator(".win2k-switcher-icons > *")).toHaveCount(2);
  await expect(name).toHaveText("One");
  await page.keyboard.up("Control");
  await expect(page.locator("#One")).toBeVisible();
});

test("the volume control opens, tells its state and closes", async ({ page }) => {
  await show(page, `<p id="outside">Outside</p>${plain(example("volume"))}`, { csp: strict });
  await page.evaluate(async () => {
    const { volume } = await import(`${location.origin}/js/volume.js`);
    const flyout = document.querySelector("#ex-volume") as HTMLElement;
    Object.assign(flyout.style, { bottom: "auto", top: "80px", right: "auto", left: "100px" });
    const log: unknown[] = [];
    flyout.addEventListener("win2k:change", (event) => log.push((event as CustomEvent).detail));
    Object.assign(window, { log, control: volume(document.querySelector('[aria-controls="ex-volume"]'), flyout) });
  });
  const button = page.getByRole("button", { name: "Volume" });
  const track = page.locator("#ex-volume input[type=range]");
  await expect(track).toBeHidden();
  await button.click();
  await expect(button).toHaveAttribute("aria-expanded", "true");
  await expect(track).toBeFocused();
  await expect(track).toHaveAttribute("aria-valuetext", "70%");
  await page.keyboard.press("ArrowUp");
  await page.getByLabel("Mute").check();
  await expect(track).toHaveAttribute("aria-valuetext", "Muted");
  expect(await read(page, "log")).toEqual([
    { volume: 0.71, muted: false },
    { volume: 0.71, muted: true },
  ]);
  await page.keyboard.press("Escape");
  await expect(track).toBeHidden();
  await expect(button).toBeFocused();
  await button.click();
  await page.locator("#outside").click();
  await expect(track).toBeHidden();
  await page.evaluate(() =>
    (window as unknown as { control: { set(next: object): void } }).control.set({ volume: 0.2, muted: false }),
  );
  await expect(track).toHaveAttribute("aria-valuetext", "20%");
});

test("a gauge lights whole segments, and at least one above zero", async ({ page }) => {
  const levels = [0, 3, 32, 55, 100];
  const gauge = (value: number, height = 62) =>
    `<div class="win2k-gauge" style="height:${height}px"><meter value="${value}" max="100"></meter>${value}%</div>`;
  const all = levels.map((value) => gauge(value)).join("");
  await show(page, `<div style="display: flex; gap: 8px">${all}${gauge(100, 124)}</div>`);
  const lit: number[] = [];
  for (const meter of await page.locator("meter").all()) {
    const box = await meter.boundingBox();
    if (!box) throw new Error("no meter");
    // The left column, and the right one.
    const columns = [4, 28].map(async (x) => {
      const rows = await colors(page, {
        x: Math.round(box.x) + x,
        y: Math.round(box.y),
        width: 1,
        height: Math.round(box.height),
      });
      return rows.filter(([color], i) => color === "0,255,0" && rows[i - 1]?.[0] !== color).length;
    });
    const [left = -1, right] = await Promise.all(columns);
    expect(left).toBe(right);
    lit.push(left);
  }
  expect(lit).toEqual([0, 1, 3, 5, 10, 30]); // 92px hold 30 of 3px
});

test("a graph pushes its values and its grid to the left", async ({ page }) => {
  await show(page, plain(example("performance")), { csp: strict });
  const box = page.locator(".win2k-graph");
  const lines = () => page.locator("polyline").evaluateAll((all) => all.map((line) => line.getAttribute("points")));
  const push = (...values: number[][]) =>
    page.evaluate((all) => {
      const { graph } = window as unknown as { graph: { push(...next: number[]): void } };
      for (const next of all) graph.push(...next);
    }, values);
  const drawn = await lines();
  await page.evaluate(async () => {
    const { graph } = await import(`${location.origin}/js/graph.js`);
    const [root, stop] = [document.querySelector(".win2k-graph") as HTMLElement, new AbortController()];
    root.style.width = "24px";
    Object.assign(window, { stop, graph: graph(root, { max: 50, signal: stop.signal }) });
  });
  expect(await lines()).toEqual(drawn);

  await push([10, 50], [Number.NaN, 90], [20, -1]);
  expect(await lines()).toEqual(["-4,40 -2,50 0,30", "-4,0 -2,0 0,50"]);
  await expect(page.locator("svg")).toHaveAttribute("viewBox", "-19.5 0 20 50");
  expect(await box.evaluate((el) => el.style.getPropertyValue("--_shift"))).toBe("6px");

  // Only what fits, and more of it once there is room.
  await push(...Array.from({ length: 30 }, () => [25, 25]));
  const points = async () => (await lines())[0]?.split(" ").length;
  expect(await points()).toBe(11);
  await box.evaluate((el) => {
    el.style.width = "44px";
  });
  await expect.poll(points).toBe(21);
  await page.evaluate(() => (window as unknown as { stop: AbortController }).stop.abort());
  await box.evaluate(async (el) => {
    el.style.width = "64px";
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  });
  expect(await points()).toBe(21);
});

test("a graph draws 0 and its maximum at full strength", async ({ page }) => {
  await show(
    page,
    `<div class="win2k-graph" style="width: 40px"><svg viewBox="0 0 36 100" preserveAspectRatio="none">
     <polyline stroke="#ff0" points="0,0 40,0" /><polyline points="0,100 40,100" /></svg></div>`,
  );
  const box = await page.locator(".win2k-graph").boundingBox();
  if (!box) throw new Error("no graph");
  const column = (await colors(page, { x: box.x + 7, y: box.y + 2, width: 1, height: box.height - 4 })).flat();
  expect([column[0], column.at(-1)]).toEqual(["255,255,0", "0,255,0"]);
});

test("--win2k-graph-grid exposes the 12px grid token and honors --win2k-graph-grid-color", async ({ page }) => {
  await show(
    page,
    `<div id="default" style="width:24px;height:24px;background:var(--win2k-graph-grid),#000"></div>
     <div id="custom" class="win2k" style="--win2k-graph-grid-color:#004400;width:24px;height:24px;background:var(--win2k-graph-grid),#000"></div>`,
  );
  const check = async (id: string, gridColor: string) => {
    const box = await page.locator(id).boundingBox();
    if (!box) throw new Error(`no ${id}`);
    const [x, y] = [Math.round(box.x), Math.round(box.y)];
    const hLine = (await colors(page, { x, y: y + 11, width: 12, height: 1 })).flat();
    expect(hLine.length).toBe(12);
    expect(hLine.every((c) => c === gridColor)).toBe(true);
    const vLine = (await colors(page, { x: x + 11, y, width: 1, height: 12 })).flat();
    expect(vLine.length).toBe(12);
    expect(vLine.every((c) => c === gridColor)).toBe(true);
    const interior = (await colors(page, { x: x + 5, y: y + 5, width: 1, height: 1 })).flat();
    expect(interior).toEqual(["0,0,0"]);
  };
  await check("#default", "0,128,64");
  await check("#custom", "0,68,0");
});
