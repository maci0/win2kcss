/** Gzip sizes of the built files, and the limits they must stay under. */
import { gzipSync } from "node:zlib";

const root = new URL("..", import.meta.url).pathname;

/**
 * Minified gzip byte limits (`+` = combined gzip). Budgets reflect zine load stages:
 * first paint <8 KB, controls <2.3 KB, dialogs <3 KB.
 */
const limits: Record<string, number> = {
  "css/tokens+css/core+css/shell+css/cursors": 8192,
  "css/tokens": 1920,
  "css/core": 5056,
  "css/shell": 1728,
  "css/controls": 3456,
  "css/explorer": 3520,
  "css/dialogs": 2176,
  "css/listview": 800,
  "css/pickers": 1920,
  "css/displays": 1536,
  "css/screens": 1280,
  "css/extras": 2048,
  "css/cursors": 1024,
  "css/native": 4032,
  "css/win2k-core": 14848,
  "css/win2k": 18816,
  "css/xp": 704,
  "css/dark": 512,
  "js/core": 12288,
  "js/index": 29184,
  "js/global-core": 12288,
  "js/global": 29312,
  "js/global-shell": 9024,
  "js/global-controls": 8512,
  "js/global-extras": 17152,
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
