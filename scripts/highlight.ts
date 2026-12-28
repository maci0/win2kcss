/** Colors for the code samples: one pass with one expression per language. */

export type Language = "html" | "css" | "js" | "sh";

export const escapeHtml = (text: string) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

const words = 'import|from(?= ")|export|const|let|await|async|for|of|if|return|new|function|try|void|true|false|null';

/** Named groups become class names: c comment, s string, k keyword, t tag, a attribute. */
const grammar: Record<Language, RegExp> = {
  html: /(?<c><!--[\s\S]*?-->)|(?<t><!?\/?[a-z][a-z0-9-]*|\/?>)|(?<a>(?<=\s)[a-z][\w-]*(?=[\s=>])(?=[^<>]*>))|(?<s>"[^"]*"(?=[^<>]*>))/gi,
  css: /(?<c>\/\*[\s\S]*?\*\/)|(?<s>"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(?<a>--[\w-]+|(?<=[{;]\s*)[\w-]+(?=:\s))/g,
  js: new RegExp(
    `(?<c>//.*|/\\*[\\s\\S]*?\\*/)|(?<s>"(?:\\\\.|[^"\\\\\\n])*"|'(?:\\\\.|[^'\\\\\\n])*'|\`(?:\\\\.|[^\`\\\\])*\`)|(?<k>\\b(?:${words})\\b)`,
    "g",
  ),
  sh: /(?<c>^#.*)/gm,
};

const wbr = '<wbr class="b">';

/** Escaped text in which a name breaks at no hyphen, and a path after its slashes. */
const escapeCode = (text: string) =>
  escapeHtml(text)
    .replace(/-{0,2}[\w.]+(?:-[\w.]+)+/g, '<span class="n">$&</span>')
    .replace(/(?<=\w)\/(?=[a-z<])/gi, "/<wbr>")
    .replace(/(?<=\w)\((?=\w+\.)/g, `(${wbr}`);

export function highlight(text: string, language: Language): string {
  let html = "";
  let at = 0;
  for (const match of text.matchAll(grammar[language])) {
    const [kind, token = ""] = Object.entries(match.groups ?? {}).find(([, value]) => value !== undefined) ?? [];
    // Tags and attributes break nowhere, by the style sheet.
    const escaped = kind === "t" || kind === "a" ? escapeHtml : escapeCode;
    // A token of several lines gets a span on each: lines are elements too.
    const spans = token.split("\n").map((line) => `<span class="${kind}">${escaped(line)}</span>`);
    const before = text.slice(at, match.index);
    at = match.index + token.length;
    // Where a phone may break a line: before a string or a property in parentheses, and after a tag.
    html += escapeCode(before) + (kind === "s" && before.endsWith("(") ? wbr : "") + spans.join("\n");
    if (kind === "t" && token.endsWith(">") && /[\w&<]/.test(text[at] ?? "")) html += wbr;
  }
  return html + escapeCode(text.slice(at));
}

/** Wraps each line with an indent class so wrapped continuations align below their start. */
export function lines(html: string): string {
  return html
    .split("\n")
    .map((line, i, all) => {
      const indent = Math.min(12, line.match(/^(?:<[^>]*>)?( *)/)?.[1]?.length ?? 0);
      return `<span class="line${indent ? ` in${indent}` : ""}">${line}${i < all.length - 1 ? "\n" : ""}</span>`;
    })
    .join("");
}
