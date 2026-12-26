/** Gzip sizes of the built files, and the limits they must stay under. */
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const root = fileURLToPath(new URL("..", import.meta.url));

/**
 * Minified gzip byte limits (`+` = combined gzip). Budgets reflect zine load stages:
 * first paint <8.5 KB, controls <3.5 KB, dialogs <2.2 KB.
 */
const limits: Record<string, number> = {
  "css/tokens+css/core+css/shell+css/cursors": 8448,
  "css/tokens": 1984,
  "css/core": 5248,
  "css/shell": 1856,
  "css/controls": 3520,
  "css/explorer": 3648,
  "css/dialogs": 2240,
  "css/listview": 800,
  "css/pickers": 2112,
  "css/displays": 1792,
  "css/screens": 1280,
  "css/extras": 2176,
  "css/cursors": 1024,
  "css/native": 4352,
  "css/win2k-core": 15104,
  "css/win2k": 19712,
  "css/xp": 768,
  "css/dark": 576,
  "js/core": 13312,
  "js/index": 32256,
  "js/global-core": 13568,
  "js/global": 32256,
  "js/global-shell": 9728,
  "js/global-controls": 9472,
  "js/global-extras": 18432,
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
