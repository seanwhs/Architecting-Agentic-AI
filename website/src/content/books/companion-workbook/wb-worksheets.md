# Part C — Worksheets, Rubrics, and Glossary

## C.1 The golden-run record sheet (Worksheet B)

Reproduced here for print use; the portal offers an interactive version. One row per run; a run becomes *golden* only when the row matches the trace exactly, twice in a row.

| Field | What to record | Chapter |
| --- | --- | --- |
| Run # / date | Identifier and date of the run | 9 |
| Goal | Verbatim goal text | 9 |
| Tools allowed | The allowlist in force | 2 |
| Steps used | From `RunResult.steps` | 6 |
| Blocked | `blockedCount` with rule codes | 6 |
| Answer substring | The load-bearing claim (e.g., "2142") | 9 |
| Stop reason | `final-answer` / `max-steps` / `policy-exhausted` | 6 |
| Blessing note | The regression sentence (what would count as a change) | 9 |

## C.2 The architecture canvas (Worksheet A)

{{fig:ws-architecture-canvas.png|Worksheet A: the architecture canvas — six organs to annotate before any code is written.}}

The canvas is reproduced above for print use: six boxes (Adapter, Tools, Memory, Trace, Guardrails, Loop), each annotated with *input type, output type, who may call it, what is logged on failure*, and arrows drawn by the learner. The grading bar: every arrow justifiable — "every arrow you cannot justify is a bug you have not met yet" (Chapter 13's companion worksheet in the main book).

## C.2b The golden-run record sheet (Worksheet B, visual)

{{fig:ws-run-record.png|Worksheet B: one row per run; a row is only "golden" when it matches the trace exactly, twice in a row.}}

## C.3 Lab rubric (applies to every lab)

| Criterion | Weight | Exemplary | Adequate | Not yet |
| --- | --- | --- | --- | --- |
| Artifact exists and runs | 40% | Runs green first try; self-check passed before reading the solution | Runs after ≤2 iterations, honestly recorded | Solution read first; run never verified |
| Evidence cited | 30% | Claims tied to trace lines, test names, or exact outputs | Claims tied to behavior observed | Claims from memory or the book alone |
| Discipline demonstrated | 20% | The lab's specific discipline (e.g., test-first, measured window) followed | Discipline attempted, lapses recorded | Discipline skipped |
| Reflection | 10% | Names what surprised them and one design debt | Names one | None |

Pitfall Trap Labs (starred) are graded on the *repair* half: the trap is staged by the lab, but the restore-to-green and the one-sentence lesson must come from the learner.

## C.4 Capstone rubric (L15.1)

| Dimension | Weight | What excellent looks like |
| --- | --- | --- |
| Domain fidelity | 25% | Goal classes with real volumes and marked assumptions; jurisdiction-derived PII; realistic payloads |
| Evidence chain | 25% | Every control and criterion cites a chapter artifact (test, gate, control) — no vibe mitigations |
| Golden run quality | 20% | Blessed trace with a regression sentence; three reading passes written |
| Honesty | 15% | Open problems named with owners and dates; gaps from L14.3 surfaced, not hidden |
| Presentation | 15% | Ten minutes, no jargon without definition, ends with the register, survives the ten-question checklist |

## C.5 Glossary (the twenty terms)

Adapter · Allowlist · Block (canonical) · Cassette · Choke point · Critic criteria · Decision request · Drill · Escalation branch · Gate 1 / Gate 2 · Golden run · Injection (indirect) · Loop invariants · Policy · Scrubber · Seam · Stop reasons · Success predicate · Trace · Window. Definitions: main book, Chapter 11.6. The self-assessment asks for ten from memory; the portal's quiz drills all twenty with distractors drawn from the misconception chapter.

## C.6 The self-assessment (final)

Twenty questions sampled from Chapter 9.5's bank — ten from memory without notes, ten open-book with the trace walkthroughs open. Pass bar: 16/20 with all four "explain the invariant" items correct. The portal's quiz engine serves the same bank with scoring and explanations; this printed version is for classroom and offline use.
