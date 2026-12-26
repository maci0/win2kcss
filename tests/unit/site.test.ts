/** What the build does to code samples and icons. */
import { expect, test } from "bun:test";
import { readdir } from "node:fs/promises";
import { crisp } from "../../scripts/build.ts";
import { highlight, lines } from "../../scripts/highlight.ts";

const root = new URL("../..", import.meta.url).pathname;
const entities: Record<string, string> = { "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&amp;": "&" };
const text = (html: string) =>
  html.replace(/<[^>]*>/g, "").replace(/&(?:lt|gt|quot|#39|amp);/g, (entity) => entities[entity] ?? entity);

test("a highlighted example keeps its text, and no tag crosses a line", async () => {
  for (const file of (await readdir(`${root}site/examples`)).filter((name) => name.endsWith(".html"))) {
    const source = await Bun.file(`${root}site/examples/${file}`).text();
    const html = highlight(source, "html");
    expect(text(lines(html))).toBe(source);
    for (const line of html.split("\n")) expect(line.split("<span").length).toBe(line.split("</span").length);
  }
});

test("a line is classed by its indent, up to 12", () => {
  expect(lines("a\n  b\n                c")).toBe(
    '<span class="line">a\n</span><span class="line in2">  b\n</span><span class="line in12">                c</span>',
  );
});

test("the 16px rules go inside the svg element, once", async () => {
  for (const file of await readdir(`${root}src/icons`)) {
    const source = await Bun.file(`${root}src/icons/${file}`).text();
    const icon = crisp(source);
    expect(icon).toMatch(/^<svg[^>]*><style>@media [^<]*<\/style>/);
    expect(icon.replace(/<style>.*?<\/style>/, "")).toBe(source);
  }
});
