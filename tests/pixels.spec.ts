/** Exact pixels, compared with what DrawEdge, DrawFrameControl and comctl32 5.81 paint. */
import { readFileSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import { colors, pixels, show } from "./page.ts";

const at = (x: number, y: number, size: string) => `position:absolute;left:${x}px;top:${y}px;${size}`;
const accurate = { mode: "win2k win2k-accurate", head: "<style>body{margin:0;background:var(--sys-face)}</style>" };
const dark = { css: ["win2k", "dark"], mode: "win2k win2k-dark", head: accurate.head };

/** The first and last four pixels of the box in each direction. */
async function corners(page: Page, width: number, height: number) {
  const map = await pixels(page, { x: 10, y: 10, width, height });
  return [...map.slice(0, 3), ...map.slice(-3)].map((row) => `${row.slice(0, 3)} ${row.slice(-3)}`);
}

const edges: Record<string, string[]> = {
  raised: ["WWW WWD", "W.. .sD", "W.. .sD", "W.. .sD", "Wss ssD", "DDD DDD"],
  pressed: ["DDD DDW", "Dss s.W", "Ds. ..W", "Ds. ..W", "D.. ..W", "WWW WWW"],
  frame: ["... ..D", ".WW WsD", ".W. .sD", ".W. .sD", ".ss ssD", "DDD DDD"],
  sunken: ["sss ssW", "sDD D.W", "sD. ..W", "sD. ..W", "s.. ..W", "WWW WWW"],
  etched: ["sss ssW", "sWW WsW", "sW. .sW", "sW. .sW", "sss ssW", "WWW WWW"],
};

for (const [name, map] of Object.entries(edges)) {
  test(`edge ${name}`, async ({ page }) => {
    const style = `${at(10, 10, "width:40px;height:20px")};box-sizing:border-box;border:var(--win2k-edge) solid transparent;background:var(--win2k-${name}),var(--sys-face)`;
    await show(page, `<div style="${style}"></div>`, accurate);
    expect(await corners(page, 40, 20)).toEqual(map);
  });
}

test("edge lines stay one device pixel at any zoom", async ({ page }) => {
  await show(
    page,
    `<button class="win2k-button" style="${at(10, 10, "width:40px;height:20px;min-width:0")}"></button>`,
    accurate,
  );
  const scale = await page.evaluate(() => devicePixelRatio);
  const map = await pixels(page, { x: 8, y: 14, width: 44, height: 2 });
  const row = (map[0] ?? "").replace(/^\.+|\.+$/g, "");
  expect(row.startsWith("W.")).toBe(true);
  expect(row.endsWith(".sD")).toBe(true);
  expect(row.length).toBe(40 * scale);
});

test("frames and lines have no blended pixels at any zoom", async ({ page }) => {
  const parts = [
    `<fieldset class="win2k-groupbox" style="${at(8, 8, "width:41px;height:23px")}"></fieldset>`,
    `<input class="win2k-edit" style="${at(63, 9, "width:45px")}">`,
    `<input type="checkbox" class="win2k-checkbox" style="${at(121, 11, "")}">`,
    `<div class="win2k-statusbar" style="${at(9, 43, "width:47px")}"><span class="win2k-statusbar-pane"></span></div>`,
    `<hr class="win2k-separator" style="${at(65, 51, "width:43px;margin:0")}">`,
    `<span class="win2k-gripper" style="${at(121, 43, "height:19px")}"></span>`,
    `<input type="range" class="win2k-trackbar" style="${at(9, 73, "width:99px")}">`,
    `<progress class="win2k-progress" value="1" style="${at(9, 107, "width:97px")}"></progress>`,
    `<input type="checkbox" class="win2k-switch" checked style="${at(112, 73, "")}">`,
  ];
  await show(page, parts.join(""), accurate);
  const map = await pixels(page, { x: 0, y: 0, width: 144, height: 128 });
  expect(map.filter((row) => row.includes("?"))).toEqual([]);
});

test("the line of an access key runs through its descender", async ({ page }) => {
  await show(page, `<u style="${at(10, 10, "color:#000;line-height:16px")}">g</u>`, accurate);
  const width = await page.locator("u").evaluate((el) => Math.floor(el.getBoundingClientRect().width));
  const map = await pixels(page, { x: 10, y: 10, width, height: 20 });
  expect(map.some((row) => /^K+$/.test(row))).toBe(true);
});

test("the monitor and the strip of a partition have no blended lines at any zoom", async ({ page }) => {
  await show(
    page,
    `<div style="${at(10.4, 10, "")}"><div class="win2k-monitor"><div class="win2k-monitor-bezel"><div class="win2k-monitor-screen"></div></div></div></div>
     <ul class="win2k-partitions" style="${at(220, 10, "width:80px")}"><li class="win2k-partition" data-kind="unallocated"></li></ul>`,
    accurate,
  );
  const across = (await pixels(page, { x: 6, y: 60, width: 192, height: 1 }))[0]?.replace(/^\.+|\.+$/g, "") ?? "";
  expect(across).toMatch(/^W\.+[^.].*[^.]\.+sD$/);
  const down = (await pixels(page, { x: 250, y: 10, width: 1, height: 65 })).map((row) => row[0]).join("");
  expect(down).toMatch(/^K+W+K$/);
});

test("default button", async ({ page }) => {
  await show(page, `<button class="win2k-button win2k-default" style="${at(10, 10, "")}"></button>`, accurate);
  expect(await corners(page, 75, 23)).toEqual(["KKK KKK", "KWW WDK", "KW. sDK", "KWs sDK", "KDD DDK", "KKK KKK"]);
});

test("check box", async ({ page }) => {
  await show(page, `<input type="checkbox" class="win2k-checkbox" checked style="${at(10, 10, "")}">`, accurate);
  expect(await pixels(page, { x: 10, y: 10, width: 13, height: 13 })).toEqual([
    "ssssssssssssW",
    "sDDDDDDDDDD.W",
    "sDWWWWWWWWW.W",
    "sDWWWWWWWKW.W",
    "sDWWWWWWKKW.W",
    "sDWKWWWKKKW.W",
    "sDWKKWKKKWW.W",
    "sDWKKKKKWWW.W",
    "sDWWKKKWWWW.W",
    "sDWWWKWWWWW.W",
    "sDWWWWWWWWW.W",
    "s...........W",
    "WWWWWWWWWWWWW",
  ]);
});

/* DrawFrameControl has a face pixel where the third row says WW. */
test("radio button", async ({ page }) => {
  await show(page, `<input type="radio" class="win2k-radio" checked style="${at(9, 10, "")}">`, accurate);
  expect(await pixels(page, { x: 10, y: 10, width: 12, height: 12 })).toEqual([
    "....ssss....",
    "..ssDDDDss..",
    ".ssDWWWWDWW.",
    ".sDWWWWWW.W.",
    "sDWWWKKWWW.W",
    "sDWWKKKKWW.W",
    "sDWWKKKKWW.W",
    "sDWWWKKWWW.W",
    ".sDWWWWWW.W.",
    ".WW.WWWW.WW.",
    "..WW....WW..",
    "....WWWW....",
  ]);
});

test("close button", async ({ page }) => {
  await show(page, `<button class="win2k-titlebar-btn win2k-close" style="${at(10, 10, "")}"></button>`, accurate);
  expect(await pixels(page, { x: 10, y: 10, width: 16, height: 14 })).toEqual([
    "WWWWWWWWWWWWWWWD",
    "W.............sD",
    "W.............sD",
    "W...KK....KK..sD",
    "W....KK..KK...sD",
    "W.....KKKK....sD",
    "W......KK.....sD",
    "W.....KKKK....sD",
    "W....KK..KK...sD",
    "W...KK....KK..sD",
    "W.............sD",
    "W.............sD",
    "WssssssssssssssD",
    "DDDDDDDDDDDDDDDD",
  ]);
});

test("spinner", async ({ page }) => {
  await show(
    page,
    `<span class="win2k-spinner" style="${at(10, 10, "width:40px")}"><input class="win2k-edit"><button class="win2k-spin-up"></button><button class="win2k-spin-down"></button></span>`,
    accurate,
  );
  expect(await pixels(page, { x: 30, y: 10, width: 20, height: 21 })).toEqual([
    "sssssssssssssssssssW",
    "DDDDDDDDDDDDDDDDDD.W",
    "WWW..............D.W",
    "WWW.WWWWWWWWWWWWsD.W",
    "WWW.W....K......sD.W",
    "WWW.W...KKK.....sD.W",
    "WWW.W..KKKKK....sD.W",
    "WWW.W...........sD.W",
    "WWW.sssssssssssssD.W",
    "WWWDDDDDDDDDDDDDDD.W",
    "WWWWWWWWWWWWWWWWWW.W",
    "WWW..............D.W",
    "WWW.WWWWWWWWWWWWsD.W",
    "WWW.W..KKKKK....sD.W",
    "WWW.W...KKK.....sD.W",
    "WWW.W....K......sD.W",
    "WWW.W...........sD.W",
    "WWW.sssssssssssssD.W",
    "WWWDDDDDDDDDDDDDDD.W",
    "...................W",
    "WWWWWWWWWWWWWWWWWWWW",
  ]);
});

test("disabled controls are etched", async ({ page }) => {
  await show(
    page,
    `<span class="win2k-spinner" style="${at(10, 10, "width:40px")}"><input class="win2k-edit" disabled><button class="win2k-spin-up" disabled></button><button class="win2k-spin-down" disabled></button></span>
<select class="win2k-select" disabled style="${at(10, 40, "width:80px")}"><option></option></select>
<button class="win2k-titlebar-btn win2k-maximize" disabled style="${at(10, 70, "")}"></button>
<input class="win2k-edit" list="none" disabled style="${at(10, 100, "width:40px")}">`,
    accurate,
  );
  expect(await pixels(page, { x: 10, y: 110, width: 4, height: 1 })).toEqual(["sD.."]);
  expect(await pixels(page, { x: 30, y: 21, width: 18, height: 7 })).toEqual([
    ".................D",
    "....WWWWWWWWWWWWsD",
    "....W..sssss....sD",
    "....W...sssWW...sD",
    "....W....sWW....sD",
    "....W.....W.....sD",
    "....sssssssssssssD",
  ]);
  expect(await pixels(page, { x: 76, y: 48, width: 8, height: 5 })).toEqual([
    "sssssss.",
    ".sssssWW",
    "..sssWW.",
    "...sWW..",
    "....W...",
  ]);
  expect(await pixels(page, { x: 13, y: 72, width: 10, height: 10 })).toEqual([
    "sssssssss.",
    "sssssssssW",
    "sWWWWWWWsW",
    ...Array(5).fill("sW......sW"),
    "sssssssssW",
    ".WWWWWWWWW",
  ]);
});

test("sort arrows are etched outlines", async ({ page }) => {
  const header = (y: number, sort: string) =>
    `<div class="win2k-header" style="${at(10, y, "width:80px")}"><div class="win2k-header-item" aria-sort="${sort}"><button></button></div></div>`;
  await show(page, header(10, "ascending") + header(40, "descending"), accurate);
  expect(await pixels(page, { x: 24, y: 16, width: 8, height: 7 })).toEqual([
    "...sW...",
    "..s..W..",
    "..s..W..",
    ".s....W.",
    ".s....W.",
    "s......W",
    "WWWWWWWW",
  ]);
  expect(await pixels(page, { x: 24, y: 46, width: 8, height: 7 })).toEqual([
    "ssssssss",
    "s......W",
    ".s....W.",
    ".s....W.",
    "..s..W..",
    "..s..W..",
    "...sW...",
  ]);
});

const xp = { mode: "win2k win2k-accurate win2k-xp", css: ["win2k", "xp"], head: accurate.head };

test("Windows XP sorts with a flat triangle and tints the column", async ({ page }) => {
  await show(
    page,
    `<div class="win2k-listview" style="${at(10, 10, "width:100px;height:80px")}"><table class="win2k-table" style="table-layout:fixed">
<tr><th style="width:50px" aria-sort="ascending"><button></button></th><th aria-sort="none"></th></tr></table></div>`,
    xp,
  );
  expect(await pixels(page, { x: 26, y: 18, width: 9, height: 6 })).toEqual([
    ".........",
    "....s....",
    "...sss...",
    "..sssss..",
    ".sssssss.",
    ".........",
  ]);
  const [row = []] = await colors(page, { x: 12, y: 80, width: 90, height: 1 });
  const tint = Number(row[0]?.split(",")[0]);
  expect(Math.abs(tint - 0xf7)).toBeLessThanOrEqual(1);
  expect(row.at(-1)).toBe("255,255,255");
  expect(await page.locator(".win2k-listview").evaluate((el) => el.scrollHeight - el.clientHeight)).toBe(0);
});

test("taskbar buttons of Windows 2000 and Windows XP", async ({ page }) => {
  const icon = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg"/>'.replaceAll('"', "'");
  const bar = `<div class="win2k-taskbar" style="${at(0, 0, "width:300px")}"><button class="win2k-button win2k-start"><img src="${icon}" alt=""><b>S</b></button><hr class="win2k-separator">
<button class="win2k-button win2k-task" aria-pressed="true"><img src="${icon}" alt=""><span>T</span></button></div>`;
  const offsets = (button: string) =>
    page.locator(button).evaluate((el) => {
      const [image, text] = [...el.children].map((child) => child.getBoundingClientRect()) as [DOMRect, DOMRect];
      return [image.left - el.getBoundingClientRect().left, text.left - image.right];
    });
  const pressed = async () => {
    const box = await page.locator(".win2k-task").boundingBox();
    return pixels(page, { x: box?.x ?? 0, y: box?.y ?? 0, width: 4, height: 4 });
  };
  await show(page, bar, accurate);
  expect(await offsets(".win2k-start")).toEqual([4, 1]);
  expect(await offsets(".win2k-task")).toEqual([5, 1]);
  expect((await pressed()).slice(0, 3)).toEqual(["DDDD", "Dsss", "DsWW"]);
  await show(page, bar, xp);
  expect(await offsets(".win2k-start")).toEqual([2, 1]);
  expect(await offsets(".win2k-task")).toEqual([5, 3]);
  expect((await pressed())[2]).toMatch(/^Ds(\.W|W\.)$/);
  await expect(page.locator(".win2k-separator")).toBeHidden();
});

test("focus and pressing keep the size of taskbar buttons", async ({ page }) => {
  await show(
    page,
    `<div class="win2k-taskbar" style="${at(0, 0, "width:300px")}"><button class="win2k-button win2k-start"><b>Start</b></button><button class="win2k-button win2k-task"><span>Files</span></button></div>`,
    accurate,
  );
  for (const button of [page.locator(".win2k-start"), page.locator(".win2k-task")]) {
    const state = () =>
      button.evaluate((el) => {
        const box = el.getBoundingClientRect();
        return [box.width, (el.firstElementChild?.getBoundingClientRect().left ?? 0) - box.left];
      });
    const [width = 0, left = 0] = await state();
    await button.focus();
    expect(await state()).toEqual([width, left]);
    await button.hover();
    await page.mouse.down();
    expect(await state()).toEqual([width, left + 1]);
    await page.mouse.up();
  }
});

test("tool buttons in a tray keep taskbar height and target size", async ({ page }) => {
  const bar = `<div class="win2k-taskbar" style="${at(0, 0, "width:300px")}"><button class="win2k-button win2k-start">Start</button><div class="win2k-tray"><span>OK</span><button class="win2k-tool">Stop</button></div></div>`;
  for (const [mode, expected] of [
    ["win2k win2k-accurate", 22],
    ["win2k win2k-accessible", 24],
  ] as const) {
    await show(page, bar, { ...accurate, mode });
    const heights = await page.evaluate(() => {
      const start = document.querySelector(".win2k-start") as HTMLElement;
      const tray = document.querySelector(".win2k-tray") as HTMLElement;
      const tool = document.querySelector(".win2k-tray > .win2k-tool") as HTMLElement;
      return {
        start: start.getBoundingClientRect().height,
        tray: tray.getBoundingClientRect().height,
        hit: Number.parseFloat(getComputedStyle(tool, "::before").height),
      };
    });
    expect(heights.start).toBe(expected);
    expect(heights.tray).toBe(expected);
    expect(heights.hit).toBeGreaterThanOrEqual(expected - 0.01);
  }
});

test("tool buttons of Windows 2000 and Windows XP", async ({ page }) => {
  const icon = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg'/>";
  const bar = `<div class="win2k-toolbar"><button class="win2k-tool"><img src="${icon}" alt="Up"></button><button class="win2k-tool"><img src="${icon}" alt=""><span>Back</span></button></div>`;
  const spaces = () =>
    page.locator(".win2k-tool").evaluateAll((tools) =>
      tools.map((tool) => {
        const box = tool.getBoundingClientRect();
        const parts = [...tool.children].map((child) => child.getBoundingClientRect());
        return [...parts, { left: box.right }].map(
          (part, i) => Math.round((part.left - (parts[i - 1]?.right ?? box.left)) * 10) / 10,
        );
      }),
    );
  await show(page, bar, accurate);
  expect(await spaces()).toEqual([
    [3, 4],
    [3, 2, 9],
  ]);
  await show(page, bar, xp);
  expect(await spaces()).toEqual([
    [3, 4],
    [3, 4, 9],
  ]);
});

test("icons of disabled buttons and menu items are embossed, and faded in Windows XP", async ({ page }) => {
  const icon = `<img alt="" src="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='16' height='16'><path fill='%23800000' d='M0 0h8v16H0z'/><path fill='%23ffffc0' d='M8 0h8v16H8z'/></svg>">`;
  const buttons = ["win2k-tool", "win2k-button", "win2k-menu-item"].map(
    (name, i) => `<button disabled class="${name}" style="${at(10, 10 + 40 * i, "width:80px")}">${icon}</button>`,
  );
  /* The red of the dark and the light half, in steps of 8. */
  const halves = async (i: number) => {
    const box = await page.locator("img").nth(i).boundingBox();
    const [row] = await colors(page, {
      x: Math.round(box?.x ?? 0),
      y: Math.round(box?.y ?? 0) + 8,
      width: 16,
      height: 1,
    });
    return [row?.[3], row?.[12]].map((color) => Math.round(Number(color?.split(",")[0]) / 8));
  };
  await show(page, buttons.join(""), accurate);
  for (const i of buttons.keys()) expect(await halves(i)).toEqual([16, 32]);
  await show(page, buttons.join(""), xp);
  for (const i of buttons.keys()) expect((await halves(i))[1]).toBeLessThan(31);
});

test("trackbar thumb points at the ticks", async ({ page }) => {
  await show(
    page,
    `<input type="range" value="0" class="win2k-trackbar win2k-trackbar-ticks" style="${at(10, 10, "width:111px")}">`,
    accurate,
  );
  const map = await pixels(page, { x: 10, y: 10, width: 11, height: 32 });
  const top = map.findIndex((row) => row.startsWith("WWWWWWWWWWD"));
  expect(map.slice(top, top + 21).map((row, i) => (i > 15 ? row : row[0] + row.slice(8)))).toEqual([
    "WWWD",
    ...Array(15).fill("W.sD"),
    ".W......sD.",
    "..W....sD..",
    "...W..sD...",
    "....WsD....",
    ".....D.....",
  ]);
});

test("tree", async ({ page }) => {
  await show(
    page,
    `<ul class="win2k-tree" style="${at(10, 10, "width:80px;height:50px")}"><li><details><summary class="win2k-tree-label"></summary></details></li><li><span class="win2k-tree-label"></span></li></ul>`,
    accurate,
  );
  const map = await pixels(page, { x: 12, y: 12, width: 20, height: 26 });
  expect(map.slice(4, 13)).toEqual([
    "WWWWWsssssssssWWWWWW",
    "WWWWWsWWWWWWWsWWWWWW",
    "WWWWWsWWWKWWWsWWWWWW",
    "WWWWWsWWWKWWWsWWWWWW",
    "WWWWWsWKKKKKWsWsWsWW",
    "WWWWWsWWWKWWWsWWWWWW",
    "WWWWWsWWWKWWWsWWWWWW",
    "WWWWWsWWWWWWWsWWWWWW",
    "WWWWWsssssssssWWWWWW",
  ]);
});

test("the stem of a branch reaches its parent in tall rows", async ({ page }) => {
  await show(
    page,
    `<ul class="win2k-tree" style="${at(10, 10, "width:80px;height:100px;--win2k-target:36px")}"><li><details open><summary class="win2k-tree-label"></summary><ul><li><span class="win2k-tree-label"></span></li></ul></details></li></ul>`,
    accurate,
  );
  const map = await pixels(page, { x: 40, y: 12, width: 1, height: 72 });
  expect(map.join("")).toBe("W".repeat(26) + "sW".repeat(15) + "W".repeat(16));
});

test("scroll bar", async ({ page, browserName }) => {
  test.skip(browserName === "firefox", "Firefox draws its own scroll bars and takes only two colors");
  const hostThumb = "<style>*::-webkit-scrollbar-thumb{border:2px solid transparent;border-radius:999px}</style>";
  await show(
    page,
    `<div class="win2k-sunken" style="${at(10, 10, "width:60px;height:100px;overflow-y:scroll")}"><div style="height:300px"></div></div>`,
    { ...accurate, head: accurate.head + hostThumb },
  );
  const map = await pixels(page, { x: 52, y: 12, width: 16, height: 16 });
  expect(map).toEqual([
    "...............D",
    ".WWWWWWWWWWWWWsD",
    ".W............sD",
    ".W............sD",
    ".W............sD",
    ".W.....K......sD",
    ".W....KKK.....sD",
    ".W...KKKKK....sD",
    ".W..KKKKKKK...sD",
    ...Array(5).fill(".W............sD"),
    ".ssssssssssssssD",
    "DDDDDDDDDDDDDDDD",
  ]);
  const thumb = await pixels(page, { x: 52, y: 28, width: 16, height: 3 });
  expect(thumb).toEqual(["...............D", ".WWWWWWWWWWWWWsD", ".W............sD"]);
});

test("scroll bar buttons do not depend on those of the system", async () => {
  // Chrome on macOS and Android matches none of these, and creates only buttons with `display: block`.
  const sheet = readFileSync(new URL("../dist/css/core.css", import.meta.url), "utf8");
  expect(sheet).not.toMatch(/:(single|double|no)-button/);
  expect(sheet).toMatch(/::-webkit-scrollbar-button \{\s*display: block;/);
});

test("toggle switch", async ({ page }) => {
  await show(
    page,
    `<input type="checkbox" class="win2k-switch" style="${at(10, 10, "")}">
<button type="button" role="switch" aria-checked="true" class="win2k-switch" style="${at(10, 40, "")}"></button>`,
    accurate,
  );
  const off = await pixels(page, { x: 10, y: 10, width: 32, height: 17 });
  expect(off[0]).toBe("sssssssssssssssssssssssssssssssW");
  expect(off[2]).toBe("sDWWWWWWWWWWWWD...............sW".replace("sW", ".W"));
  expect(off[16]).toBe("WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW");
  const on = await pixels(page, { x: 10, y: 40, width: 32, height: 17 });
  expect(on[2]).toBe("sDNNNNNNNNNNNNNNNWWWWWWWWWWWWD.W");
  expect(on[8]).toBe("sDNNNNNNNNNNNNNNNW.........sD..W".replace("sD..W", ".sD.W"));
});

test("segmented strip and split button", async ({ page }) => {
  await show(
    page,
    `<div class="win2k-segmented" style="${at(10, 10, "")}">
  <button type="button" class="win2k-segment" aria-selected="true">A</button>
  <button type="button" class="win2k-segment" aria-selected="false">B</button>
</div>
<span class="win2k-split" style="${at(10, 50, "")}">
  <button type="button" class="win2k-button">Go</button>
  <button type="button" class="win2k-button win2k-split-arrow" aria-label="More"></button>
</span>`,
    accurate,
  );
  const seg = await page.locator(".win2k-segment").first().boundingBox();
  const latched = await pixels(page, { x: seg?.x ?? 0, y: seg?.y ?? 0, width: 6, height: 4 });
  expect(latched.slice(0, 3)).toEqual(["DDDDDD", "Dsssss", "Ds.W.W"]);
  const arrow = await page.locator(".win2k-split-arrow").boundingBox();
  expect(arrow?.width).toBe(15);
  expect(arrow?.height).toBe(23);
  const glyph = await pixels(page, { x: (arrow?.x ?? 0) + 4, y: (arrow?.y ?? 0) + 9, width: 7, height: 5 });
  expect(glyph.filter((line) => line.includes("K"))).toEqual([".KKKKK.", "..KKK..", "...K..."]);
});

test("the thumb of a scroll bar stays large enough to grab in a long list", async ({ page, browserName }) => {
  test.skip(browserName === "firefox", "Firefox draws its own scroll bars and takes only two colors");
  await show(
    page,
    `<div style="${at(10, 10, "width:100px;height:100px;overflow:scroll")}"><div style="width:9000px;height:90000px"></div></div>`,
    accurate,
  );
  const scale = await page.evaluate(() => devicePixelRatio);
  const down = await pixels(page, { x: 98, y: 26, width: 1, height: 40 });
  const across = await pixels(page, { x: 26, y: 98, width: 40, height: 1 });
  // The dark line that ends the thumb.
  const lengths = [down.join(""), across.join("")].map((line) => Math.round((line.indexOf("D") + 1) / scale));
  expect(lengths).toEqual([17, 17]);
});

/* Chromium lays out flex/grid scroller buttons as boxes; a second pair would take space. */
test("scroll bar of a flex or grid box", async ({ page, browserName }) => {
  test.skip(browserName === "firefox", "Firefox draws its own scroll bars and takes only two colors");
  const box = (display: string, x: number) =>
    `<div style="${at(x, 10, `display:${display};width:60px;height:100px;overflow-y:scroll`)}"><div style="height:300px"></div></div>`;
  await show(page, box("block", 0) + box("flex", 60) + box("grid", 120), accurate);
  const bar = (x: number) => pixels(page, { x: x + 44, y: 10, width: 16, height: 100 });
  const plain = await bar(0);
  expect(await bar(60)).toEqual(plain);
  expect(await bar(120)).toEqual(plain);
});

test("--win2k-title-fade sets how far a title bar fades", async ({ page }) => {
  const bar = (fade: string, y: number) =>
    `<div class="win2k-titlebar" style="${at(10, y, `width:200px;margin:0;--win2k-title-fade:${fade}`)}"></div>`;
  const scheme = "<style>.win2k{--sys-title:#000;--sys-title-grad:#fff}</style>";
  await show(page, bar("0%", 10) + bar("100%", 40), { ...accurate, head: accurate.head + scheme });
  const row = async (y: number) =>
    (await colors(page, { x: 10, y, width: 200, height: 1 }))[0]?.map((color) => Number.parseInt(color, 10)) ?? [];
  expect(await row(15)).toEqual(Array(200).fill(0));
  const faded = await row(45);
  expect(faded[0]).toBeLessThan(5);
  expect(faded.at(-1)).toBeGreaterThan(250);
});

test("title bars blend like GradientFill, in sRGB", async ({ page }) => {
  const bars = [
    ["win2k-titlebar", "margin:0"],
    ["", "height:18px;background:linear-gradient(90deg,#0a246a,#a6caf0)"],
  ];
  const bar = ([name, style]: string[], i: number) =>
    `<div class="${name}" style="${at(10, 10 + i * 20, `width:200px;${style}`)}"></div>`;
  await show(page, bars.map(bar).join(""), accurate);
  const row = async (i: number) =>
    (await colors(page, { x: 10, y: 14 + i * 20, width: 200, height: 1 }))[0]?.map((color) =>
      color.split(",").map(Number),
    ) ?? [];
  const wanted = await row(1);
  const off = (await row(0)).flatMap((color, x) => color.map((part, i) => Math.abs(part - (wanted[x]?.[i] ?? 999))));
  expect(Math.max(...off)).toBeLessThanOrEqual(1);
});

test("a title bar without buttons does not overflow horizontally", async ({ page }) => {
  await show(
    page,
    `<div class="win2k-window" style="width:200px"><div class="win2k-titlebar"><span class="win2k-titlebar-text">Title</span></div></div>`,
  );
  const diff = await page.locator(".win2k-titlebar").evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(diff).toBe(0);
});

test("a scaled title bar has no seam after its text", async ({ page }) => {
  const bar = (text: string, i: number) =>
    `<div class="win2k-titlebar" style="${at(10, 10 + i * 20, "width:200px")}"><span class="win2k-titlebar-text">${text}</span></div>`;
  const ends = "<style>.win2k{--sys-title:#000;--sys-title-grad:#fff}</style>";
  const titles = ["Title", "Titles", "Title x", "My Title"]; /* ends at different fractions of a pixel */
  const body = `<div style="transform:scale(1.25);transform-origin:0 0">${titles.map(bar).join("")}</div>`;
  await show(page, body, { mode: "win2k", head: accurate.head + ends });
  for (const i of titles.keys()) {
    const [row = []] = await colors(page, { x: 14, y: 16 + i * 25, width: 232, height: 1 });
    const red = row.map((color) => Number.parseInt(color, 10));
    const drops = red.filter((value, x) => value < (red[x - 1] ?? 0) - 3); /* 3: dithered gradients */
    expect(drops).toEqual([]);
  }
});

test("a title bar fades under its buttons when the title leaves no room", async ({ page }) => {
  const ends = "<style>.win2k{--sys-title:#000;--sys-title-grad:#fff}</style>";
  await show(
    page,
    `<div class="win2k-window win2k-palette" style="${at(10, 10, "width:min-content")}"><div class="win2k-titlebar"><span class="win2k-titlebar-text">Tools</span><button type="button" class="win2k-titlebar-btn win2k-close" aria-label="Close"></button></div></div>`,
    { mode: "win2k", head: accurate.head + ends },
  );
  const bar = await page.locator(".win2k-titlebar").evaluate((el) => {
    const { left, top, width } = el.getBoundingClientRect();
    return { x: Math.round(left), y: Math.round(top), width: Math.round(width) - 1, height: 1 };
  });
  const [row = []] = await colors(page, bar);
  const red = row.map((color) => Number.parseInt(color, 10));
  expect(red.at(-1)).toBeGreaterThan(250);
  expect(Math.max(...red.map((value, x) => value - (red[x - 1] ?? value)))).toBeLessThan(30);
});

/** The left edge of the text of each match. */
const textLeft = (page: Page, selector: string) =>
  page.locator(selector).evaluateAll((all) =>
    all.map((el) => {
      const range = document.createRange();
      const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, (node) =>
        node.textContent?.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP,
      );
      range.selectNodeContents(walk.nextNode() ?? el);
      return range.getBoundingClientRect().left;
    }),
  );
const heights = (page: Page, selector: string) =>
  page.locator(selector).evaluateAll((all) => all.map((el) => el.getBoundingClientRect().height));
const icon = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='16' height='16'/>";

const table = `<div class="win2k-listview" style="${at(10, 10, "width:300px")}"><table class="win2k-table">
<thead><tr><th>Name</th><th aria-sort="ascending"><button>Size</button></th></tr></thead>
<tbody><tr><td>a.txt</td><td>1 KB</td></tr><tr><td><img src="${icon}" alt="" width="16" height="16">b.txt</td><td>2 KB</td></tr></tbody></table></div>`;

test("headers start their text where the cells do, at any zoom", async ({ page }) => {
  await show(page, table, accurate);
  const [name, size] = await textLeft(page, "th");
  const cells = await textLeft(page, "tbody tr:first-child td");
  expect(Math.abs((name ?? 0) - (cells[0] ?? 0))).toBeLessThan(0.1);
  expect(Math.abs((size ?? 0) - (cells[1] ?? 0))).toBeLessThan(0.1);
});

test("rows and headers have their period height, or that of the target", async ({ page }) => {
  await show(page, table, accurate);
  expect(await heights(page, "tr")).toEqual([17, 14, 17]);
  await show(page, table, { ...accurate, mode: "win2k win2k-accessible" });
  expect(await heights(page, "tr")).toEqual([24, 24, 24]);
  expect(await heights(page, "th > button")).toEqual([24]);
});

test("a spinner is as high as the fields beside it, and its buttons are equal", async ({ page }) => {
  const row = `<input class="win2k-edit"><input type="date" class="win2k-edit"><span class="win2k-spinner"><input class="win2k-edit"><button class="win2k-spin-up"></button><button class="win2k-spin-down"></button></span>`;
  for (const [mode, height] of [
    ["win2k win2k-accurate", 21],
    ["win2k win2k-accessible", 24],
  ] as const) {
    await show(page, row, { ...accurate, mode });
    expect(await heights(page, "body > *")).toEqual([height, height, height]);
    const [up, down] = await heights(page, ".win2k-spinner > button");
    expect(up).toBe(down ?? 0);
  }
});

test("a pressed spin button moves its arrow", async ({ page }) => {
  await show(
    page,
    `<span class="win2k-spinner" style="${at(10, 10, "width:40px")}"><input class="win2k-edit"><button class="win2k-spin-up"></button><button class="win2k-spin-down"></button></span>`,
    accurate,
  );
  await page.mouse.move(40, 16);
  await page.mouse.down();
  expect(await pixels(page, { x: 33, y: 12, width: 15, height: 8 })).toEqual([
    "sssssssssssssss",
    "s.............s",
    "s.............s",
    "s......K......s",
    "s.....KKK.....s",
    "s....KKKKK....s",
    "s.............s",
    "sssssssssssssss",
  ]);
});

test("menu text lines up beside pictures and check marks", async ({ page }) => {
  await show(
    page,
    `<ul class="win2k-menu" style="${at(10, 10, "")}">
<li><button class="win2k-menu-item"><img src="${icon}" alt="">Undo</button></li>
<li><button class="win2k-menu-item" role="menuitemcheckbox" aria-checked="true">Details</button></li>
<li><button class="win2k-menu-item">Find</button></li></ul>`,
    accurate,
  );
  expect(new Set(await textLeft(page, ".win2k-menu-item"))).toEqual(new Set([34]));
});

test("a flashing taskbar button stays readable when focused and pressed", async ({ page }) => {
  await show(
    page,
    `<div class="win2k-taskbar" style="${at(0, 0, "width:300px")}"><button class="win2k-button win2k-task win2k-flash"><span>Mail</span></button></div>`,
    accurate,
  );
  const button = page.locator(".win2k-task");
  const look = () =>
    button.evaluate((el) => [getComputedStyle(el).backgroundColor, getComputedStyle(el).color].join(" on "));
  const lit = await look();
  await button.focus();
  expect(await look()).toBe(lit);
  await button.hover();
  await page.mouse.down();
  expect(await look()).toBe("rgb(212, 208, 200) on rgb(0, 0, 0)");
  await page.mouse.up();
  await button.evaluate((el) => el.setAttribute("aria-pressed", "true"));
  expect(await button.evaluate((el) => getComputedStyle(el).color)).toBe("rgb(0, 0, 0)");
  expect(await button.evaluate((el) => getComputedStyle(el).backgroundColor)).not.toBe("rgb(10, 36, 106)");
});

test("tips keep a dark frame when the scheme has a light one", async ({ page }) => {
  await show(
    page,
    `<div class="win2k-tooltip">Tip</div><div class="win2k-balloon">Text</div><div class="win2k-callout">Note</div>`,
    { ...accurate, head: `${accurate.head}<style>.win2k{--sys-frame:#fff}</style>` },
  );
  const frames = await page
    .locator("body > div")
    .evaluateAll((all) => all.map((el) => getComputedStyle(el).borderTopColor));
  expect(frames).toEqual(["rgb(0, 0, 0)", "rgb(0, 0, 0)", "rgb(0, 0, 0)"]);
});

test("arrow heads are whole and symmetric at any zoom", async ({ page }) => {
  await show(
    page,
    `<button class="win2k-button win2k-split-arrow" style="${at(10, 10, "")}"></button>
<span class="win2k-spinner" style="${at(40, 10, "width:40px")}"><input class="win2k-edit"><button class="win2k-spin-up"></button><button class="win2k-spin-down"></button></span>
<select class="win2k-select" style="${at(90, 10, "width:44px")}"></select>
<div class="win2k-menu" style="${at(140, 10, "width:60px")}"><button class="win2k-menu-item" aria-haspopup="menu"></button></div>`,
    accurate,
  );
  const turn = (map: string[]) => [...(map[0] ?? "")].map((_, x) => map.map((row) => row[x]).join(""));
  const heads = {
    split: { x: 13, y: 13, width: 9, height: 17 },
    up: { x: 65, y: 12, width: 11, height: 8 },
    down: { x: 65, y: 21, width: 11, height: 8 },
    select: { x: 119, y: 14, width: 10, height: 12 },
    menu: { x: 180, y: 14, width: 16, height: 14 },
  };
  for (const [name, box] of Object.entries(heads)) {
    const map = await pixels(page, box);
    const rows = (name === "menu" ? turn(map) : map).filter((row) => /[^.WsD]/.test(row));
    if (name !== "up") rows.reverse();
    const tip = rows[0]?.indexOf("K") ?? -1;
    expect(`${name} ${tip > 0}`).toBe(`${name} true`);
    expect(rows.map((row) => row.replace(/^[^K?]+|[^K?]+$/g, ""))).toEqual(rows.map((_, i) => "K".repeat(2 * i + 1)));
    expect(rows.map((row) => row.search(/[K?]/))).toEqual(rows.map((_, i) => tip - i));
  }
});

test("the line under the weekdays has no gap at any zoom", async ({ page }) => {
  const head = `<tr>${"Sun Mon Tue Wed Thu Fri Sat"
    .split(" ")
    .map((day) => `<th><span style="visibility:hidden">${day}</span></th>`)
    .join("")}</tr>`;
  await show(
    page,
    `<div class="win2k-calendar" style="${at(10, 10, "")}"><table><thead>${head}</thead></table></div>`,
    accurate,
  );
  const box = await page.locator("thead tr").boundingBox();
  if (!box) throw new Error("no weekdays");
  const map = await pixels(page, { x: box.x, y: box.y, width: box.width, height: Math.ceil(box.height) });
  const lines = map.filter((row) => row.includes("K"));
  expect(lines).toHaveLength(1);
  expect(lines[0]).toMatch(/^W+K+W+$/);
});

for (const colorScheme of ["light", "dark"] as const) {
  test.describe(`with forced colors, ${colorScheme}`, () => {
    test.use({ colorScheme, contextOptions: { forcedColors: "active" } });
    test("separators, tails and arrows are still drawn", async ({ page, browserName }) => {
      test.skip(browserName !== "chromium", "only Chromium emulates forced colors");
      await show(
        page,
        `<hr class="win2k-separator" style="${at(10, 10, "width:20px;margin:0")}">
<div class="win2k-balloon" style="${at(10, 20, "width:80px")}">Text</div>
<div class="win2k-header" style="${at(10, 90, "width:80px")}"><div class="win2k-header-item" aria-sort="ascending"><button></button></div></div>
<div class="win2k-menu" style="${at(10, 120, "width:80px")}"><button class="win2k-menu-item" aria-haspopup="menu"></button></div>`,
      );
      const drawn = async (x: number, y: number, width: number, height: number) =>
        new Set((await pixels(page, { x, y, width, height })).join("")).size > 1;
      expect(await drawn(10, 9, 20, 4)).toBe(true);
      expect(await drawn(12, 27, 20, 10)).toBe(true);
      expect(await drawn(18, 93, 20, 12)).toBe(true);
      expect(await drawn(70, 124, 15, 12)).toBe(true);
    });
  });
}

/** From the top of `[data-box]` to the baseline of its text: Windows 2000 with Tahoma, and comctl32 5.81. */
const baselines: Record<string, [html: string, y: number, xp?: number]> = {
  "title bar": [
    '<div class="win2k-window"><div class="win2k-titlebar" data-box><span class="win2k-titlebar-text">HH</span></div></div>',
    13,
  ],
  "palette title bar": [
    '<div class="win2k-window win2k-palette"><div class="win2k-titlebar" data-box><span class="win2k-titlebar-text">HH</span></div></div>',
    12,
  ],
  button: ['<button class="win2k-button" data-box>HH</button>', 15],
  "default button": ['<button class="win2k-button win2k-default" data-box>HH</button>', 15],
  "pressed button": ['<button class="win2k-button" aria-pressed="true" data-box>HH</button>', 16],
  "tool button": ['<button class="win2k-tool" data-box>HH</button>', 15],
  "menu title": ['<div class="win2k-menubar"><button class="win2k-menubar-item" data-box>HH</button></div>', 13],
  "menu item": ['<ul class="win2k-menu"><li><button class="win2k-menu-item" data-box>HH</button></li></ul>', 13],
  field: ['<input class="win2k-edit" value="HH" data-box>', 14],
  "text area": ['<textarea class="win2k-edit" data-box>HH</textarea>', 14],
  date: ['<input class="win2k-edit" type="date" value="2000-11-11" data-box>', 15],
  "drop-down list": ['<select class="win2k-select" data-box><option>HH</option></select>', 15],
  "IP address": ['<div class="win2k-ip" data-box><input value="111">.<input>.<input>.<input></div>', 14],
  "check box": ['<label class="win2k-label"><input type="checkbox" class="win2k-checkbox" data-box> HH</label>', 11],
  "group box": ['<fieldset class="win2k-groupbox" data-box><legend>HH</legend></fieldset>', 10],
  tab: ['<div class="win2k-tabs"><button class="win2k-tab" role="tab" data-box>HH</button></div>', 14],
  "tree item": [
    '<ul class="win2k-tree" role="tree"><li role="treeitem"><span class="win2k-tree-label" data-box>HH</span></li></ul>',
    12,
  ],
  "column header": [
    '<div class="win2k-listview"><table class="win2k-table"><tr><th data-box><button>HH</button></th></tr></table></div>',
    13,
  ],
  row: ['<div class="win2k-listview"><table class="win2k-table"><tr><td data-box>HH</td></tr></table></div>', 11],
  "row with an icon": [
    '<div class="win2k-listview"><table class="win2k-table"><tr><td><img alt=""></td><td data-box>HH</td></tr></table></div>',
    13,
  ],
  "status bar": ['<div class="win2k-statusbar"><span class="win2k-statusbar-pane" data-box>HH</span></div>', 13],
  "taskbar button": [
    '<div class="win2k-taskbar"><button class="win2k-button win2k-task" data-box><span>HH</span></button></div>',
    15,
  ],
  "taskbar clock": [
    '<div class="win2k-taskbar"><div class="win2k-tray" data-box><time class="win2k-clock">HH</time></div></div>',
    16,
    15,
  ],
  "Start menu item": [
    '<ul class="win2k-menu win2k-start-menu" style="position:relative"><li><button class="win2k-menu-item" data-box>HH</button></li></ul>',
    21,
  ],
  "message beside its icon": ['<div class="win2k-msgbox-text" data-box><img alt=""><span>HH</span></div>', 20],
  "calendar title": ['<div class="win2k-calendar"><div class="win2k-calendar-title" data-box>HH</div></div>', 20],
};

for (const look of ["win2k", "win2k win2k-xp"]) {
  test(`${look}: text stands on the pixel rows of Windows`, async ({ page }) => {
    const box = ([html]: [string, ...unknown[]]) =>
      `<div class="case" style="position:relative;height:40px;width:160px;overflow:clip">${html}</div>`;
    await show(page, Object.values(baselines).map(box).join(""), {
      mode: look,
      css: ["win2k", "xp"],
      head: "<style>body{margin:0}.case *{color:#000!important;background:#fff!important}.case ::after{content:none!important}</style>",
    });
    await page.setViewportSize({ width: 200, height: 40 * Object.keys(baselines).length });
    const boxes = await page.locator(".case").evaluateAll((all) =>
      all.map((el) => {
        const top = el.querySelector("[data-box]")?.getBoundingClientRect().top ?? Number.NaN;
        const text = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, (node) =>
          node.textContent?.trim() === "HH" && !node.parentElement?.closest("select, textarea") ? 1 : 3,
        );
        const range = document.createRange();
        const node = text.nextNode();
        if (node) range.selectNodeContents(node);
        const { left, bottom } = node ? range.getBoundingClientRect() : { left: 5, bottom: top + 18 };
        return { x: Math.round(left), top, bottom: Math.round(bottom) };
      }),
    );
    const found: Record<string, number | undefined> = {};
    const names = Object.keys(baselines);
    for (const [i, { x, top, bottom }] of boxes.entries()) {
      const y = bottom - 13;
      const rows = await colors(page, { x, y, width: 12, height: 13 });
      const inked = rows.map((row) => row.some((color) => Number.parseInt(color, 10) < 170));
      found[names[i] ?? ""] = y + inked.lastIndexOf(true) + 1 - top;
    }
    const wanted = Object.entries(baselines).map(([name, [, y, xp]]) => [name, look === "win2k" ? y : (xp ?? y)]);
    expect(found).toEqual(Object.fromEntries(wanted));
  });
}

