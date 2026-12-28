/**
 * Builds _site/: desktop, topic pages (expanding `x-*` tags), and `dist/`.
 * Fails if documented and defined classes, properties, or exports diverge.
 */
import { cp, mkdir, readdir, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build, minify, sheets, themes } from "./build.ts";
import { escapeHtml, highlight, type Language, lines } from "./highlight.ts";
import { modules } from "./modules.ts";
import { sizes } from "./sizes.ts";

const root = fileURLToPath(new URL("..", import.meta.url));
const out = `${root}_site`;
const base = "https://maci0.github.io/win2kcss/";
const read = (path: string) => Bun.file(`${root}${path}`).text();

interface Topic {
  slug: string;
  title: string;
  section: string;
  description: string;
  body: string;
}

const kilobytes = (bytes: number) => `${(bytes / 1024).toFixed(1)}\u00a0KB`;
const slugify = (text: string) =>
  text
    .replace(/<[^>]+>|&\w+;/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

async function topics(): Promise<Topic[]> {
  const files = (await readdir(`${root}site/topics`)).sort();
  return Promise.all(
    files.map(async (file) => {
      const text = await read(`site/topics/${file}`);
      const head = text.match(/^<!-- title: (.+?) \| section: (.+?) \| description: (.+?) -->\n/);
      if (!head) throw new Error(`${file}: the first line must name title, section and description`);
      const [line, title = "", section = "", description = ""] = head;
      const slug = file.replace(/^\d+-|\.html$/g, "");
      return { slug, title, section, description, body: text.slice(line.length) };
    }),
  );
}

/** Inline styles of the examples, moved to classes: the site's policy blocks style attributes. */
class Styles {
  readonly #names = new Map<string, string>();

  extract(html: string): string {
    return html.replace(/<[a-z][^>]* style="([^"]*)"[^>]*>/g, (tag, style: string) => {
      const name = this.#names.get(style) ?? `x${this.#names.size + 1}`;
      this.#names.set(style, name);
      const bare = tag.replace(` style="${style}"`, "");
      return / class="/.test(bare)
        ? bare.replace(/ class="/, ` class="${name} `)
        : bare.replace(/^<[a-z][a-z0-9-]*/, (start) => `${start} class="${name}"`);
    });
  }

  /** `:root` and the doubled class stand in for the weight of a style attribute. */
  sheet(): string {
    return [...this.#names].map(([style, name]) => `:root .${name}.${name} { ${style} }\n`).join("");
  }
}

const code = (text: string, language: Language) =>
  `<div class="code" data-language="${language}"><pre tabindex="0" role="group" aria-label="${language} code"><code>${lines(highlight(text.trim(), language))}</code></pre></div>`;

const listTable = (label: string, head: string[], body: string) =>
  `<div class="win2k-listview" tabindex="0" role="region" aria-label="${label}"><table class="win2k-table">
<thead><tr>${head.map((cell) => `<th scope="col">${cell}</th>`).join("")}</tr></thead>${body}</table></div>`;

const table = (label: string, head: string[], rows: string[][]) =>
  listTable(
    label,
    head,
    `\n<tbody>${rows.map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join("")}</tr>`).join("\n")}</tbody>`,
  );

const sheetNotes: Record<string, string> = {
  tokens: "Colors, edges, glyphs and metrics as custom properties",
  core: "Windows, menus, dialogs, buttons, fields, check boxes, scroll bars",
  shell: "Desktop, icons, taskbar and Start menu",
  controls:
    "Tabs, list boxes, expanding rows, permission grids, progress bars, trackbars, media bar, spinners, switches, segmented strips, split buttons, badges, balloons, console text",
  listview: "Columns for any number of rows",
  pickers: "Calendar, date field, combo box list, IP address, file field, drop area",
  displays: "Gauge, history graph, pie, disk stripes, partitions, analog clock, time zone map",
  screens: "Logon banner, startup screen, blue screen, flying paper, screen saver monitor",
  extras:
    "Rubber band, balloon over the tray, What's This? help, personalized menus, resizable taskbar, Alt+Tab window, volume control, windows in a window, palettes",
  explorer:
    "Toolbars, rebar, panes, management console, trees, list views, thumbnails, headers, information pane and status bars",
  dialogs:
    "Message box, details, step list, dual list, Tip of the Day, wizard, and file, font, color and page setup dialogs",
  cursors: "Pointers, resize arrows and the rest",
  native: "The same look for plain elements without classes",
  "win2k-core": "Core bundle: tokens, core, shell, controls, explorer, dialogs, cursors",
  win2k: "All of the above except native.css",
  xp: "Windows XP's classic look, after win2k.css",
  dark: "A dark color scheme, after win2k.css",
};

const cssCache = new Map<string, Promise<string>>();
const readCss = (sheet: string) => {
  let cached = cssCache.get(sheet);
  if (!cached) {
    cached = read(`src/css/${sheet}.css`).then((css) => css.replace(/\/\*[\s\S]*?\*\//g, ""));
    cssCache.set(sheet, cached);
  }
  return cached;
};

/** Names in the stylesheets, with the first sheet where one of the patterns finds each; earlier patterns win. */
async function defined(...patterns: RegExp[]): Promise<Map<string, string>> {
  const names = [...sheets, ...themes];
  const texts = await Promise.all(names.map(readCss));
  const found = new Map<string, string>();
  for (const pattern of patterns) {
    for (let i = 0; i < names.length; i++) {
      const sheet = names[i] as string;
      for (const [, name = ""] of (texts[i] as string).matchAll(pattern)) if (!found.has(name)) found.set(name, sheet);
    }
  }
  return found;
}

/** Throws when the documented and the existing names differ. */
function compare(kind: string, documented: Iterable<string>, existing: Iterable<string>): void {
  const [a, b] = [new Set(documented), new Set(existing)];
  const missing = [...b.difference(a)].map((name) => `${name} is not documented`);
  const stale = [...a.difference(b)].map((name) => `${name} is documented but does not exist`);
  const problems = [...missing, ...stale];
  if (problems.length) throw new Error(`${kind}:\n  ${problems.join("\n  ")}`);
}

export async function site(): Promise<void> {
  const { version } = await Bun.file(`${root}package.json`).json();
  const all = await topics();
  const gzip = await sizes();
  const styles = new Styles();
  const icons = (await readdir(`${root}src/icons`)).map((file) => file.replace(".svg", "")).sort();
  const exported = await modules(`${root}dist/js`);

  const classes = new Map<string, { topic: Topic; use: string }>();
  for (const topic of all) {
    for (const [, name = "", use = ""] of topic.body.matchAll(
      /<dt><code>(win2k-[\w-]+)<\/code><\/dt><dd>(.*?)<\/dd>/g,
    )) {
      if (classes.has(name)) throw new Error(`${name} is documented twice`);
      classes.set(name, { topic, use });
    }
  }
  // A selector of just the class is its main rule.
  const sheetOf = await defined(
    /^\.(win2k-[\w-]+)(?= \{|,)/gm,
    /^ *:where\(\.(win2k-[\w-]+)\)(?= \{)/gm,
    /\.(win2k-[\w-]+)/g,
  );
  const modes = ["win2k-accurate", "win2k-accessible"];
  compare("classes", [...classes.keys(), ...modes], sheetOf.keys());

  const properties = await defined(/(--(?:sys|win2k)-[\w-]+)(?=\s*[:,)])/g);
  const defaults = new Map<string, string>();
  for (const sheet of ["cursors", "tokens"]) {
    const css = (await readCss(sheet)).replace(/@media \(forced-colors[\s\S]*?\n\}/g, "");
    for (const [, name = "", value = ""] of css.matchAll(/(--(?:sys|win2k)-[\w-]+):\s*([^;]+);/g)) {
      if (!defaults.has(name)) defaults.set(name, value.replace(/\s+/g, " ").trim());
    }
  }
  const described = all.flatMap((t) => [...t.body.matchAll(/<x-property name="([^"]+)">/g)].map((m) => m[1] ?? ""));
  compare("custom properties", described, properties.keys());

  const shown = all.flatMap((t) =>
    [...t.body.matchAll(/<x-icons>([\w\s-]+)</g)].flatMap((m) => m[1]?.trim().split(/\s+/).filter(Boolean) ?? []),
  );
  compare("icons", shown, icons);

  const property = (name: string, use: string) => {
    const value = defaults.get(name) ?? "";
    const chip = /^#[0-9a-f]{6}$/.test(value)
      ? `<i class="chip ${styles.extract(`<i style="background: ${value}">`).slice(10, -2)}"></i> `
      : "";
    const shown =
      value.length > 40 || !value
        ? ""
        : `${chip}<code class="${value.length > 20 ? "short" : "whole"}">${escapeHtml(value)}</code>`;
    return { name, shown, use };
  };

  const expand: [RegExp, (...groups: string[]) => string | Promise<string>][] = [
    [/<x-version><\/x-version>/g, () => version],
    [/<x-count icons><\/x-count>/g, () => String(icons.length)],
    [
      /<x-code lang="(\w+)">([\s\S]*?)<\/x-code>/g,
      (language, text) =>
        code(
          text.replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&quot;", '"').replaceAll("&amp;", "&"),
          language as Language,
        ),
    ],
    [
      /<x-example name="([\w-]+)"( script)?><\/x-example>/g,
      async (name, script) => {
        const markup = await read(`site/examples/${name}.html`);
        const live = styles.extract(markup).replaceAll('"icons/', '"../../dist/icons/');
        const js = script ? code(await read(`site/examples/${name}.js`), "js") : "";
        const run = script ? `<script type="module" src="../../examples/${name}.js"></script>` : "";
        return `<div class="example"><div class="demo">${live}</div>${code(markup, "html")}${js}${run}</div>`;
      },
    ],
    [
      /<x-sizes><\/x-sizes>/g,
      () =>
        table(
          "Stylesheets",
          ["Sheet", "Contents", "Size"],
          Object.entries(sheetNotes).map(([name, note]) => [
            `<code>${name}.min.css</code>`,
            note,
            kilobytes(gzip.get(`css/${name}`) ?? 0),
          ]),
        ),
    ],
    [
      /<x-edges><\/x-edges>/g,
      () =>
        `<div class="edges">${["raised", "pressed", "frame", "sunken", "etched", "raised-thin", "sunken-thin"]
          .map((name) => `<div class="edge edge-${name}"><code>--win2k-${name}</code></div>`)
          .join("")}</div>`,
    ],
    [
      /<x-classes><\/x-classes>/g,
      () =>
        table(
          "Classes",
          ["Class", "Use", "Sheet"],
          [...classes]
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([name, { topic, use }]) => [
              `<a href="../${topic.slug}/#${name}"><code>${name}</code></a>`,
              use,
              `${sheetOf.get(name) ?? "core"}.css`,
            ]),
        ),
    ],
    [
      /<x-properties>([\s\S]*?)<\/x-properties>/g,
      (body) => {
        const rows = [...body.matchAll(/<x-property name="([^"]+)">(.*?)<\/x-property>/g)].map(
          ([, name = "", use = ""]) => property(name, use),
        );
        const any = rows.some(({ shown }) => shown);
        return listTable(
          "Custom properties",
          any ? ["Property", "Default", "Use"] : ["Property", "Use"],
          `<tbody>${rows
            .map(
              ({ name, shown, use }) =>
                `<tr id="${name.slice(2)}"><td><code>${name}</code></td>${any ? `<td>${shown}</td>` : ""}<td>${use}</td></tr>`,
            )
            .join("\n")}</tbody>`,
        );
      },
    ],
    [/<x-modules><\/x-modules>/g, () => exported.map((m) => m.html).join("\n")],
    [
      /<x-icons>([\w\s-]+)<\/x-icons>/g,
      (names) =>
        `<ul class="icons">${names
          .trim()
          .split(/\s+/)
          .filter(Boolean)
          .map(
            (name) =>
              `<li><img src="../../dist/icons/${name}.svg" width="32" height="32" loading="lazy" decoding="async" alt=""><code>${name}</code></li>`,
          )
          .join("")}</ul>`,
    ],
  ];

  const render = async (body: string) => {
    let html = body;
    for (const [pattern, replace] of expand) {
      const done = await Promise.all(
        [...html.matchAll(pattern)].map((m) => replace(...m.slice(1).map((g) => g ?? ""))),
      );
      html = html.replace(pattern, () => done.shift() ?? "");
    }
    const seenIds = new Set<string>();
    const uniqueId = (raw: string) => {
      let id = slugify(raw);
      if (raw.includes(":") && seenIds.has(id)) id = `event-${id}`;
      while (seenIds.has(id)) id += "-2";
      seenIds.add(id);
      return id;
    };
    return (
      html
        .replace(
          /<code>((?:&\w+;|[^<&]){1,36})<\/code>/g,
          (_, text) => `<code class="${text.replace(/&\w+;/g, "&").length > 20 ? "short" : "name"}">${text}</code>`,
        )
        .replace(
          /<dt>(<code[^>]*>([\w:-]+)<\/code>)<\/dt>/g,
          (_, code, name) => `<dt id="${uniqueId(name)}">${code}</dt>`,
        )
        // Browsers break lines at hyphens. A name stays whole, and a long property breaks after its first word at the earliest.
        .replace(/(?<=<code(?: class="short")?>)[^<]*-\w[^<]*(?=<\/code>)/g, (text) =>
          text.replace(/--[\w-]{1,18}(?![\w-])|--\w+|(?<![\w-])\w+(?:-\w+)+/g, '<span class="name">$&</span>'),
        )
        .replace(
          /(?<=<code(?: class="short")?>)(\{ \w+,?)([^<]*?)(\w+ \})(?=<\/code>)/g,
          '<span class="name">$1</span>$2<span class="name">$3</span>',
        )
        .replace(/<h2>(.*?)<\/h2>/g, (_, text) => `<h2 id="${uniqueId(text)}">${text}</h2>`)
    );
  };

  const grouped = [...Map.groupBy(all, (topic) => topic.section)];
  const contents = (current: Topic) =>
    grouped
      .map(
        ([section, items]) =>
          `<li><details open><summary class="win2k-tree-label"><img src="../../dist/icons/help.svg" width="16" height="16" alt=""> ${escapeHtml(section)}</summary><ul>
${items
  .map(
    (topic) =>
      `<li><a class="win2k-tree-label" href="../${topic.slug}/"${topic === current ? ' aria-current="page"' : ""}><img src="../../dist/icons/text.svg" width="16" height="16" alt=""> ${escapeHtml(topic.title)}</a></li>`,
  )
  .join("\n")}</ul></details></li>`,
      )
      .join("\n");

  await rm(out, { recursive: true, force: true });
  await Promise.all([
    mkdir(`${out}/css`, { recursive: true }),
    mkdir(`${out}/examples`, { recursive: true }),
    mkdir(`${out}/js`, { recursive: true }),
  ]);

  const [siteCssFiles, exampleFiles, template, indexTpl, notFoundTpl, hasSocial] = await Promise.all([
    readdir(`${root}site/css`),
    readdir(`${root}site/examples`),
    read("site/topic.html"),
    read("site/index.html"),
    read("site/404.html"),
    Bun.file(`${root}site/social.png`).exists(),
  ]);

  const staticJobs: Promise<unknown>[] = [
    cp(`${root}dist`, `${out}/dist`, { recursive: true }),
    cp(`${root}site/icons`, `${out}/icons`, { recursive: true }),
    ...siteCssFiles
      .filter((file) => file.endsWith(".css"))
      .map(async (file) => {
        const css = await read(`site/css/${file}`);
        return Bun.write(`${out}/css/${file}`, minify(file.replace(/\.css$/, ""), css));
      }),
    ...exampleFiles
      .filter((file) => file.endsWith(".js"))
      .map(async (file) => {
        const js = await read(`site/examples/${file}`);
        return Bun.write(`${out}/examples/${file}`, js.replaceAll('from "win2kcss"', 'from "../dist/js/index.min.js"'));
      }),
  ];
  if (hasSocial) staticJobs.push(cp(`${root}site/social.png`, `${out}/social.png`));

  const toolLink = (topic: Topic | undefined, label: string, icon: string, rel: string) =>
    topic
      ? `<a class="win2k-tool" rel="${rel}" href="../${topic.slug}/" title="${escapeHtml(topic.title)}"><img src="../../dist/icons/${icon}.svg" alt=""> ${label}</a>`
      : "";
  // Render sequentially for deterministic Styles class names (x1..xN), then write in parallel.
  const topicWrites: Promise<number>[] = [];
  for (const [i, topic] of all.entries()) {
    const values: Record<string, string> = {
      version,
      title: escapeHtml(topic.title),
      description: escapeHtml(topic.description),
      url: `${base}docs/${topic.slug}/`,
      image: `${base}social.png`,
      contents: contents(topic),
      previous: toolLink(all[i - 1], "Previous", "back", "prev"),
      next: toolLink(all[i + 1], "Next", "forward", "next"),
      body: await render(topic.body),
    };
    topicWrites.push(Bun.write(`${out}/docs/${topic.slug}/index.html`, fill(template, values)));
  }
  const first = all[0]?.slug;
  const pageWrites = [
    Bun.write(`${out}/docs/demo.css`, styles.sheet()),
    Bun.write(
      `${out}/docs/index.html`,
      `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<title>win2kcss Help</title>\n<meta http-equiv="refresh" content="0; url=${first}/">\n<link rel="canonical" href="${base}docs/${first}/">\n</head>\n<body><p><a href="${first}/">win2kcss Help</a></p></body>\n</html>\n`,
    ),
  ];

  const values: Record<string, string> = {
    version,
    url: base,
    image: `${base}social.png`,
    icons: String(icons.length),
    ...Object.fromEntries([...gzip].map(([name, size]) => [`size:${name}`, kilobytes(size)])),
    topics: grouped
      .map(
        ([section, items]) =>
          `<tbody data-section="${section}">${items
            .map(
              (topic) =>
                `<tr><td><img src="dist/icons/text.svg" loading="lazy" decoding="async" alt=""><a class="win2k-listview-label" href="docs/${topic.slug}/">${topic.title}</a></td><td title="${escapeHtml(topic.description)}">${topic.description}</td></tr>`,
            )
            .join("\n")}</tbody>`,
      )
      .join("\n"),
  };
  const urls = [base, ...all.map((topic) => `${base}docs/${topic.slug}/`)];
  await Promise.all([
    ...staticJobs,
    ...topicWrites,
    ...pageWrites,
    Bun.write(`${out}/index.html`, fill(indexTpl, values)),
    Bun.write(`${out}/404.html`, fill(notFoundTpl, values)),
    Bun.write(
      `${out}/sitemap.xml`,
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((url) => `<url><loc>${url}</loc></url>`).join("\n")}\n</urlset>\n`,
    ),
  ]);

  /** Bundle/minify site scripts after file writes to avoid Bun.build threadpool contention. */
  const bundleResult = await Bun.build({
    entrypoints: [`${root}site/js/desktop.ts`, `${root}site/js/docs.ts`, `${root}site/js/restore.ts`],
    outdir: `${out}/js`,
    target: "browser",
    minify: true,
    plugins: [
      {
        name: "win2kcss-local",
        setup(b) {
          b.onResolve({ filter: /^win2kcss$/ }, () => ({ path: `${root}dist/js/index.js` }));
          b.onLoad({ filter: /\/dist\/js\/dialog\.js$/ }, async ({ path }) => ({
            contents: (await Bun.file(path).text()).replaceAll("../icons/", "../dist/icons/"),
            loader: "js",
          }));
        },
      },
    ],
  });
  if (!bundleResult.success) throw new AggregateError(bundleResult.logs, "site js bundle failed");
  console.log(
    `_site: ${all.length} topics, ${classes.size} classes, ${described.length} properties, ${icons.length} icons`,
  );
}

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{\{([\w:/+-]+)\}\}/g, (_, name: string) => {
    const value = values[name];
    if (value === undefined) throw new Error(`no value for {{${name}}}`);
    return value;
  });
}

if (import.meta.main) {
  if (!process.argv.includes("--built")) await build();
  await site();
}
