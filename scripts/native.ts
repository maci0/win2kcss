/** Generates native.css by retargeting `win2k-*` rules to bare elements inside opted-in subtrees. */
import { type Selector, type SelectorComponent, transform } from "lightningcss";

const scope = ':where(.win2k, [data-theme="win2k"])';
const inputs = (...types: string[]) => `input:is(${types.map((t) => `[type="${t}"]`).join(", ")})`;

/** Class name to the elements that stand in for it. */
export const elements: Record<string, string> = {
  "win2k-window": "dialog[open]",
  "win2k-button": `button:not([role="switch"]), ${inputs("button", "submit", "reset")}`,
  "win2k-edit": `input:not([type]), textarea, ${inputs("text", "search", "email", "url", "tel", "password", "number", "date", "time")}`,
  "win2k-select": "select:not([multiple], [size])",
  "win2k-listbox": "select:is([multiple], [size])",
  "win2k-checkbox": 'input[type="checkbox"]:not([role="switch"])',
  "win2k-switch": 'input[type="checkbox"][role="switch"], button[role="switch"]',
  "win2k-radio": 'input[type="radio"]',
  "win2k-label": 'label:has(> :is(input:is([type="checkbox"], [type="radio"]), button[role="switch"]))',
  "win2k-groupbox": "fieldset",
  "win2k-disclosure": "details",
  "win2k-kbd": "kbd",
  "win2k-separator": "hr",
  "win2k-progress": "progress",
  "win2k-trackbar": 'input[type="range"]',
  "win2k-color": 'input[type="color"]',
  "win2k-table": "table",
};

/** Parses every selector in a list with one lightningcss transform call. */
function parseAll(selectors: string[]): Selector[] {
  let found: Selector[] = [];
  transform({
    filename: "selector.css",
    code: Buffer.from(`${selectors.join(",")}{color:red}`),
    visitor: {
      Rule: {
        style(rule) {
          found = rule.value.selectors;
        },
      },
    },
  });
  if (found.length !== selectors.length) throw new Error("selector count mismatch");
  return found;
}

const entries = Object.entries(elements);
const parsed = parseAll([
  ...entries.map(([, list]) => `:where(${scope} :is(${list}):not([class*="win2k-"]))`),
  ...entries.map(([, list]) => `:where(:is(${list}):not([class*="win2k-"]))`),
]);
const targets = new Map(entries.map(([name], i) => [name, parsed[i]?.[0] as SelectorComponent]));
const innerTargets = new Map(entries.map(([name], i) => [name, parsed[entries.length + i]?.[0] as SelectorComponent]));

type Result = { selector: Selector; mapped: boolean } | undefined;

/** The retargeted selector, or undefined when it needs a class nothing stands in for. */
function retarget(selector: Selector, nested = false): Result {
  let mapped = false;
  const out: Selector = [];
  for (const part of selector) {
    if (part.type === "class" && part.name.startsWith("win2k-")) {
      const target = (nested ? innerTargets : targets).get(part.name);
      if (!target) return;
      mapped = true;
      out.push(target);
    } else if (part.type === "attribute" && part.name === "class") {
      return;
    } else if (part.type === "pseudo-class" && (part.kind === "is" || part.kind === "where" || part.kind === "has")) {
      const inner = part.selectors
        .map((s) => retarget(s, nested || (part.kind === "has" && mapped)))
        .filter((r) => r !== undefined);
      if (inner.length === 0) return;
      mapped ||= inner.some((r) => r.mapped);
      out.push({ ...part, selectors: inner.map((r) => r.selector) });
    } else if (part.type === "pseudo-class" && part.kind === "not") {
      const inner = part.selectors.map((s) => retarget(s, true)).filter((r) => r !== undefined);
      if (inner.length === 0) return;
      out.push({ ...part, selectors: inner.map((r) => r.selector) });
    } else {
      out.push(part);
    }
  }
  return { selector: out, mapped };
}

/** Wraps the non-pseudo-element prefix in `:where()` so generated rules stay zero-specificity. */
function zeroWeight(selector: Selector): Selector {
  const split = selector.findIndex((part) => part.type === "pseudo-element");
  const head = split < 0 ? selector : selector.slice(0, split);
  const tail = split < 0 ? [] : selector.slice(split);
  if (head.length === 0) return selector;
  if (head.length === 1 && head[0]?.type === "pseudo-class" && head[0].kind === "where") return selector;
  return [{ type: "pseudo-class", kind: "where", selectors: [head] } as SelectorComponent, ...tail];
}