test("date and time fields start their text where other fields do", async ({ page }) => {
  const field = (y: number, attributes: string) =>
    `<input class="win2k-edit" ${attributes} style="${at(10, y, "width:120px")}">`;
  await show(page, field(10, 'value="0"') + field(40, 'type="date" value="2000-02-17"'), accurate);
  const start = async (y: number) => {
    const rows = await colors(page, { x: 12, y, width: 12, height: 15 });
    const columns = rows.map((row) => row.findIndex((color) => Number(color.split(",")[0]) < 200));
    return Math.min(...columns.filter((x) => x >= 0));
  };
  expect(await start(43)).toBe(await start(13));
});

test("the parts of a date stand together, and an error frames the whole field", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  const field = (y: number, input: string, type = "win2k-datefield", width = "width:140px") =>
    `<span class="${type}" style="${at(10, y, width)}">${input}</span>`;
  const spin = '<button class="win2k-spin-up"></button><button class="win2k-spin-down"></button>';
  await show(
    page,
    field(10, '<input class="win2k-edit" value="02/17/2000">') +
      field(40, '<input class="win2k-edit" type="date" value="2000-02-17">') +
      field(70, '<input class="win2k-edit" value="02:17 AM">') +
      field(100, `<input class="win2k-edit" type="time" value="02:17">${spin}`, "win2k-spinner", "") +
      field(130, '<input class="win2k-edit" type="time" aria-invalid="true">', "win2k-spinner"),
    accurate,
  );
  const text = async (y: number, width = 110) => {
    const rows = await colors(page, { x: 12, y, width, height: 15 });
    const dark = rows[0]?.map((_, x) => rows.some((row) => Number(row[x]?.split(",")[0]) < 160)) ?? [];
    return [dark.indexOf(true), dark.lastIndexOf(true)] as const;
  };
  const near = ([a, b]: readonly [number, number], [c, d]: readonly [number, number]) => {
    expect(Math.abs(a - c)).toBeLessThanOrEqual(1);
    expect(Math.abs(b - d)).toBeLessThanOrEqual(2);
  };
  near(await text(43), await text(13));
  const buttons = await page.locator(".win2k-spin-up").first().boundingBox();
  near(await text(103, Math.floor(buttons?.x ?? 0) - 12), await text(73));
  await expect(page.locator(".win2k-spinner").last()).not.toHaveCSS("border-top-color", "rgba(0, 0, 0, 0)");
});

