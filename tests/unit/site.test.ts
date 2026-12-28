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

test("a line inside an attribute keeps its indent", () => {
  const html = lines(highlight('<polyline points="\n    0,95 6,96" />', "html"));
  expect(html).toContain('<span class="line in4"><span class="s">    0,95 6,96&quot;</span>');
});

test("names stay whole, and a path breaks after its slashes", () => {
  expect(highlight('<p class="win2k-tool x">', "html")).toContain('&quot;<span class="n">win2k-tool</span> x&quot;');
  expect(highlight("get https://example.com/a/b-1.gz", "sh")).toBe(
    'get https://example.com/<wbr>a/<wbr><span class="n">b-1.gz</span>',
  );
});

test("a phone may break a line after a tag and before a string or a property in parentheses", () => {
  expect(highlight("<b>One</b>", "html")).toContain('&gt;</span><wbr class="b">One<span');
  expect(highlight("<b>&amp;</b>", "html")).toContain('&gt;</span><wbr class="b">&amp;');
  expect(highlight('open("#a")', "js")).toBe('open(<wbr class="b"><span class="s">&quot;#a&quot;</span>)');
  expect(highlight("open(event.target)", "js")).toContain('(<wbr class="b">event.target)');
});

test("the 16px rules go inside the svg element, once", async () => {
  for (const file of await readdir(`${root}src/icons`)) {
    const source = await Bun.file(`${root}src/icons/${file}`).text();
    const icon = crisp(source);
    expect(icon).toMatch(/^<svg[^>]*><style>@media [^<]*<\/style>/);
    expect(icon.replace(/<style>.*?<\/style>/, "")).toBe(source);
  }
});

test("every icon has a 16px drawing beside the large one, and that of a brand is rows of whole pixels", async () => {
  for (const file of await readdir(`${root}src/icons`)) {
    const source = await Bun.file(`${root}src/icons/${file}`).text();
    const small = source.match(/<g class="s" display="none" transform="scale\(2\)">([\s\S]*?)<\/g>/)?.[1];
    expect([file, Boolean(small), /^<svg[^>]*>(<defs>.*?<\/defs>)?<g class="l">/s.test(source)]).toEqual([
      file,
      true,
      true,
    ]);
    if (!file.startsWith("brand-")) continue;
    for (const [, x = "", y = "", width = ""] of (small ?? "").matchAll(/M([\d.]+) ([\d.]+)h([\d.]+)/g)) {
      expect([file, Number(x) % 1, Number(y) % 1, Number(width) % 1]).toEqual([file, 0, 0.5, 0]);
      expect(Number(x) + Number(width)).toBeLessThanOrEqual(16);
      expect(Number(y)).toBeLessThan(16);
    }
  }
});

test("an attribute is colored with and without a value", () => {
  const html = highlight('<input type="checkbox" checked required>', "html");
  for (const name of ["type", "checked", "required"]) expect(html).toContain(`<span class="a">${name}</span>`);
});

test("minified sheets have no declaration without a value", async () => {
  for (const file of (await readdir(`${root}dist/css`)).filter((name) => name.endsWith(".min.css"))) {
    const css = (await Bun.file(`${root}dist/css/${file}`).text()).replace(/url\("[^"]*"\)/g, "url()");
    // A custom property may be empty.
    expect([file, css.match(/[{;](?!--)[\w-]+:[;}]/g)]).toEqual([file, null]);
  }
});
