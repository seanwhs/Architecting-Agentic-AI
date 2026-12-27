import { useEffect, useState } from "react";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { QUIZ_BANK, quizToCsv } from "../lib/quizBank";
import {
  loadMastery, recordSelfCheck, resetMastery, exportMastery, importMastery,
  masteryScore, markLab, type MasteryState,
} from "../lib/mastery";

function download(name: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export default function QuizzesPage() {
  const [state, setState] = useState<MasteryState>(() => loadMastery());
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [importMsg, setImportMsg] = useState<string | null>(null);

  useEffect(() => {
    // Surfacing the visited/lab data on mount keeps the card in sync with
    // navigation done before this page opened.
    setState(loadMastery());
  }, []);

  const score = masteryScore(state);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-sky-300">Mastery Tracker & Assessments</h1>
          <p className="text-sm text-slate-400">
            {QUIZ_BANK.length} scored questions with explanations. Progress lives in your browser (localStorage) —
            export it, move it, reset it.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge variant={score.pct >= 80 ? "teal" : "default"} data-testid="mastery-score">
            Score: {score.correct}/{score.total} ({score.pct}%)
          </Badge>
          <Badge variant="muted">{Object.keys(state.visited).length} routes visited</Badge>
          <Badge variant="muted">{Object.keys(state.labsCompleted).length} labs done</Badge>
        </div>
      </div>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Your tracker</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => download("agentic-mastery.json", exportMastery(state), "application/json")}>
            ⬇ Export progress (JSON)
          </Button>
          <label className="inline-flex">
            <input
              type="file"
              accept="application/json,.json"
              className="hidden"
              data-testid="import-input"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                try {
                  const text = await f.text();
                  const next = importMastery(state, text);
                  setState(next);
                  setImportMsg(`Imported: ${Object.keys(next.visited).length} visited, ${Object.keys(next.labsCompleted).length} labs, ${Object.keys(next.selfCheck).length} self-checks.`);
                } catch (err) {
                  setImportMsg(`Import failed: ${err instanceof Error ? err.message : "invalid file"}`);
                }
              }}
            />
            <Button variant="outline" asChild={false} onClick={(e) => {
              const input = (e.currentTarget.parentElement as HTMLElement).querySelector("input");
              input?.click();
            }}>
              ⬆ Import progress
            </Button>
          </label>
          <Button variant="danger" onClick={() => { const s = resetMastery(); setState(s); setAnswers({}); setImportMsg("Tracker reset."); }}>
            Reset tracker
          </Button>
          <Button variant="ghost" onClick={() => download("agentic-problem-bank.json", JSON.stringify(QUIZ_BANK, null, 2), "application/json")}>
            Problem bank (JSON)
          </Button>
          <Button variant="ghost" onClick={() => download("agentic-problem-bank.csv", quizToCsv(QUIZ_BANK), "text/csv")}>
            Problem bank (CSV)
          </Button>
          {importMsg && <p className="w-full text-sm text-amber-300" data-testid="import-msg">{importMsg}</p>}
        </CardContent>
      </Card>

      <div className="space-y-4">
        {QUIZ_BANK.map((q) => {
          const chosen = answers[q.id];
          const answered = chosen !== undefined;
          const correct = answered && chosen === q.answerIndex;
          return (
            <Card key={q.id}>
              <CardHeader>
                <CardTitle>
                  {q.id.toUpperCase()} · {q.chapter}
                </CardTitle>
                <p className="text-sm font-medium text-slate-100">{q.question}</p>
              </CardHeader>
              <CardContent>
                <div className="grid gap-2 sm:grid-cols-2">
                  {q.options.map((opt, oi) => {
                    const isChosen = chosen === oi;
                    const isAnswer = oi === q.answerIndex;
                    return (
                      <button
                        key={oi}
                        onClick={() => {
                          setAnswers((a) => ({ ...a, [q.id]: oi }));
                          setState((s) => recordSelfCheck(s, q.id, oi === q.answerIndex));
                        }}
                        className={`rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                          answered
                            ? isAnswer
                              ? "border-teal-400 bg-teal-500/10 text-teal-200"
                              : isChosen
                                ? "border-rose-400 bg-rose-500/10 text-rose-200"
                                : "border-slate-700 text-slate-400"
                            : "border-slate-700 text-slate-200 hover:bg-slate-800"
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {answered && (
                  <p className={`mt-3 rounded-lg px-3 py-2 text-sm ${correct ? "bg-teal-500/10 text-teal-200" : "bg-rose-500/10 text-rose-200"}`} data-testid="rationale">
                    <strong>{correct ? "Correct." : "Not quite."}</strong> {q.rationale}
                  </p>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Mark a lab complete</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {["L4.1", "L4.2*", "L5.2*", "L6.2*", "L7.2", "L8.2*", "L9.2*", "L9.3", "L12.1", "L15.1"].map((lab) => (
            <Button
              key={lab}
              variant={state.labsCompleted[lab] ? "default" : "outline"}
              size="sm"
              onClick={() => setState((s) => markLab(s, lab))}
              aria-pressed={Boolean(state.labsCompleted[lab])}
            >
              {state.labsCompleted[lab] ? "✓" : "+"} {lab}
            </Button>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
