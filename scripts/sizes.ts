/** Gzip sizes of the built files, and the limits they must stay under. */
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const root = fileURLToPath(new URL("..", import.meta.url));

/**
 * Minified gzip byte limits (`+` = combined gzip). Budgets reflect zine load stages:
 * first paint 9.8 KB, of which 0.4 KB keep the look of fields the browser fills in and of open lists; controls 4.0 KB,
 * dialogs 2.7 KB. Pickers have 0.8 KB for the current part of a date, half of it for Firefox; native repeats them.
 */
const limits: Record<string, number> = {
  "css/tokens+css/core+css/shell+css/cursors": 10048,
  "css/tokens": 2128,
  "css/core": 6496,
  "css/shell": 2080,
  "css/controls": 4128,
  "css/explorer": 3840,
  "css/dialogs": 2752,
  "css/listview": 800,
  "css/pickers": 3392,
  "css/displays": 1856,
  "css/screens": 1984,
  "css/extras": 2176,
  "css/cursors": 1024,
  "css/native": 7200,
  "css/win2k-core": 17792,
  "css/win2k": 24496,
  "css/xp": 768,
  "css/dark": 608,
  "js/core": 13312,
  "js/index": 33216,
  "js/global-core": 13568,
  "js/global": 33344,
  "js/global-shell": 9728,
  "js/global-controls": 9472,
  "js/global-extras": 19392,
};

const text = async (name: string) => {
  const css = await Bun.file(`${root}dist/${name}.min.${name.split("/")[0]}`).text();
  return css.replace(/^\/\*!.*?\*\/\s*/, "");
};

export async function sizes(): Promise<Map<string, number>> {
  const out = new Map<string, number>();
  for (const name of Object.keys(limits)) {
    const parts = await Promise.all(name.split("+").map(text));
    out.set(name, gzipSync(parts.join(""), { level: 9 }).length);
  }
  return out;
}

if (import.meta.main) {
  let failed = false;
  for (const [name, size] of await sizes()) {
    const limit = limits[name] ?? 0;
    const over = size > limit;
    failed ||= over;
    console.log(`${over ? "OVER " : "     "}${String(size).padStart(5)} / ${String(limit).padStart(5)}  ${name}`);
  }
  if (failed) process.exit(1);
}
