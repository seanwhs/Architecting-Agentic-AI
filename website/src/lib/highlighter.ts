// Tiny regex highlighter for TS/JS, Python, JSON and bash snippets used in the
// reader. Zero dependencies; output is HTML with span classes hl-<kind>.
// Escapes everything first, so the HTML is safe for arbitrary content.

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

type Rule = { kind: string; re: RegExp };

const TS_RULES: Rule[] = [
  { kind: "comment", re: /\/\/[^\n]*|\/\*[\s\S]*?\*\//y },
  { kind: "string", re: /"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`/y },
  { kind: "keyword", re: /\b(?:import|export|from|interface|type|class|extends|implements|const|let|var|function|return|if|else|while|for|in|of|new|this|public|private|readonly|async|await|throw|try|catch|finally|switch|case|break|continue|default|as|void|null|undefined|true|false|static|enum|super)\b/y },
  { kind: "type", re: /\b(?:string|number|boolean|Record|Array|Promise|Map|Set|unknown|never|object)\b/y },
  { kind: "func", re: /\b[a-zA-Z_$][\w$]*(?=\s*\()/y },
  { kind: "number", re: /\b\d+(?:\.\d+)?\b/y },
];

const PY_RULES: Rule[] = [
  { kind: "comment", re: /#[^\n]*/y },
  { kind: "string", re: /"""[\s\S]*?"""|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/y },
  { kind: "keyword", re: /\b(?:def|class|import|from|return|if|elif|else|while|for|in|not|and|or|with|as|try|except|finally|raise|lambda|None|True|False|self|yield|pass)\b/y },
  { kind: "func", re: /\b[a-zA-Z_][\w]*(?=\s*\()/y },
  { kind: "number", re: /\b\d+(?:\.\d+)?\b/y },
];

const JSON_RULES: Rule[] = [
  { kind: "key", re: /"(?:[^"\\]|\\.)*"(?=\s*:)/y },
  { kind: "string", re: /"(?:[^"\\]|\\.)*"/y },
  { kind: "number", re: /-?\b\d+(?:\.\d+)?\b/y },
  { kind: "keyword", re: /\b(?:true|false|null)\b/y },
];

const SH_RULES: Rule[] = [
  { kind: "comment", re: /#[^\n]*/y },
  { kind: "keyword", re: /\b(?:cd|npm|npx|node|git|grep|ls|echo|soffice|pdftoppm|python3|rm|mkdir|serve|export)\b/y },
  { kind: "string", re: /"(?:[^"\\\n]|\\.)*"/y },
];

function highlightWith(code: string, rules: Rule[]): string {
  let out = "";
  let pos = 0;
  const n = code.length;
  outer: while (pos < n) {
    for (const rule of rules) {
      rule.re.lastIndex = pos;
      const m = rule.re.exec(code);
      if (m && m.index === pos) {
        if (m[0].length === 0) continue;
        out += `<span class="hl-${rule.kind}">${esc(m[0])}</span>`;
        pos += m[0].length;
        continue outer;
      }
    }
    out += esc(code[pos]);
    pos += 1;
  }
  return out;
}

export type Lang = "ts" | "typescript" | "python" | "py" | "json" | "bash" | "sh" | "text";

export function highlight(code: string, lang: Lang = "ts"): string {
  switch (lang) {
    case "ts":
    case "typescript":
      return highlightWith(code, TS_RULES);
    case "python":
    case "py":
      return highlightWith(code, PY_RULES);
    case "json":
      return highlightWith(code, JSON_RULES);
    case "bash":
    case "sh":
      return highlightWith(code, SH_RULES);
    default:
      return esc(code);
  }
}