/** How many pixels of each color a date field and a time field have, with the last part of each in use. */
async function lastParts(page: Page, options: Parameters<typeof show>[2] = accurate, selection = "10,36,106") {
  const input = (type: string, value: string) => `<input class="win2k-edit" type="${type}" value="${value}">`;
  await show(
    page,
    `<span class="win2k-datefield" style="${at(10, 10, "width:140px")}">${input("date", "2000-02-17")}</span>
     <span class="win2k-spinner" style="${at(10, 40, "width:140px")}">${input("time", "09:30")}</span>`,
    options,
  );
  const counts: Map<string, number>[] = [];
  for (const [i, y] of [10, 40].entries()) {
    const field = page.locator("input").nth(i);
    const area = { x: 12, y: y + 2, width: 100, height: 17 };
    expect((await colors(page, area)).flat()).not.toContain(selection);
    await field.focus();
    await field.press("ArrowRight");
    await field.press("ArrowRight");
    await page.waitForTimeout(100); // Firefox loads the filter
    const count = new Map<string, number>();
    for (const color of (await colors(page, area)).flat()) count.set(color, (count.get(color) ?? 0) + 1);
    counts.push(count);
    await expect(field).toHaveCSS("outline-style", "none");
  }
  return counts;
}

test("the current part of a date has the color of a selection, and the field no ring", async ({ page }) => {
  for (const count of await lastParts(page)) expect(count.get("10,36,106")).toBeGreaterThan(50);
});

