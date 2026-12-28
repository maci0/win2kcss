/** Reads the type declarations of the modules into the module reference. */
import { escapeHtml, highlight, lines } from "./highlight.ts";

/** Order on the page, with the title of each module. */
const order: Record<string, string> = {
  enhance: "Everything at once",
  window: "Windows",
  desktop: "Desktop",
  taskbar: "Taskbar",
  dialog: "Dialogs",
  tip: "Tip of the Day",
  menu: "Menus",
  list: "Lists and icons",
  listview: "Large lists",
  expandlist: "Expanding list rows",
  transfer: "Dual lists",
  permissions: "Permission grids",
  arrange: "Arranging icons",
  tabs: "Tabs",
  tree: "Trees",
  spinner: "Spinners",
  splitter: "Panes",
  table: "Sorting",
  reorder: "Movable columns and toolbars",
  tooltip: "Tooltips",
  balloon: "Balloons",
  whatsthis: "What's This? help",
  switcher: "Alt+Tab",
  volume: "Volume control",
  media: "Media player bar",
  calendar: "Calendars and date fields",
  clock: "Analog clock and time zone map",
  combo: "Combo boxes",
  ip: "IP address fields",
  shortcut: "Shortcut key fields",
  file: "File fields",
  rename: "Renaming in place",
  overflow: "Toolbar overflow",
  tile: "Cascade and Tile",
  graph: "History graphs",
  diskmap: "Disk maps",
  screensaver: "Screen savers",
};

/** A doc comment as HTML, without its tags. An indented block is an example. */
function prose(comment: string): string {
  const rows = comment.split("\n").map((line) => line.replace(/^\s*\*? ?/, ""));
  const text = rows
    .join("\n")
    .replace(/(^|\s)@(?:param|returns|template|typedef|property)[\s\S]*$/, "")
    .trim();
  return text
    .split(/\n\s*\n/)
    .filter(Boolean)
    .map((part) =>
      part.startsWith("    ")
        ? ""
        : `<p>${escapeHtml(part.replace(/\s+/g, " ")).replace(/`([^`]+)`/g, "<code>$1</code>")}</p>`,
    )
    .join("\n");
}

/** Doc comments inside a type as line comments, without their tags. */
const lineComments = (type: string) =>
  type.replace(/([ \t]*)\/\*\*([\s\S]*?)\*\/(\s*)/g, (_, indent: string, comment: string, space: string) => {
    const text = comment
      .replace(/^\s*\* ?/gm, "")
      .replace(/@(?:param|returns)[\s\S]*$/, "")
      .replaceAll("`", "")
      .trim();
    if (!text) return indent;
    const sep = space.includes("\n") ? space : `\n${indent}`;
    return `${indent}// ${text}${sep}`;
  });

/** What `@returns [{type}] text` says, if it says something. */
const returns = (comment: string) => comment.match(/@returns (?:\{.+?\} )?([A-Z][^\n]*)/)?.[1];

export interface Module {
  name: string;
  html: string;
}

export async function modules(dir: string): Promise<Module[]> {
  const index = await Bun.file(`${dir}/index.js`).text();
  const names = new Set(
    [...index.matchAll(/export \{([^}]+)\}/g)].flatMap((m) => (m[1] ?? "").split(",").map((n) => n.trim())),
  );
  const out: Module[] = [];
  for (const [name, title] of Object.entries(order)) {
    const text = await Bun.file(`${dir}/${name}.d.ts`).text();
    const parts: string[] = [];
    for (const m of text.matchAll(
      /\/\*\*((?:(?!\*\/)[\s\S])*)\*\/\nexport declare (function|const) (\w+)([\s\S]*?);\n(?=\/\*\*|export|$)/g,
    )) {
      const [, comment = "", , fn = "", rest = ""] = m;
      if (!names.delete(fn)) continue;
      const signature = `${fn}${rest}`
        .replace(
          /\{ (?:signal|tasks|outline)(?:, (?:signal|tasks|outline))* \}\?: ((?:\w|[<>", ])+|\{\s*signal\?: AbortSignal;\s*\})/,
          "options?",
        )
        .replace(/ = \{\}/g, "")
        .replace(/, \}/g, " }");
      const result = returns(comment);
      parts.push(
        `<dt id="${fn}"><code>${lines(
          highlight(
            lineComments(signature).replace(/\n(?: {4})+/g, (indent) => indent.replaceAll("    ", "  ")),
            "js",
          ).replace(/[^\s<>]+(?: \|)? \{(?=\n)/g, '<span class="whole">$&</span>'), // no line with a lone brace
        )}</code></dt><dd>${prose(comment)}${result ? `<p>Returns ${escapeHtml(result.charAt(0).toLowerCase() + result.slice(1)).replace(/`([^`]+)`/g, "<code>$1</code>")}</p>` : ""}</dd>`,
      );
    }
    out.push({
      name,
      html: `<h2 id="module-${name}">${title}</h2><p><code>win2kcss/js/${name}.js</code></p><dl class="reference functions">${parts.join("\n")}</dl>`,
    });
  }
  if (names.size) throw new Error(`exports without a doc comment: ${[...names].join(", ")}`);
  return out;
}
