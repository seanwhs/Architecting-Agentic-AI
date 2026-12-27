import * as React from "react";
import { highlight, type Lang } from "../lib/highlighter";

const BASE = import.meta.env.BASE_URL;

/** Rigor mode semantics (persisted by the Reader):
 *  - applied:   deep-dive asides hidden; lab/verification cues highlighted
 *  - analytical: everything visible, no emphasis
 *  - deepdive:  everything visible; deep-dive material emphasized */
export type RigorMode = "applied" | "analytical" | "deepdive";

function langFromFence(lang: string | undefined): Lang {
  const l = (lang ?? "").toLowerCase();
  if (l === "ts" || l === "typescript") return "ts";
  if (l === "python" || l === "py") return "python";
  if (l === "json") return "json";
  if (l === "bash" || l === "sh" || l === "shell") return "bash";
  return "text";
}

interface InlineProps {
  text: string;
}

export function Inline({ text }: InlineProps): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let key = 0;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) nodes.push(text.slice(last, m.index));
    const tok = m[0];
    if (tok.startsWith("**")) {
      nodes.push(<strong key={key++}>{tok.slice(2, -2)}</strong>);
    } else if (tok.startsWith("`")) {
      nodes.push(
        <code key={key++} className="rounded bg-slate-800 px-1 py-0.5 font-mono text-[0.85em] text-teal-300">
          {tok.slice(1, -1)}
        </code>,
      );
    } else {
      nodes.push(<em key={key++}>{tok.slice(1, -1)}</em>);
    }
    last = m.index + tok.length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

function paragraphClass(text: string, rigor: RigorMode): string {
  const lower = text.toLowerCase();
  const isDeep = /\bdeep-dive\b/.test(lower);
  const isCue = /(the verification|lab\b|demo cue|checkpoint)/.test(lower);
  let cls = "my-3 leading-relaxed";
  if (isDeep && rigor === "deepdive") cls += " border-l-2 border-teal-400 pl-3 text-teal-100";
  if (isDeep && rigor === "applied") cls += " hidden";
  if (isCue && rigor === "applied") cls += " border-l-2 border-amber-400 pl-3";
  return cls;
}

function figureUrl(file: string): string {
  const clean = BASE.endsWith("/") ? BASE : `${BASE}/`;
  return `${clean}content/figures/${file}`;
}

export function MarkdownView({ md, rigor }: { md: string; rigor: RigorMode }): React.ReactElement {
  const lines = md.split(/\r?\n/);
  const out: React.ReactNode[] = [];
  let key = 0;
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.startsWith("```")) {
      const langRaw = line.slice(3).trim();
      const buf: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith("```")) { buf.push(lines[i]); i++; }
      i++;
      out.push(
        <pre key={key++} className="reader-prose my-4" aria-label="code sample">
          <code dangerouslySetInnerHTML={{ __html: highlight(buf.join("\n"), langFromFence(langRaw)) }} />
        </pre>,
      );
      continue;
    }
    if (line.startsWith("{{fig:")) {
      const m = line.match(/\{\{fig:([^|]+)\|(.+?)\}\}/);
      if (m) {
        out.push(
          <figure key={key++} className="my-6">
            <img src={figureUrl(m[1].trim())} alt={m[2].trim()} loading="lazy" className="mx-auto rounded-lg border border-slate-700" />
            <figcaption className="mt-2 text-center text-xs italic text-slate-400">{m[2].trim()}</figcaption>
          </figure>,
        );
      }
      i++; continue;
    }
    if (line.startsWith("> ")) {
      const buf = [line.slice(2)];
      i++;
      while (i < lines.length && lines[i].startsWith("> ")) { buf.push(lines[i].slice(2)); i++; }
      out.push(
        <blockquote key={key++} className="my-4 rounded-r-lg border-l-4 border-sky-400 bg-slate-900/80 px-4 py-3 text-sm italic text-slate-200">
          <Inline text={buf.join(" ")} />
        </blockquote>,
      );
      continue;
    }
    if (line.startsWith("| ")) {
      const rows: string[][] = [];
      while (i < lines.length && lines[i].startsWith("|")) {
        const cells = lines[i].split("|").slice(1, -1).map((c) => c.trim());
        if (!cells.every((c) => /^:?-{2,}:?$/.test(c))) rows.push(cells);
        i++;
      }
      const [head, ...body] = rows;
      out.push(
        <div key={key++} className="my-4 overflow-x-auto">
          <table className="reader-prose">
            <thead>
              <tr>{head.map((h, hi) => <th key={hi}><Inline text={h} /></th>)}</tr>
            </thead>
            <tbody>
              {body.map((r, ri) => (
                <tr key={ri}>{r.map((c, ci) => <td key={ci}><Inline text={c} /></td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }
    const h = line.match(/^(#{1,4})\s+(.*)$/);
    if (h) {
      const level = h[1].length;
      const text = h[2];
      const cls = {
        1: "mt-8 mb-3 text-2xl font-bold text-sky-300",
        2: "mt-6 mb-2 text-xl font-bold text-sky-200",
        3: "mt-5 mb-2 text-lg font-bold text-teal-200",
        4: "mt-4 mb-1 text-base font-bold text-slate-100",
      }[level] ?? "";
      out.push(level === 1 ? <h1 key={key++} className={cls}>{text}</h1> : level === 2 ? <h2 key={key++} className={cls}>{text}</h2> : level === 3 ? <h3 key={key++} className={cls}>{text}</h3> : <h4 key={key++} className={cls}>{text}</h4>);
      i++; continue;
    }
    if (/^- /.test(line) || /^\d+\. /.test(line)) {
      const items: string[] = [];
      const ordered = /^\d+\. /.test(line);
      while (i < lines.length && (/^- /.test(lines[i]) || /^\d+\. /.test(lines[i]))) {
        items.push(lines[i].replace(/^(- |\d+\. )/, ""));
        i++;
      }
      const Tag = ordered ? "ol" : "ul";
      out.push(
        <Tag key={key++} className={`my-3 list-inside ${ordered ? "list-decimal" : "list-disc"} space-y-1 pl-4`}>
          {items.map((it, ii) => (
            <li key={ii} className={paragraphClass(it, rigor)}><Inline text={it} /></li>
          ))}
        </Tag>,
      );
      continue;
    }
    if (line.trim() === "") { i++; continue; }
    const para = [line];
    i++;
    while (i < lines.length && lines[i].trim() !== "" && !/^(```|\||#|> |- |\d+\. |\{\{fig:)/.test(lines[i])) {
      para.push(lines[i]); i++;
    }
    const text = para.join(" ");
    out.push(<p key={key++} className={paragraphClass(text, rigor)}><Inline text={text} /></p>);
  }
  return <div className="reader-prose">{out}</div>;
}
