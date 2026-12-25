/** Gzip sizes of the built files, and the limits they must stay under. */
import { gzipSync } from "node:zlib";

const root = new URL("..", import.meta.url).pathname;

/**
 * Bytes, of the minified files. A sum counts files compressed as one. What a page
 * needs before its first paint stays below 8 KB, controls below 2 KB and dialogs
 * below 3 KB: zine loads them at those moments.
 */
const limits: Record<string, number> = {
  "css/tokens+css/core+css/shell+css/cursors": 7168,
  "css/tokens": 1536,
  "css/core": 4096,
  "css/shell": 1664,
  "css/controls": 2048,
  "css/explorer": 2048,
  "css/dialogs": 2048,
  "css/listview": 800,
  "css/extras": 1024,
  "css/cursors": 1024,
  "css/native": 2816,
  "css/win2k": 10752,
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
