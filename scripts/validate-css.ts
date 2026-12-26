/** Validates stylesheets against W3C/MDN CSS grammar via csstree-validator. */
import { readdir } from "node:fs/promises";
// @ts-expect-error csstree-validator ships no type declarations
import { validateFile } from "csstree-validator";

const root = new URL("..", import.meta.url).pathname;

interface CssError {
  line?: number;
  column?: number;
  property?: string;
  css?: string;
  message: string;
}

/** Valid CSS UI 4 values not yet in mdn-data. */
const allow = (e: CssError) => e.property === "appearance" && e.css === "base-select";

async function listCss(dir: string): Promise<string[]> {
  return (await readdir(dir)).filter((f) => f.endsWith(".css")).map((f) => `${dir}/${f}`);
}

const files = [
  ...(await listCss(`${root}src/css`)),
  ...(await listCss(`${root}site/css`)),
  `${root}dist/css/native.css`,
];

let failed = false;
for (const file of files) {
  const result = validateFile(file) as Record<string, CssError[]>;
  for (const err of result[file] ?? []) {
    if (allow(err)) continue;
    failed = true;
    const rel = file.slice(root.length);
    console.error(`${rel}:${err.line ?? 0}:${err.column ?? 0}: ${err.message}${err.css ? ` (${err.css})` : ""}`);
  }
}

if (failed) process.exit(1);
