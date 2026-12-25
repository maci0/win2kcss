/** Colors for the code samples: one pass with one expression per language. */

export type Language = "html" | "css" | "js" | "zig" | "sh";

export const escapeHtml = (text: string) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

const words = "import|from|export|const|let|await|async|for|of|if|return|new|function|try|void|true|false|null";

/** Named groups become class names: c comment, s string, k keyword, t tag, a attribute. */
const grammar: Record<Language, RegExp> = {
  html: /(?<c><!--[\s\S]*?-->)|(?<t><!?\/?[a-z][a-z0-9]*|\/?>)|(?<a>\s[a-z][\w-]*(?==)|(?<=\s)(?:disabled|checked|open|hidden|autofocus|selected)(?=[\s>]))|(?<s>"[^"]*")/gi,
  css: /(?<c>\/\*[\s\S]*?\*\/)|(?<s>"[^"]*")|(?<a>--[\w-]+|(?<=[{;]\s*)[\w-]+(?=:\s))/g,
  js: new RegExp(`(?<c>//.*|/\\*[\\s\\S]*?\\*/)|(?<s>"[^"\\n]*"|\`[^\`]*\`)|(?<k>\\b(?:${words})\\b)`, "g"),
  zig: new RegExp(`(?<c>//.*)|(?<s>"[^"\\n]*")|(?<k>\\b(?:${words})\\b|@\\w+)`, "g"),
  sh: /(?<c>^#.*)/gm,
};

export function highlight(text: string, language: Language): string {
  let html = "";
  let at = 0;
  for (const match of text.matchAll(grammar[language])) {
    const [kind, token = ""] = Object.entries(match.groups ?? {}).find(([, value]) => value !== undefined) ?? [];
    html += `${escapeHtml(text.slice(at, match.index))}<span class="${kind}">${escapeHtml(token)}</span>`;
    at = match.index + token.length;
  }
  return html + escapeHtml(text.slice(at));
}
