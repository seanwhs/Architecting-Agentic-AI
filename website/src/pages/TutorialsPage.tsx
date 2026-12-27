import { useMemo } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { allDocs, COLLECTION_LABELS } from "../lib/content";

const STATUS = "Status: Completed (all 10 parts shipped with the reference app) | Active: Part 0 | Next: pick a domain and swap the knowledge base — Part 9 shows the seam.";

export default function TutorialsPage() {
  const parts = useMemo(() => allDocs.filter((d) => d.collection === "tutorials"), []);
  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <h1 className="text-2xl font-bold text-sky-300">Tutorial Series</h1>
      <p className="mt-1 rounded-lg border border-slate-700 bg-slate-900/70 px-3 py-2 font-mono text-xs text-teal-300" data-testid="status-banner">
        {STATUS}
      </p>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {parts.map((p) => (
          <Link key={p.id} to={`/reader?doc=${encodeURIComponent(p.id)}`}>
            <Card className="h-full transition-colors hover:border-sky-500/60">
              <CardHeader>
                <CardTitle className="text-sm">{p.title}</CardTitle>
                <Badge variant="muted">{COLLECTION_LABELS[p.collection]} · {p.words.toLocaleString()} words</Badge>
              </CardHeader>
              <CardContent className="line-clamp-3 text-slate-400">{p.content.replace(/^#.*$/m, "").trim().slice(0, 180)}…</CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
