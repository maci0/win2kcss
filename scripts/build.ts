/**
 * Builds dist/: readable/minified CSS, bundle, generated native.css, icons,
 * ES modules, `.d.ts` declarations, and classic `win2k` scripts.
 */
import { mkdir, readdir, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { transform } from "lightningcss";
import { nativeSheet } from "./native.ts";

const root = fileURLToPath(new URL("..", import.meta.url));
const dist = `${root}dist`;

/** Order of the full bundle. Each sheet may rely on the ones before it. */
export const sheets = [
  ...["tokens", "core", "shell", "controls", "explorer", "listview", "dialogs"],
  ...["pickers", "displays", "screens", "extras", "cursors"],
];

/** Core bundle: essential UI without specialty pickers, displays, screens, or extras. */
export const coreSheets = ["tokens", "core", "shell", "controls", "explorer", "dialogs", "cursors"];

/** Themes, loaded after the bundle and not part of it. */
export const themes = ["xp", "dark"];

/** Classic IIFE bundles extending global `win2k` (full, core, or split into shell, controls and extras). */
const globals: Record<string, string> = {
  global: 'export * from "./index.js";',
  "global-core": 'export * from "./core.js";',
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
export * from "./clock.js";
export * from "./combo.js";
export * from "./diskmap.js";
export * from "./expandlist.js";
export * from "./file.js";
export * from "./graph.js";
export * from "./ip.js";
export * from "./media.js";
export * from "./overflow.js";
export * from "./permissions.js";
export * from "./rename.js";
export * from "./reorder.js";
export * from "./screensaver.js";
export * from "./shortcut.js";
export * from "./taskbar.js";
export * from "./tile.js";
export * from "./tip.js";
export * from "./transfer.js";
export * from "./whatsthis.js";`,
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
  const code = (await output.text()).replaceAll(
    "document.currentScript.src",
    "(document.currentScript?.src||document.baseURI)",
  );
  if (/\bimport\.meta\b/.test(code)) throw new Error(`${name}.min.js still uses import.meta`);
  await Bun.write(`${dist}/js/${name}.min.js`, code);
}

export function minify(name: string, code: string): string {
  const result = transform({ filename: `${name}.css`, code: Buffer.from(code), minify: true });
  for (const w of result.warnings) throw new Error(`${name}.css:${w.loc.line}: ${w.message}`);
  return result.code.toString();
}

/**
 * At <=20px, trade the large drawing (`.l`) for the one on a 16px grid (`.s`), its pixels left whole.
 * On dense screens too: shrunk to 32 or 40 device pixels, the large one is soft and pale.
 */
export function crisp(icon: string): string {
  const style = "<style>@media (max-width:20px){.l{display:none}.s{display:inline;shape-rendering:crispEdges}}</style>";
  return icon.replace(/^<svg[^>]*>/, (tag) => tag + style);
}

export async function build(): Promise<void> {
  await rm(dist, { recursive: true, force: true });
  await Promise.all([
    mkdir(`${dist}/css`, { recursive: true }),
    mkdir(`${dist}/icons`, { recursive: true }),
    mkdir(`${dist}/js`, { recursive: true }),
  ]);

  const source = (name: string) => Bun.file(`${root}src/css/${name}.css`).text();
  const [{ version }, sources, themeSources, iconFiles, jsFiles] = await Promise.all([
    Bun.file(`${root}package.json`).json(),
    Promise.all(sheets.map(source)),
    Promise.all(themes.map(source)),
    readdir(`${root}src/icons`),
    readdir(`${root}src/js`),
  ]);
  const files = new Map(sheets.map((name, i) => [name, sources[i] as string]));
  files.set("native", nativeSheet(files));
  files.set("win2k-core", coreSheets.map((name) => files.get(name) ?? "").join("\n"));
  files.set("win2k", sources.join("\n"));
  themes.forEach((name, i) => {
    files.set(name, themeSources[i] as string);
  });

  const banner = `/*! win2kcss ${version} | MIT | https://github.com/maci0/win2kcss */\n`;
  const transpiler = new Bun.Transpiler({ loader: "ts" });
  const modules = jsFiles.filter((file) => file.endsWith(".ts"));
  await Promise.all([
    ...Array.from(files, ([name, css]) => [
      Bun.write(`${dist}/css/${name}.css`, banner + css),
      Bun.write(`${dist}/css/${name}.min.css`, banner + minify(name, css)),
    ]).flat(),
    ...iconFiles.map(async (file) =>
      Bun.write(`${dist}/icons/${file}`, crisp(await Bun.file(`${root}src/icons/${file}`).text())),
    ),
    ...modules.map(async (file) => {
      const js = transpiler.transformSync(await Bun.file(`${root}src/js/${file}`).text());
      return Bun.write(`${dist}/js/${file.replace(/\.ts$/, ".js")}`, js);
    }),
    Bun.write(`${dist}/LICENSE`, Bun.file(`${root}LICENSE`)),
  ]);

  const declarations = await Bun.build({
    entrypoints: modules.map((file) => `${root}src/js/${file}`),
    root: `${root}src/js`,
    target: "browser",
    dts: true,
  });
  if (!declarations.success) throw new AggregateError(declarations.logs, "declarations failed");
  await Promise.all(
    declarations.outputs
      .filter((output) => output.kind === "declaration")
      .map((output) => Bun.write(`${dist}/js/${output.path}`, output)),
  );
  const bundle = await Bun.build({
    entrypoints: [
      `${root}src/js/index.ts`,
      `${root}src/js/auto.ts`,
      `${root}src/js/core.ts`,
      `${root}src/js/auto-core.ts`,
    ],
    outdir: `${dist}/js`,
    naming: "[name].min.js",
    minify: true,
    banner: banner.trim(),
  });
  if (!bundle.success) throw new AggregateError(bundle.logs, "bundling failed");
  await Promise.all(Object.entries(globals).map(([name, exports]) => classic(name, exports, banner)));
}

if (import.meta.main) await build();