test("the current part of a date has the color of a selection in the dark scheme", async ({ page }) => {
  for (const count of await lastParts(page, dark, "28,79,124")) expect(count.get("28,79,124")).toBeGreaterThan(50);
});

/** The box around all pixels of one color, relative to the area. */
async function boxOf(page: Page, area: Parameters<typeof colors>[1], color: string) {
  const rows = await colors(page, area);
  const xs = rows.flatMap((row) => row.flatMap((c, x) => (c === color ? [x] : [])));
  const ys = rows.flatMap((row, y) => (row.includes(color) ? [y] : []));
  const [left, top, right, bottom] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  return {
    left,
    right,
    count: xs.length,
    inside: rows.slice(top, bottom + 1).flatMap((r) => r.slice(left, right + 1)),
  };
}

for (const [name, open, close] of [
  ["a date field", '<span class="win2k-datefield" style="width:140px">', "</span>"],
  ["a date without a button", "", ""],
]) {
  test(`only the current part of ${name} is lit, also without a value`, async ({ page, browserName }) => {
    const input = `${open}<input class="win2k-edit" type="date">${close}`;
    await show(page, `<div style="${at(10, 10, "display:grid;width:140px")}">${input}</div>`, accurate);
    const area = { x: 12, y: 12, width: 100, height: 17 };
    const field = page.locator("input");
    expect((await boxOf(page, area, "10,36,106")).count).toBe(0);
    await field.focus();
    await page.waitForTimeout(100); // Firefox loads the filter
    const first = await boxOf(page, area, "10,36,106");
    expect(first.count).toBeGreaterThan(50);
    expect(first.right - first.left).toBeLessThan(30);
    await field.press("ArrowRight");
    await field.press("ArrowRight");
    await page.waitForTimeout(100);
    const last = await boxOf(page, area, "10,36,106");
    expect(last.left).toBeGreaterThan(first.right);
    if (browserName !== "firefox") return;
    // Letters down to the last row, as in "yyyy", leave nothing of the system's highlight.
    expect(last.inside.filter((c) => Number(c.split(",")[2]) - Number(c.split(",")[0]) > 110)).toEqual([]);
  });
}

