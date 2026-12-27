import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { allDocs } from "../lib/content";

export default function HomePage() {
  const totalWords = allDocs.reduce((a, d) => a + d.words, 0);
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <section className="mb-10 text-center">
        <Badge variant="teal">Draft Edition · complete content under review</Badge>
        <h1 className="mx-auto mt-4 max-w-4xl text-4xl font-extrabold text-white sm:text-5xl">
          Architecting Agentic AI
          <span className="mt-2 block text-lg font-medium text-slate-300 sm:text-xl">
            From Pilot to Production — the full learning ecosystem for goal-driven AI systems
          </span>
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-sm text-slate-400">
          A {totalWords.toLocaleString()}-word main book, a lab workbook with complete answer keys, a ten-part
          tutorial series, a full training kit, and a tested reference runtime — all FOSS, all offline-capable, all
          written so every claim is checkable.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button asChild size="lg">
            <Link to="/reader">Start reading</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to="/live-demo">Run the agent console</Link>
          </Button>
          <Button asChild size="lg" variant="ghost">
            <Link to="/simulator">Open the 3D control tower</Link>
          </Button>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[
          {
            to: "/reader",
            title: "Online reader",
            body: "The main book (15 chapters), companion workbook, tutorials and guides — full-text search, collection filters, rigor toggles (Applied / Analytical / Deep-Dive), syntax highlighting.",
          },
          {
            to: "/live-demo",
            title: "Embedded live app",
            body: "The AgentLab Console in a sandboxed frame: run goals, poison the knowledge base, toggle guardrails, and watch the trace tell the story. Reset restores pristine state.",
          },
          {
            to: "/simulator",
            title: "3D control tower",
            body: "The agent loop as a navigable scene — perceive, plan, act, observe, reflect. Lazy-loaded, with a non-crashing WebGL fallback and retry.",
          },
          {
            to: "/quizzes",
            title: "Mastery tracker & quizzes",
            body: "20 scored questions with explanations, lab completion marks, visited routes — all persisted in your browser with JSON export/import and reset.",
          },
          {
            to: "/library",
            title: "Content uploader",
            body: "Drag in books, docs, comics, videos, slides, guides and stories. MIME/size validation, IndexedDB persistence, manifest export/import, safe removal.",
          },
          {
            to: "/downloads",
            title: "Downloads",
            body: "Books, workbook, slide deck, trainer & student guides — PDF and source formats, plus the FOSS license story.",
          },
        ].map((c) => (
          <Link key={c.to} to={c.to} className="group">
            <Card className="h-full transition-colors group-hover:border-sky-500/60">
              <CardHeader>
                <CardTitle>{c.title}</CardTitle>
              </CardHeader>
              <CardContent className="text-slate-400">{c.body}</CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <section className="mt-10 rounded-xl border border-slate-700/70 bg-slate-900/60 p-6">
        <h2 className="text-lg font-bold text-sky-300">About the author</h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-300">
          <strong>Sean Wong</strong> is an Enterprise Architect, AI-Native Full-Stack Developer, and ACTA-certified
          Technical Trainer based in Singapore. He works at the intersection of agentic AI engineering and
          cybersecurity operations, designing secure, AI-augmented systems for high-stakes environments. Through
          training in Singapore and regulated industries, he helps engineers and technical leaders move from
          experimental AI pilots to resilient production systems.
        </p>
      </section>
    </div>
  );
}
