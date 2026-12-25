/** Gzip sizes of the built files, and the limits they must stay under. */
import { gzipSync } from "node:zlib";

const root = new URL("..", import.meta.url).pathname;

/** Bytes, of the minified files. A sum counts files compressed as one. */
const limits: Record<string, number> = {
  "css/tokens": 1350,
  "css/core": 3400,
  "css/shell": 1400,
  "css/controls": 1800,
  "css/explorer": 1650,
  "css/dialogs": 1400,
  "css/cursors": 800,
  "css/native": 2400,
  "css/win2k": 8192,
  "css/tokens+css/core+css/shell+css/cursors": 5632,
  "js/index": 9216,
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