test("the current part of a date takes the text color of the selection", async ({ page }) => {
  await show(
    page,
    `<style>:root{--sys-sel:#ffd75e;--sys-sel-text:#000}</style>
     <span class="win2k-datefield" style="${at(10, 10, "width:140px")}">
     <input class="win2k-edit" type="date" value="2000-02-17"></span>`,
    accurate,
  );
  await page.locator("input").focus();
  await page.waitForTimeout(100);
  const { count, inside } = await boxOf(page, { x: 12, y: 12, width: 100, height: 17 }, "255,215,94");
  expect(count).toBeGreaterThan(50);
  expect(inside).not.toContain("255,255,255");
  expect(inside.some((color) => Number(color.split(",")[0]) < 90)).toBe(true);
});

test("a time stands on the row of the text in a drop-down list at twice the size", async ({ browser }) => {
  const page = await browser.newPage({ deviceScaleFactor: 2 });
  await show(
    page,
    `<select class="win2k-select" style="${at(10, 10, "width:90px")}"><option>08:00</option></select>
     <input class="win2k-edit" type="time" value="08:00" style="${at(10, 40, "width:90px")}">`,
  );
  const top = async (y: number) =>
    (await colors(page, { x: 14, y: y + 3, width: 12, height: 15 })).findIndex((row) =>
      row.some((color) => Number(color.split(",")[0]) < 150),
    );
  expect(await top(40)).toBe(await top(10));
  await page.close();
});

