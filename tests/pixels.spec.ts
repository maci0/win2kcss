/** Exact pixels, compared with what DrawEdge, DrawFrameControl and comctl32 5.81 paint. */
import { expect, type Page, test } from "@playwright/test";
import { colors, pixels, show } from "./page.ts";

const at = (x: number, y: number, size: string) => `position:absolute;left:${x}px;top:${y}px;${size}`;
const accurate = { mode: "win2k win2k-accurate", head: "<style>body{margin:0;background:var(--sys-face)}</style>" };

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
  const arrow = await pixels(page, { x: 26, y: 15, width: 9, height: 10 }); // its row depends on the font
  expect(arrow.filter((line) => line !== ".........")).toEqual(["....s....", "...sss...", "..sssss..", ".sssssss."]);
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
  const colors = "<style>.win2k{--sys-title:#000;--sys-title-grad:#fff}</style>";
  await show(page, bar("0%", 10) + bar("100%", 40), { ...accurate, head: accurate.head + colors });
  const row = async (y: number) => (await pixels(page, { x: 10, y, width: 200, height: 1 }))[0] ?? "";
  expect(await row(15)).toBe("K".repeat(200));
  expect(await row(45)).toMatch(/^K.*[^K]$/);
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
