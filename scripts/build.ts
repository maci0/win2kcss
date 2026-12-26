/**
 * Builds dist/: readable/minified CSS, bundle, generated native.css, icons,
 * ES modules, `.d.ts` declarations, and classic `win2k` scripts.
 */
import { mkdir, readdir, rm } from "node:fs/promises";
import { transform } from "lightningcss";
import { nativeSheet } from "./native.ts";

const root = new URL("..", import.meta.url).pathname;
const dist = `${root}dist`;

/** Order of the bundle. Each sheet may rely on the ones before it. */
export const sheets = [
  ...["tokens", "core", "shell", "controls", "explorer", "listview", "dialogs"],
  ...["pickers", "displays", "screens", "extras", "cursors"],
];

/** Themes, loaded after the bundle and not part of it. */
export const themes = ["xp", "dark"];

/** Classic IIFE bundles extending global `win2k` (all-in-one, or split into shell, controls and extras). */
const globals: Record<string, string> = {
  global: 'export * from "./index.js";',
  "global-shell": `export { clamp, draggable, isMaximized, moveWithKeys, resizable, toggleMaximize, zoomTitle } from "./window.js";
export * from "./desktop.js";
export * from "./dialog.js";
export * from "./menu.js";
export { icons } from "./list.js";
export { tooltips } from "./tooltip.js";`,
  "global-controls": `export { listbox } from "./list.js";
export * from "./arrange.js";
export * from "./balloon.js";
export * from "./listview.js";
export * from "./spinner.js";
export * from "./splitter.js";
export * from "./switcher.js";
export * from "./table.js";
export * from "./tabs.js";
export { tree } from "./tree.js";
export * from "./volume.js";`,
  "global-extras": `export * from "./calendar.js";
export * from "./combo.js";
export * from "./diskmap.js";
export * from "./file.js";
export * from "./graph.js";
export * from "./ip.js";
export * from "./overflow.js";
export * from "./rename.js";
export * from "./shortcut.js";
export * from "./tile.js";`,
};

async function classic(name: string, exports: string, banner: string): Promise<void> {
  const dir = `${root}src/js`;
  const result = await Bun.build({
    entrypoints: [`${dir}/${name}.entry.js`],
    files: {
      [`${dir}/${name}.exports.js`]: exports,
      [`${dir}/${name}.entry.js`]: `import * as parts from "./${name}.exports.js";
Object.assign((globalThis.win2k ??= {}), parts);`,
    },
    format: "iife",
    minify: true,
    // The icons of message boxes lie next to the script, however it is loaded.
    define: { "import.meta.url": "document.currentScript.src" },
    banner: banner.trim(),
  });
  const [output] = result.outputs;
  if (!result.success || !output) throw new AggregateError(result.logs, `${name}.min.js failed`);
  const code = await output.text();
  if (/\bimport\.meta\b/.test(code)) throw new Error(`${name}.min.js still uses import.meta`);
  await Bun.write(`${dist}/js/${name}.min.js`, code);
}

export function minify(name: string, code: string): string {
  const result = transform({ filename: `${name}.css`, code: Buffer.from(code), minify: true });
  for (const w of result.warnings) throw new Error(`${name}.css:${w.loc.line}: ${w.message}`);
  return result.code.toString();
}

/** At 16px and low density, icons trade their soft shadow for an outline of a whole pixel. */
export function crisp(icon: string): string {
  const style = `<style>@media (max-width:20px) and (max-resolution:1.4dppx){[fill="#141414"]{stroke-width:2.4}[transform="translate(.35 .35)"]{transform:none}[fill="#000"][opacity=".28"]{display:none}}</style>`;
  return icon.replace(/^<svg[^>]*>/, (tag) => tag + style);
}

export async function build(): Promise<void> {
  await rm(dist, { recursive: true, force: true });
  await mkdir(`${dist}/css`, { recursive: true });

  const source = (name: string) => Bun.file(`${root}src/css/${name}.css`).text();
  const sources = await Promise.all(sheets.map(source));
  const files = new Map(sheets.map((name, i) => [name, sources[i] as string]));
  files.set("native", nativeSheet(files));
  files.set("win2k", sources.join("\n"));
  for (const name of themes) files.set(name, await source(name));

  const { version } = await Bun.file(`${root}package.json`).json();
  const banner = `/*! win2kcss ${version} | MIT | https://github.com/maci0/win2kcss */\n`;
  for (const [name, css] of files) {
    await Bun.write(`${dist}/css/${name}.css`, banner + css);
    await Bun.write(`${dist}/css/${name}.min.css`, banner + minify(name, css));
  }

  for (const file of await readdir(`${root}src/icons`)) {
    await Bun.write(`${dist}/icons/${file}`, crisp(await Bun.file(`${root}src/icons/${file}`).text()));
  }
  const modules = (await readdir(`${root}src/js`)).filter((file) => file.endsWith(".js"));
  for (const file of modules) {
    await Bun.write(`${dist}/js/${file}`, Bun.file(`${root}src/js/${file}`));
  }
  const declarations = await Bun.build({
    entrypoints: modules.map((file) => `${root}src/js/${file}`),
    root: `${root}src/js`,
    target: "browser",
    dts: true,
  });
  if (!declarations.success) throw new AggregateError(declarations.logs, "declarations failed");
  for (const output of declarations.outputs) {
    if (output.kind === "declaration") await Bun.write(`${dist}/js/${output.path}`, output);
  }
  const bundle = await Bun.build({
    entrypoints: [`${root}src/js/index.js`, `${root}src/js/auto.js`],
    outdir: `${dist}/js`,
    naming: "[name].min.js",
    minify: true,
    banner: banner.trim(),
  });
  if (!bundle.success) throw new AggregateError(bundle.logs, "bundling failed");
  await Promise.all(Object.entries(globals).map(([name, exports]) => classic(name, exports, banner)));
  await Bun.write(`${dist}/LICENSE`, Bun.file(`${root}LICENSE`));
}

if (import.meta.main) await build();