test("the button of a date field leaves room for the date on touch screens", async ({ page }) => {
  await show(page, '<span class="win2k-datefield"><input class="win2k-edit" type="date"><button></button></span>', {
    head: "<style>:root{--win2k-target:36px}</style>",
  });
  const width = await page.locator(".win2k-datefield").evaluate((el) => el.getBoundingClientRect().width);
  expect(width).toBeGreaterThanOrEqual(120);
});

/** Gives every field the look of one the browser filled in: no script can cause that, and no page can override it. */
async function fill(page: Page) {
  await page.evaluate(() => {
    const visit = (sheet: CSSStyleSheet | CSSGroupingRule) => {
      for (const rule of sheet.cssRules) {
        if (rule instanceof CSSStyleRule) {
          rule.selectorText = rule.selectorText.replaceAll(/:(-webkit-)?autofill(?!-)/g, ".filled");
        } else if (rule instanceof CSSGroupingRule) visit(rule);
      }
    };
    for (const sheet of document.styleSheets) visit(sheet);
    const style = document.createElement("style");
    style.textContent = `@layer browser { .filled {
      background-color: #faffbd !important; background-image: none !important; color: #000 !important } }`;
    document.head.append(style);
    document.body.getBoundingClientRect();
    for (const field of document.querySelectorAll("input, select, textarea")) field.classList.add("filled");
  });
}

