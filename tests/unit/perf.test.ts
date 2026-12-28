/** Deterministic performance regression gates using work counters and CPU budgets. */
import { expect, test } from "bun:test";
import { sheets } from "../../scripts/build.ts";
import { elements, nativeSheet } from "../../scripts/native.ts";
import { floodFillBuffer } from "../../site/js/paint.ts";
import { typeahead } from "../../src/js/list.ts";

const root = new URL("../..", import.meta.url).pathname;

function referenceFloodFill(
  d: Uint8ClampedArray,
  w: number,
  h: number,
  sx: number,
  sy: number,
  rgb: [number, number, number],
) {
  const start = (sy * w + sx) * 4;
  const [sr, sg, sb] = [d[start], d[start + 1], d[start + 2]];
  if (sr === rgb[0] && sg === rgb[1] && sb === rgb[2]) return;
  const q: number[] = [sx, sy];
  const seen = new Uint8Array(w * h);
  for (let head = 0; head < q.length; head += 2) {
    const x = q[head] as number;
    const y = q[head + 1] as number;
    if (x < 0 || x >= w || y < 0 || y >= h) continue;
    const p = y * w + x;
    if (seen[p]) continue;
    const i = p * 4;
    if (d[i] !== sr || d[i + 1] !== sg || d[i + 2] !== sb) continue;
    seen[p] = 1;
    d[i] = rgb[0];
    d[i + 1] = rgb[1];
    d[i + 2] = rgb[2];
    d[i + 3] = 255;
    q.push(x + 1, y, x - 1, y, x, y + 1, x, y - 1);
  }
}

test("paint floodFillBuffer matches reference BFS on concave geometry and stays under CPU budget", () => {
  const [w, h] = [420, 260];
  const base = new Uint8ClampedArray(w * h * 4).fill(255);
  const black = (x: number, y: number) => {
    const i = (y * w + x) * 4;
    base[i] = base[i + 1] = base[i + 2] = 0;
    base[i + 3] = 255;
  };
  // Outer rectangle with an inner U-shaped peninsula and disconnected island.
  for (let x = 10; x < 410; x++) {
    black(x, 10);
    black(x, 250);
  }
  for (let y = 10; y <= 250; y++) {
    black(10, y);
    black(409, y);
  }
  for (let y = 10; y < 180; y++) black(180, y);
  for (let y = 80; y <= 250; y++) black(260, y);
  for (let x = 300; x <= 360; x++) {
    black(x, 60);
    black(x, 120);
  }
  for (let y = 60; y <= 120; y++) {
    black(300, y);
    black(360, y);
  }

  const expected = new Uint8ClampedArray(base);
  const actual = new Uint8ClampedArray(base);
  referenceFloodFill(expected, w, h, 40, 40, [0, 128, 255]);
  floodFillBuffer(actual, w, h, 40, 40, "#0080ff");
  expect(actual).toEqual(expected);

  // Out-of-bounds and same-color fills are no-ops.
  const unchanged = new Uint8ClampedArray(actual);
  floodFillBuffer(actual, w, h, -1, 40, "#ff0000");
  floodFillBuffer(actual, w, h, 40, 40, "#0080ff");
  expect(actual).toEqual(unchanged);

  // Deterministic CPU budget: baseline ~10ms p50 CPU; scanline Uint32Array ~0.25ms.
  const work = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < 2; i++) {
    work.set(base);
    floodFillBuffer(work, w, h, 40, 40, "#0080ff");
  }
  const samples: number[] = [];
  for (let i = 0; i < 5; i++) {
    work.set(base);
    const c0 = process.cpuUsage();
    floodFillBuffer(work, w, h, 40, 40, "#0080ff");
    const dc = process.cpuUsage(c0);
    samples.push((dc.user + dc.system) / 1000);
  }
  samples.sort((a, b) => a - b);
  expect(samples[2] as number).toBeLessThan(10);
});

test("typeahead evaluates textOf lazily and stops at the first match", () => {
  const count = 10_000;
  const indices = Array.from({ length: count }, (_, i) => i);
  const labels = indices.map((i) => `${String.fromCharCode(97 + (i % 26))}-item-${i}`);
  let calls = 0;
  const textOf = (i: number) => {
    calls++;
    return labels[i] as string;
  };

  // 'b' from index 0 hits index 1 (1 call, not 10,000).
  expect(typeahead<number>(textOf)("b", indices, 0)).toBe(1);
  expect(calls).toBe(1);

  // 'z' from index 0 stops at index 25 (<=26 calls).
  calls = 0;
  expect(typeahead<number>(textOf)("z", indices, 0)).toBe(25);
  expect(calls).toBeLessThanOrEqual(26);

  // Miss scans once.
  calls = 0;
  expect(typeahead<number>(textOf)("?", indices, 0)).toBeUndefined();
  expect(calls).toBe(count);
});

test("nativeSheet pre-filters unmapped rules and preserves required tokens and keyframes", async () => {
  const files = new Map<string, string>(
    await Promise.all(
      sheets.map(
        async (name): Promise<[string, string]> => [name, await Bun.file(`${root}src/css/${name}.css`).text()],
      ),
    ),
  );
  const source = ["core", "controls", "explorer", "dialogs"]
    .map((name) => files.get(name) ?? "")
    .join("\n")
    .replace(/\/\*[\s\S]*?\*\//g, "");
  const mapped = new RegExp(`\\.(?:${Object.keys(elements).join("|")})(?![\\w-])`);
  let total = 0;
  let matched = 0;
  for (const [, prelude = ""] of source.matchAll(/([^{}@]+)\{/g)) {
    const trimmed = prelude.trim();
    if (!trimmed) continue;
    total++;
    if (mapped.test(trimmed)) matched++;
  }
  expect(matched / total).toBeLessThan(0.5);

  const out = nativeSheet(files);
  expect(out).toContain("--win2k-progress:");
  expect(out).toContain("@keyframes win2k-walk");
  // A class inside `:not()` asks for nothing.
  expect(out.replaceAll(/:not\((?:[^()]|\([^()]*\))*\)/g, "")).not.toMatch(/(?<!\[class\*=")\.win2k-[a-z]/);
});

test("hidden windows, start menu, and closed dialogs mark their images lazy", async () => {
  const html = await Bun.file(`${root}site/index.html`).text();
  // Visible sections before #notepad stay eager.
  const beforeHidden = html.slice(0, html.indexOf('id="notepad"'));
  expect(beforeHidden).not.toContain('loading="lazy"');

  // Images in hidden sections, Start menu, and closed dialogs are lazy.
  const hiddenSections = [
    html.slice(html.indexOf('id="notepad"'), html.indexOf('<div class="win2k-taskbar"')),
    html.slice(html.indexOf("win2k-start-menu"), html.indexOf('<div class="win2k-tasks"')),
    html.slice(html.indexOf('<dialog class="win2k-window')),
  ];
  let lazyCount = 0;
  for (const chunk of hiddenSections) {
    for (const [tag] of chunk.matchAll(/<img\b[^>]*>/g)) {
      expect(tag).toContain('loading="lazy"');
      lazyCount++;
    }
  }
  expect(lazyCount).toBeGreaterThanOrEqual(45);
});