const mappedClass = new RegExp(`\\.(?:${Object.keys(elements).join("|")})(?![\\w-])`);

/** The selector list after retargeting, or undefined when nothing is left. */
function retargetList(selectors: string): string | undefined {
  if (!mappedClass.test(selectors)) return;
  let kept = 0;
  const { code } = transform({
    filename: "selector.css",
    code: Buffer.from(`${selectors}{color:red}`),
    visitor: {
      Rule: {
        style(rule) {
          const results = rule.value.selectors.map((s) => retarget(s)).filter((r) => r?.mapped);
          kept = results.length;
          return kept
            ? {
                ...rule,
                value: {
                  ...rule.value,
                  selectors: results.map((r) => zeroWeight((r as { selector: Selector }).selector)),
                },
              }
            : [];
        },
      },
    },
  });
  if (kept > 0) return code.toString().replace(/\s*\{[^{}]*\}\s*$/, "");
}

/** Splits comment-free CSS into prelude and body pairs, one level deep. */
function* blocks(css: string): Generator<[prelude: string, body: string]> {
  let depth = 0;
  let quote = "";
  let start = 0;
  let open = 0;
  for (let i = 0; i < css.length; i++) {
    const c = css[i] as string;
    if (quote) {
      if (c === "\\") i++;
      else if (c === quote) quote = "";
    } else if (c === '"' || c === "'") {
      quote = c;
    } else if (c === "{") {
      if (depth++ === 0) open = i;
    } else if (c === "}" && --depth === 0) {
      yield [css.slice(start, open).trim(), css.slice(open + 1, i).trim()];
      start = i + 1;
    }
  }
}

function convert(css: string): string {
  let out = "";
  for (const [prelude, body] of blocks(css)) {
    if (prelude.startsWith("@keyframes")) {
      if (body) out += `${prelude} {\n  ${body}\n}\n`;
    } else if (prelude.startsWith("@")) {
      const inner = convert(body);
      if (inner) out += `${prelude} {\n${inner}}\n`;
    } else {
      const selectors = retargetList(prelude);
      if (selectors) out += `${selectors} {\n  ${body}\n}\n`;
    }
  }
  return out;
}

export function nativeSheet(sheets: ReadonlyMap<string, string>): string {
  const source = ["core", "controls", "explorer", "dialogs"].map((name) => sheets.get(name) ?? "").join("\n");
  const progressToken = (sheets.get("controls") ?? "").match(/--win2k-progress:\s*[\s\S]*?;/)?.[0] ?? "";
  return `/*
 * win2kcss native: the component rules for plain elements, inside anything
 * with the class win2k or data-theme="win2k". Generated from the class sheets.
 * Needs core.css. Elements that carry a win2k-* class keep their own rules, and
 * the selectors weigh nothing, so any class of yours wins.
 */

${progressToken ? `:where(:root, .win2k, [data-theme="win2k"]) {\n  ${progressToken}\n}\n` : ""}${convert(source.replace(/\/\*[\s\S]*?\*\//g, ""))}:where(.win2k, [data-theme="win2k"]) :where(select:is([multiple], [size]):not([class*="win2k-"]) option) {
  padding: 1px 3px;
  background-color: var(--sys-window);
  color: var(--sys-window-text);
}
:where(.win2k, [data-theme="win2k"]) :where(select:is([multiple], [size]):not([class*="win2k-"]) option:checked) {
  background: var(--sys-sel) linear-gradient(var(--sys-sel) 0 0);
  color: var(--sys-sel-text);
}
@media (forced-colors: active) {
  :where(:where(.win2k, [data-theme="win2k"]) button:not([class*="win2k-"]):is([aria-pressed="true"], [aria-current]:not([aria-current="false"]))) {
    background: Highlight;
    color: HighlightText;
    text-shadow: none;
    forced-color-adjust: none;
  }
}
:where(:where(.win2k, [data-theme="win2k"]) :is([hidden], dialog:not([open]), [popover]:not(:popover-open))) {
  display: none;
}
`;
}