const filled: Record<string, string> = {
  text: '<input class="win2k-edit" value="Ada">',
  "a high text": '<input class="win2k-edit" value="Ada" style="height:32px">',
  "an invalid": '<input class="win2k-edit" value="Ada" aria-invalid="true">',
  "a disabled": '<input class="win2k-edit" value="Ada" disabled>',
  "a text area": '<textarea class="win2k-edit" rows="2">Ada</textarea>',
  "a drop-down list": '<select class="win2k-select"><option>Ada</option></select>',
  "a combo box":
    '<input class="win2k-edit" value="Ada" list="names"><datalist id="names"><option>Ada</option></datalist>',
  "a date": '<input type="date" class="win2k-edit" value="2000-02-17">',
  "a search": '<input type="search" class="win2k-edit" value="Ada">',
  "a date with a button":
    '<span class="win2k-datefield"><input type="date" class="win2k-edit" value="2000-02-17"><button type="button"></button></span>',
  "a spinner":
    '<span class="win2k-spinner"><input type="number" class="win2k-edit" value="2"><button type="button" class="win2k-spin-up"></button><button type="button" class="win2k-spin-down"></button></span>',
  "an address":
    '<span class="win2k-ip"><input value="10">.<input value="0">.<input value="0">.<input value="1"></span>',
};
for (const [name, html] of Object.entries(filled)) {
  test(`${name} field looks the same after the browser filled it in`, async ({ page }) => {
    for (const look of [accurate, dark]) {
      await show(page, `<div style="${at(8, 8, "display:grid;width:140px")}">${html}</div>`, look);
      const area = { x: 4, y: 4, width: 148, height: 48 };
      const before = await colors(page, area);
      await fill(page);
      expect(await colors(page, area)).toEqual(before);
    }
  });
}

