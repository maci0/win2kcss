/** Exact pixels, compared with what DrawEdge, DrawFrameControl and comctl32 5.81 paint. */
import { expect, type Page, test } from "@playwright/test";
import { pixels, show } from "./page.ts";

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

test("edge lines stay one device pixel at 150% zoom", async ({ page }) => {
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
  await show(
    page,
    `<div class="win2k-sunken" style="${at(10, 10, "width:60px;height:100px;overflow-y:scroll")}"><div style="height:300px"></div></div>`,
    accurate,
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
});
