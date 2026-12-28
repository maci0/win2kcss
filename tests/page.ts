import { readdirSync, readFileSync } from "node:fs";
import { extname } from "node:path";
import type { Page } from "@playwright/test";

const root = new URL("..", import.meta.url).pathname;
export const origin = "http://win2k.test";

/** The policy of the zine shell, without its 'unsafe-inline' for styles. */
export const strict = "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:";

const types: Record<string, string> = {
  ".css": "text/css",
  ".js": "text/javascript",
  ".svg": "image/svg+xml",
  ".html": "text/html",
};

export const examples = readdirSync(`${root}site/examples`)
  .filter((file) => file.endsWith(".html"))
  .map((file) => file.replace(".html", ""))
  .sort();
export const example = (name: string) => readFileSync(`${root}site/examples/${name}.html`, "utf8");

interface Options {
  /** Sheets from dist/css to link. */
  css?: string[];
  /** Classes on <html>. */
  mode?: string;
  /** Load auto.js. */
  auto?: boolean;
  csp?: string;
  head?: string;
}

/** Shows a page made of `body`, with dist/ served next to it. Nothing reaches the network. */
export async function show(page: Page, body: string, options: Options = {}): Promise<void> {
  const { css = ["win2k"], mode = "win2k", auto = false, csp, head = "" } = options;
  const html = `<!doctype html><html lang="en" class="${mode}"><head><meta charset="utf-8"><title>Test</title>
${css.map((name) => `<link rel="stylesheet" href="/css/${name}.min.css">`).join("")}${head}
${auto ? '<script type="module" src="/js/auto.js"></script>' : ""}</head><body>${body}</body></html>`;
  await page.route("**/*", (route) => {
    const { pathname, origin: from } = new URL(route.request().url());
    if (from !== origin) return route.abort();
    if (pathname === "/") {
      return route.fulfill({
        body: html,
        contentType: "text/html",
        headers: csp ? { "content-security-policy": csp } : {},
      });
    }
    return route.fulfill({ path: `${root}dist${pathname}`, contentType: types[extname(pathname)] });
  });
  await page.goto(`${origin}/`);
  await page.evaluate(() => document.fonts.ready);
}

/** Opens a page of the built site. Nothing reaches the network. */
export async function visit(page: Page, path: string): Promise<void> {
  await page.route("**/*", (route) => {
    const { pathname, origin: from } = new URL(route.request().url());
    if (from !== origin) return route.abort();
    const file = pathname.endsWith("/") ? `${pathname}index.html` : pathname;
    return route.fulfill({ path: `${root}_site${file}`, contentType: types[extname(file)] });
  });
  await page.goto(`${origin}${path}`);
}

/** Applies the rules behind a condition no engine here meets, such as `(pointer: coarse)`, as if it held. */
export async function assume(page: Page, condition: string): Promise<void> {
  const found = await page.evaluate((text) => {
    const squash = (from: string) => from.replace(/\s/g, "");
    let count = 0;
    const visit = (sheet: CSSStyleSheet | CSSGroupingRule) => {
      for (let i = sheet.cssRules.length - 1; i >= 0; i--) {
        const rule = sheet.cssRules[i];
        if (!(rule instanceof CSSConditionRule)) continue;
        if (squash(rule.conditionText) !== squash(text)) {
          visit(rule);
          continue;
        }
        count++;
        const rules = [...rule.cssRules].map((inner) => inner.cssText);
        sheet.deleteRule(i);
        for (const inner of rules.reverse()) sheet.insertRule(inner, i);
      }
    };
    for (const sheet of document.styleSheets) visit(sheet);
    return count;
  }, condition);
  if (!found) throw new Error(`no rules for ${condition}`);
}

const letters: Record<string, string> = {
  "255,255,255": "W",
  "212,208,200": ".",
  "128,128,128": "s",
  "64,64,64": "D",
  "0,0,0": "K",
  "10,36,106": "N",
};

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The pixels of a box as "red,green,blue". */
export async function colors(page: Page, clip: Box): Promise<string[][]> {
  const png = (await page.screenshot({ clip })).toString("base64");
  return page.evaluate(async (data) => {
    const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
    const image = await createImageBitmap(new Blob([bytes], { type: "image/png" }));
    const canvas = new OffscreenCanvas(image.width, image.height);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("no canvas");
    context.drawImage(image, 0, 0);
    const { data: rgba } = context.getImageData(0, 0, image.width, image.height);
    return Array.from({ length: image.height }, (_, y) =>
      Array.from({ length: image.width }, (_, x) =>
        rgba.slice((y * image.width + x) * 4, (y * image.width + x) * 4 + 3).join(","),
      ),
    );
  }, png);
}

/** The pixels of a box as letters: W hilight, . face, s shadow, D dark shadow, K black, N navy. */
export async function pixels(page: Page, clip: Box): Promise<string[]> {
  return (await colors(page, clip)).map((row) => row.map((color) => letters[color] ?? "?").join(""));
}