test("a field the browser filled in shows its focus and its selection", async ({ page }) => {
  await show(
    page,
    `<input class="win2k-edit" value="███" style="${at(10, 10, "width:100px")}">
     <select class="win2k-select" style="${at(10, 40, "width:100px")}"><option>Ada</option></select>`,
    accurate,
  );
  await fill(page);
  await page.locator("select").focus();
  await expect(page.locator("select")).toHaveCSS("outline-style", "dotted");
  const input = page.locator("input");
  await input.focus();
  await input.evaluate((el: HTMLInputElement) => el.select());
  // WebKit paints a selection a moment later.
  const row = async () => (await colors(page, { x: 17, y: 20, width: 8, height: 1 }))[0];
  await expect.poll(row).toContain("255,255,255");
  expect(await row()).not.toContain("0,0,0");
});

test("selected text stands on the exact color of the highlight", async ({ page }) => {
  await show(page, `<p style="${at(10, 10, "margin:0;width:100px")}">a<br>b</p>`, accurate);
  await page.evaluate(() => getSelection()?.selectAllChildren(document.body));
  // WebKit paints a selection a moment later.
  await expect
    .poll(async () => {
      const seen = (await colors(page, { x: 10, y: 10, width: 6, height: 24 })).flat();
      return seen.filter((color) => color === "10,36,106").length;
    })
    .toBeGreaterThan(20);
});

test("placeholders have one color, and edit controls no buttons of the browser", async ({ page, browserName }) => {
  await show(
    page,
    `<input class="win2k-edit" placeholder="███" style="${at(10, 10, "width:100px")}">
     <input type="number" class="win2k-edit" value="1" style="${at(10, 40, "width:100px")}">
     <input type="search" class="win2k-edit" value="1" style="${at(10, 70, "width:100px")}">`,
    accurate,
  );
  const [gray = ""] = (await colors(page, { x: 18, y: 20, width: 1, height: 1 }))[0] ?? [];
  expect(Math.abs(Number.parseInt(gray, 10) - 117)).toBeLessThan(4);
  const number = page.locator("input").nth(1);
  await number.focus();
  await number.hover();
  expect((await pixels(page, { x: 40, y: 44, width: 66, height: 13 })).join("")).toMatch(/^W+$/);
  if (browserName === "firefox") return; // it has no button in a search
  expect(await pixels(page, { x: 94, y: 76, width: 12, height: 9 })).toEqual([
    "WWWWWWWWWWWW",
    "WKKWWWWKKWWW",
    "WWKKWWKKWWWW",
    "WWWKKKKWWWWW",
    "WWWWKKWWWWWW",
    "WWWKKKKWWWWW",
    "WWKKWWKKWWWW",
    "WKKWWWWKKWWW",
    "WWWWWWWWWWWW",
  ]);
  await page.mouse.click(97, 80);
  await expect(page.locator("input").last()).toHaveValue("");
});

test("an open drop-down list highlights one row, whatever the pointer and the keys do", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "firefox", "it draws the open list itself");
  const names = ["Ada", "Bea", "Cleo", "Dora"];
  const list = `<select class="win2k-select" style="${at(10, 10, "width:90px")}">${names.map((name) => `<option>${name}</option>`).join("")}</select>`;
  await show(page, list, accurate);
  const lit = () =>
    page
      .locator("option")
      .evaluateAll((all) =>
        all.filter((el) => getComputedStyle(el).backgroundColor !== "rgba(0, 0, 0, 0)").map((el) => el.textContent),
      );
  await page.locator("select").click();
  await expect.poll(lit).toEqual(["Ada"]);
  await page.locator("option").nth(3).hover();
  await expect.poll(lit).toEqual(["Dora"]);
  await page.keyboard.press("ArrowDown");
  await expect.poll(lit).toEqual(["Bea"]);
  await page.mouse.move(300, 300);
  await expect.poll(lit).toEqual(["Bea"]);
});

test("a drop-down list cuts off long text without an ellipsis", async ({ page }) => {
  const list = `<select class="win2k-select" style="width:70px"><option>Germany and more</option></select>`;
  await show(page, list);
  await expect(page.locator("select")).toHaveCSS("text-overflow", "clip");
});

test("a date field stays in place where a policy blocks the filter for Firefox", async ({ page, browserName }) => {
  test.skip(browserName !== "firefox", "the others have no filter");
  const field = `<span class="win2k-datefield" style="${at(10, 10, "width:140px")}">
    <input class="win2k-edit" type="date" value="2000-02-17"></span>`;
  const area = { x: 12, y: 12, width: 100, height: 17 };
  const open = async (csp?: string) => {
    await show(page, field, { csp });
    await page.locator("input").evaluate((el) => el.parentElement?.setAttribute("style", "position:absolute"));
    await page.locator("input").focus();
    await page.waitForTimeout(100);
    return (await colors(page, area)).map((row) => row.map((color) => (color === "255,255,255" ? "." : "#")).join(""));
  };
  expect(await open("default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self'")).toEqual(await open());
});

for (const [system, highlight, text] of [
  ["macOS", "#b3d7ff", "#000000"],
  ["Windows", "#0078d7", "#ffffff"],
  ["a gray scheme", "#777777", "#ffffff"],
] as const) {
  test(`the highlight of ${system} does not show in the dates of Firefox`, async ({ playwright, browserName }) => {
    test.skip(browserName !== "firefox", "the others take a color");
    test.slow(); // starts a browser of its own
    const browser = await playwright.firefox.launch({
      firefoxUserPrefs: {
        "ui.use_standins_for_native_colors": false,
        "ui.highlight": highlight,
        "ui.highlighttext": text,
      },
    });
    try {
      const page = await browser.newPage();
      await page.setContent('<i style="color:Highlight"></i>');
      const color = (await page.locator("i").evaluate((el) => getComputedStyle(el).color)).replace(/[^\d,]/g, "");
      expect(color).not.toBe("51,153,255"); // the preference works
      for (const count of await lastParts(page)) {
        expect(count.get("10,36,106")).toBeGreaterThan(50);
        if (system !== "a gray scheme") expect(count.get(color) ?? 0).toBe(0);
      }
    } finally {
      await browser.close();
    }
  });
}

test("the focus rectangle of a disk partition stays below its strip", async ({ page }) => {
  const list = '<ul class="win2k-partitions"><li class="win2k-partition" aria-selected="true" tabindex="0"></li></ul>';
  await show(page, `<div style="${at(10, 10, "width:80px")}">${list}</div>`, accurate);
  const box = await page.locator(".win2k-partition").boundingBox();
  const area = { x: box?.x ?? 0, y: box?.y ?? 0, width: 40, height: 14 };
  const before = await pixels(page, area);
  await page.keyboard.press("Tab");
  const after = await pixels(page, area);
  const changed = after.map((row, y) => (row === before[y] ? "" : y)).filter((y) => y !== "");
  expect(changed[0]).toBe(13);
});

test("progress stands out from the face in the dark scheme", async ({ page }) => {
  await show(page, `<progress class="win2k-progress" value="1" style="${at(10, 10, "width:80px")}"></progress>`, {
    css: ["win2k", "dark"],
    mode: "win2k win2k-dark",
    head: accurate.head,
  });
  const [row = []] = await colors(page, { x: 2, y: 16, width: 20, height: 1 });
  const light = (color = "") => {
    const [r = 0, g = 0, b = 0] = color
      .split(",")
      .map((part) => Number(part) / 255)
      .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05;
  };
  expect(light(row[14]) / light(row[0])).toBeGreaterThan(3);
});
