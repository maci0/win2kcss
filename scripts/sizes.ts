/** Gzip sizes of the built files, and the limits they must stay under. */
import { gzipSync } from "node:zlib";

const root = new URL("..", import.meta.url).pathname;

/**
 * Minified gzip byte limits (`+` = combined gzip). Budgets reflect zine load stages:
 * first paint <8 KB, controls <2.3 KB, dialogs <3 KB.
 */
const limits: Record<string, number> = {
  "css/tokens+css/core+css/shell+css/cursors": 7872,
  "css/tokens": 1856,
  "css/core": 4928,
  "css/shell": 1664,
  "css/controls": 2240,
  "css/explorer": 2112,
  "css/dialogs": 2048,
  "css/listview": 800,
  "css/extras": 1088,
  "css/cursors": 1024,
  "css/native": 3904,
  "css/win2k": 12608,
  "css/xp": 704,
  "css/dark": 512,
  "js/index": 14336,
  "js/global": 14848,
  "js/global-shell": 8192,
  "js/global-controls": 8192,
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
