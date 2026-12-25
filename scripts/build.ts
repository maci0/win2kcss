/**
 * Writes dist/: every stylesheet readable and minified, the bundle, the
 * generated native.css, the icons, the modules, their type declarations, and
 * the classic scripts for pages without modules.
 */
import { mkdir, readdir, rm } from "node:fs/promises";
import { transform } from "lightningcss";
import { nativeSheet } from "./native.ts";

const root = new URL("..", import.meta.url).pathname;
const dist = `${root}dist`;

/** Order of the bundle. Each sheet may rely on the ones before it. */
const sheets = ["tokens", "core", "shell", "controls", "explorer", "listview", "dialogs", "extras", "cursors"];

/**
 * Classic scripts, by file name: what each adds to the global `win2k`. A page
 * may load global-shell first and global-controls when it needs them.
 */
const globals: Record<string, string> = {
  global: 'export * from "./index.js";',
  "global-shell": `export * from "./window.js";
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

export async function build(): Promise<void> {
  await rm(dist, { recursive: true, force: true });
  await mkdir(`${dist}/css`, { recursive: true });

  const sources = await Promise.all(sheets.map((name) => Bun.file(`${root}src/css/${name}.css`).text()));
  const files = new Map(sheets.map((name, i) => [name, sources[i] as string]));
  files.set("native", nativeSheet(files));
  files.set("win2k", sources.join("\n"));

  const { version } = await Bun.file(`${root}package.json`).json();
  const banner = `/*! win2kcss ${version} | MIT | https://github.com/maci0/win2kcss */\n`;
  for (const [name, css] of files) {
    await Bun.write(`${dist}/css/${name}.css`, banner + css);
    await Bun.write(`${dist}/css/${name}.min.css`, banner + minify(name, css));
  }

  for (const file of await readdir(`${root}src/icons`)) {
    await Bun.write(`${dist}/icons/${file}`, Bun.file(`${root}src/icons/${file}`));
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
  await Bun.write(`${dist}/win2kcss.zig`, await zigModule(version));
}

const mime: Record<string, string> = {
  css: "text/css; charset=utf-8",
  js: "text/javascript; charset=utf-8",
  svg: "image/svg+xml",
};

/** A Zig module with every file the browser may ask for. */
async function zigModule(version: string): Promise<string> {
  const files = [...new Bun.Glob("{css,js,icons}/*.{css,js,svg}").scanSync(dist)].sort();
  return `//! win2kcss ${version}: the files of the release, embedded.

pub const version = "${version}";

/// The text of the license, for a list of the software you ship.
pub const license = @embedFile("LICENSE");

/// One file, as a web server wants it.
pub const File = struct {
    /// Relative to where you mount the library, for example "css/core.min.css".
    path: []const u8,
    content_type: []const u8,
    bytes: []const u8,
};

/// Every file, sorted by path.
pub const files = [_]File{
${files.map((path) => `    .{ .path = "${path}", .content_type = "${mime[path.split(".").at(-1) ?? ""]}", .bytes = @embedFile("${path}") },`).join("\n")}
};

/// The bytes of one file. Compiles only for a path that exists.
pub fn get(comptime path: []const u8) []const u8 {
    @setEvalBranchQuota(100_000);
    return inline for (files) |file| {
        if (comptime std.mem.eql(u8, file.path, path)) break file.bytes;
    } else @compileError("win2kcss has no file " ++ path);
}

test get {
    try std.testing.expect(std.mem.indexOf(u8, get("css/core.min.css"), ".win2k-window") != null);
    try std.testing.expect(std.mem.startsWith(u8, license, "MIT License"));
    for (files) |file| try std.testing.expect(file.bytes.len > 0);
}

const std = @import("std");
`;
}

if (import.meta.main) await build();
