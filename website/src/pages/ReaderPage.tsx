import { useMemo, useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Button } from "../components/ui/button";
import { Input, Select } from "../components/ui/input";
import { Badge } from "../components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { MarkdownView, type RigorMode } from "../components/MarkdownView";
import { allDocs, searchDocs, COLLECTION_LABELS, type DocMeta } from "../lib/content";
import { markVisited, loadMastery } from "../lib/mastery";

const RIGOR_KEY = "agentic-reader-rigor";
const RIGOR_LABELS: Record<RigorMode, string> = {
  applied: "Applied / Simulation",
  analytical: "Analytical / Standard",
  deepdive: "Deep-Dive / Formal",
};

export function persistRigor(mode: RigorMode): void {
  localStorage.setItem(RIGOR_KEY, mode);
}
export function loadRigor(): RigorMode {
  const v = localStorage.getItem(RIGOR_KEY);
  return v === "applied" || v === "analytical" || v === "deepdive" ? v : "analytical";
}

export default function ReaderPage() {
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const docParam = params.get("doc");

  const [query, setQuery] = useState("");
  const [collection, setCollection] = useState<DocMeta["collection"] | "all">("all");
  const [rigor, setRigor] = useState<RigorMode>(() => loadRigor());
  const [selected, setSelected] = useState<DocMeta | null>(
    () => allDocs.find((d) => d.id === docParam) ?? allDocs[0] ?? null,
  );

  useEffect(() => {
    if (docParam) {
      const hit = allDocs.find((d) => d.id === docParam);
      if (hit) setSelected(hit);
    }
  }, [docParam]);

  useEffect(() => {
    // Mastery: first visit to the reader marks the route.
    markVisited(loadMastery(), "/reader");
  }, []);

  const results = useMemo(() => searchDocs(query, collection), [query, collection]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-sky-300">Online Reader</h1>
          <p className="text-sm text-slate-400">
            The full main book, companion workbook, tutorial series, and guides — searchable, with rigor modes.
          </p>
        </div>
        <div className="flex items-center gap-2" role="group" aria-label="Rigor mode">
          <span className="text-xs uppercase tracking-wide text-slate-500">Rigor</span>
          {(Object.keys(RIGOR_LABELS) as RigorMode[]).map((m) => (
            <button
              key={m}
              onClick={() => { setRigor(m); persistRigor(m); }}
              aria-pressed={rigor === m}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                rigor === m ? "bg-sky-500 text-white" : "bg-slate-800 text-slate-300 hover:bg-slate-700"
              }`}
            >
              {RIGOR_LABELS[m]}
            </button>
          ))}
        </div>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search all documents…"
          aria-label="Search documents"
          className="max-w-xs"
        />
        <Select
          value={collection}
          onChange={(e) => setCollection(e.target.value as DocMeta["collection"] | "all")}
          aria-label="Filter by collection"
          className="max-w-[220px]"
        >
          <option value="all">All collections</option>
          {(Object.keys(COLLECTION_LABELS) as DocMeta["collection"][]).map((c) => (
            <option key={c} value={c}>{COLLECTION_LABELS[c]}</option>
          ))}
        </Select>
        <Badge variant="muted" data-testid="doc-count">{results.length} document{results.length === 1 ? "" : "s"}</Badge>
      </div>

      <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
        <Card className="h-fit lg:sticky lg:top-20">
          <CardHeader>
            <CardTitle>Library</CardTitle>
          </CardHeader>
          <CardContent className="max-h-[60vh] space-y-1 overflow-y-auto p-2 pt-0">
            {results.map((d) => (
              <button
                key={d.id}
                onClick={() => setSelected(d)}
                className={`block w-full rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                  selected?.id === d.id ? "bg-sky-500/20 text-sky-200" : "text-slate-300 hover:bg-slate-800"
                }`}
              >
                <span className="line-clamp-2">{d.title}</span>
                <span className="mt-0.5 block text-[11px] text-slate-500">
                  {COLLECTION_LABELS[d.collection]} · {d.words.toLocaleString()} words
                </span>
                {d.snippet && <span className="mt-1 block line-clamp-2 text-[11px] italic text-slate-500">…{d.snippet}…</span>}
              </button>
            ))}
            {results.length === 0 && <p className="px-3 py-4 text-sm text-slate-500">No documents match.</p>}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            {selected ? (
              <article aria-label={selected.title}>
                <div className="mb-4 flex flex-wrap items-center gap-2 border-b border-slate-700/60 pb-3">
                  <Badge variant="teal">{COLLECTION_LABELS[selected.collection]}</Badge>
                  <Badge variant="muted">{selected.words.toLocaleString()} words</Badge>
                  <Button asChild variant="ghost" size="sm" className="ml-auto">
                    <Link to="/tutorials">Open the tutorial series →</Link>
                  </Button>
                </div>
                <MarkdownView md={selected.content} rigor={rigor} />
              </article>
            ) : (
              <p className="text-slate-400">Select a document.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
