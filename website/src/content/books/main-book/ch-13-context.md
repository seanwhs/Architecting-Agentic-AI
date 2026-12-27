# Chapter 13 Context Engineering in Depth: The Window Is the Product

**In this chapter:** the decision request as the real product surface; what enters the window and in what order; eviction, summarization, and the design of a memory implementation that survives long tasks; prompt structure for a real model; and the measurement habits that keep the window honest.

> **Key Concept — The window is the product:** between every pair of model calls stands a text string — the decision request — that *is* your product from the model's point of view. Everything this book has built (memory, guardrails, trace) exists to make that string correct, bounded, and safe.

## 13.1 What, why, when, how

**What.** Context engineering is the discipline of deciding what text the brain sees, in what form, in what order, and at what size — and of making those decisions explicit, measured, and testable rather than accidental.

**Why.** A language model does not experience your system; it experiences its prompt. A fact that never entered the window does not exist for the model; a fact evicted before it mattered is indistinguishable from sabotage; an instruction smuggled into the window is an instruction, period. Most "the model is dumb" incidents are context incidents: missing evidence, evicted evidence, or hostile evidence. The adapter seam of Chapter 5 makes this visible in a way real-system debugging rarely does — in our runtime, the decision request is a plain object you can print.

**When.** The moment your scenarios outgrow the window — the operations center's daily summaries (Chapter 12) were the first case where chunking became mandatory — and continuously after, because scenarios grow.

**How.** Four practices: window anatomy, eviction policy, summarization design, and measurement.

## 13.2 The anatomy of a decision request

The `DecisionRequest` of Chapter 2 serializes, in a real adapter, roughly like this:

```text
SYSTEM: You are the decision core of a bounded agent. Contract:
exactly one of {tool_call, final_answer}. Cite the tool for every fact.
No fabrication. Budget: {stepsTaken} of {maxSteps} used.

TOOLS: calculator(sum|average, number[]), textStats(text),
knowledgeSearch(query), csvSummary(csv, column)

GOAL: Compute the total of 1180, 645, 230 and 87 from the invoice

TRANSCRIPT:
THOUGHT: The goal asks for a numeric result; using the calculator tool.
OBSERVATION: CALCULATOR RESULT: 2142
...
```

Four sections, each with a rule. **System** — the contract, restated every call, because models forget and because restating costs one line. **Tools** — schemas only, stable order (Chapter 4's sorted registry), because ordering changes perturb response quality unpredictably. **Goal** — re-pinned every call, the invariant that makes FIFO trimming safe (Chapter 3). **Transcript** — the memory's rendered turns, oldest first, scrubbed at entry (Chapter 7) and bounded by policy (Chapter 3). The order is not aesthetic: goal *after* tools and *before* transcript means the most recent token context the model reads is its own evidence, and the contract sits where attention is strongest. Reorder deliberately, measure, and keep the measured winner.

## 13.3 Eviction, revisited honestly

Chapter 3 shipped FIFO trimming with the goal re-pinned. Chapter 13 is where we inspect what FIFO *loses*. Its bias is anti-recency for evidence: in a long run, the first tool's observation — often the most load-bearing — is the first evicted. Three remediation designs, in rising sophistication:

**Design 1 — Raise the window, measure the cost.** The cheapest fix and the first thing to try; the cost curve of Chapter 6 prices it. Valid until turns are so large the *token* budget, not the turn count, becomes the binding constraint.

**Design 2 — Structured compaction.** When eviction happens, the evicted turns are not discarded but compressed into a single `observation` of type "summary-so-far": *"Earlier evidence: calculator result 2142 from 4 invoice lines (inv-1..4); policy lookup missed (no matching entry)."* The compactor is a deterministic function over the turns being evicted — extract numbers, citations, and outcomes; drop filler. The adapter sees one compact turn instead of six verbose ones. This is the design our roadmap ships when the operations summaries outgrow chunking.

**Design 3 — Retrieve on demand.** A memory implementation where evicted evidence is indexed and a fifth tool — `memorySearch` — lets the brain re-fetch it. Most flexible, most dangerous: it adds a tool (new validation surface, new injection surface — what if a *stored* observation is hostile?), so it inherits Chapter 7 wholesale: retrieval results pass the scrubber like any other observation. Ship it only after Designs 1–2 are measured insufficient.

All three are *implementations of the same four-method `Memory` interface* from Chapter 2 — the interface was designed in week one precisely so this chapter could exist.

## 13.4 Summarization: map-reduce over the trace

The operations center's daily summary is the canonical long-context task, and its solution is the oldest one in computing: divide and conquer, with the trace as the map output.

1. **Chunk** the day's triage runs into groups small enough to fit one window comfortably (measure, do not guess).
2. **Map:** one agent run per chunk, goal = "summarize these triage outcomes; cite ticket IDs; no new facts", tools = none — a summarizer that can call tools is a summarizer that can wander.
3. **Reduce:** one run over the chunk summaries, same contract.
4. **Verify:** the reduce run's output must cite only what chunk summaries contain — the forbidden-substring test class from Chapter 9 applies to the reduce output against the chunk inputs.

Every stage writes to the trace with namespaced labels (`summary:chunk-3`, `summary:reduce`), so a handover reader can drill from the daily summary to the exact triage runs behind any sentence. That drill-down is the property that makes machine-generated summaries auditable — and it costs nothing beyond the discipline already in place.

## 13.5 Measurement habits

Three numbers, reviewed per scenario and per change. **Window utilization:** peak transcript size in tokens — the number that tells you how far you are from eviction. **Eviction incidents:** count of runs where a golden scenario's answer stopped citing evidence present at earlier steps — the earliest symptom of a window too small (Chapter 3's Lab 3.2 hunts these manually; in production they are counted). **Citation coverage:** fraction of answer claims traceable to an observation still in the window — automatable for our deterministic runtime, cassette-verifiable for a real one, and the closest thing context engineering has to a correctness metric.

> **Key Concept — Measure before you scale the window:** window size is a budget like `maxSteps`. The knee of the cost curve exists here too; find it before the invoice finds you.

## Chapter checklist

You should be able to: draw the four-section decision request from memory and justify the order; name the three eviction remediations in rising sophistication and the risk each adds; run the chunk-map-reduce-verify drill on a long scenario; and define window utilization, eviction incidents, and citation coverage. Workbook Labs 13.1–13.3 implement compaction, run the map-reduce drill, and build the citation-coverage checker.

## 13.6 Worked example: compacting the operations day

Chapter 12.4's operations center needs a daily summary over ~380 triage runs — far beyond any window. Here is the compaction run, end to end, as the workbook's Lab 13.2 builds it. All numbers are illustrative sample data for the sandbox scenario.

**Chunking.** The day's runs are grouped by hour into 16 chunks (about 24 runs each). Chunk size is chosen by measurement: one chunk's relevant evidence must fit the window with headroom — the utilization number of Section 13.5. The chunker is deterministic (hour boundaries, stable ordering), so chunk IDs are stable across re-runs — which makes the golden-set discipline apply to the pipeline as a whole.

**Map.** Sixteen agent runs, one per chunk. Goal: "Summarize triage outcomes 06:00–07:00; cite ticket IDs; report counts by severity; no new facts." Tools: none — a summarizer with an empty allowlist is the cleanest demonstration of Chapter 6's invariant 1: the adapter sees all tools, the policy allows none, every action blocks, the no-retry rule routes straight to composing from the transcript, and the run is honest by construction. Cost per chunk: one decision cycle plus composition.

**Reduce.** One run over the 16 chunk summaries. The window at reduce time holds 16 compact summaries — comfortably inside it, which is the entire reason the map stage compressed. Goal: "Produce the shift-handover summary; cite chunk IDs; no new facts." Same empty allowlist, same honesty path.

**Verify.** Three checks, all automated. Citation integrity: every ticket ID in the reduce output must appear in some chunk summary, and every chunk summary must trace to triage runs whose traces exist. Count integrity: severity totals in the reduce output must equal the sums of chunk counts (the calculator re-computes them from the chunk data — the only tool the *verifier* run is allowed). Forbidden substrings: the reduce output must contain no ticket detail that no chunk mentions — the Chapter 9 pattern class applied across pipeline stages. The verifier is itself an agent run, which means the verification is *in the trace*, auditable with the same three passes as everything else.

**What it cost and what it bought.** Sixteen map runs + one reduce run + one verify run, each bounded and traced: roughly 18 decision cycles total for the day. What it bought: a handover document whose every sentence drills down to chunk summaries and from there to individual run traces. What it *is*: the map-reduce pattern of Section 13.4 with all four verification hooks live — and the template for any pipeline where the sources outgrow the window. The lab's stretch goal runs the same pipeline with one poisoned triage report injected; the containment chapter's machinery handles it at the map stage, and the lab's question — which verification check catches the poisoned *summary* if the map's guardrails were off? — is the best 20-minute exercise in this book.
