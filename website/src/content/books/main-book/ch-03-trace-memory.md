# Chapter 3 Trace and Memory: The Black Box and the Working Set

**In this chapter:** the difference between an audit log and a context window; implementing both in under sixty lines; FIFO context trimming and why it is safe only when the goal is re-pinned; and the label namespaces that make traces queryable.

> **Key Concept — Two ledgers:** the trace answers *"why did the agent do that?"* for humans and auditors. Memory answers *"what will the model see next?"* for the runtime. They are different data structures with different lifetimes, and confusing them is the most common architecture mistake in agent projects.

## 3.1 What each ledger is for

**What.** The **trace** is append-only: every phase boundary, thought, plan, tool call, guardrail block, and summary becomes an event with a sequence number, a phase tag, a namespaced label, a detail string, and a timestamp. **Memory** is a rolling transcript of the five turn types from Chapter 2, trimmed to a maximum number of turns.

**Why.** Two forces shape both. The first is human: an incident review that cannot reconstruct the agent's reasoning is archaeology, not debugging — and in regulated environments (our Merlion Bank case study: payment approvals above SGD 500) the trace is a compliance artifact, as real as a transaction log. The second is economic: the model's context is finite and priced by the token. A memory that only grows is a slow-motion outage — cost per turn rises until the oldest context silently truncates, at which point the agent's behavior changes for reasons no one can see. Bounding the memory in the data structure makes the behavior *designed* rather than *discovered*.

**When.** Both, from the first prototype. Retrofitting a trace means re-plumbing every function signature to carry one — painful enough that teams skip it and lose the audit trail. Bounding memory later means every test written against an unbounded transcript breaks at once. Both are cheapest on day one.

**How.** Sixty lines total; here they are.

## 3.2 The trace

```typescript
export class InMemoryTrace implements Trace {
  events: TraceEvent[] = [];
  private nextSeq = 0;

  append(phase: AgentPhase, label: string, detail: string): void {
    this.events.push({
      seq: this.nextSeq++, phase, label, detail, timestamp: Date.now(),
    });
  }

  byLabel(prefix: string): TraceEvent[] {
    return this.events.filter((e) => e.label.startsWith(prefix));
  }

  clear(): void {
    this.events = [];
    this.nextSeq = 0;
  }
}
```

Three design choices inside. **The trace assigns its own sequence numbers.** Callers never pass a sequence; interleaved writers (multi-agent teams, Chapter 9) still produce a globally ordered log because the counter lives in one place. **Labels are namespaced strings** — `tool:calculator`, `guardrail:blocked`, `team:worker1`, `team:report` — rather than an enum, because the interesting queries are prefix-shaped ("show me every guardrail event"; "show me what worker 2 did"), and `byLabel(prefix)` serves exactly that with one `startsWith`. **`clear()` also resets the counter**, so a reused trace produces a log indistinguishable from a fresh one — the property the test suite's reset tests depend on.

## 3.3 The memory

```typescript
export class WorkingMemory implements Memory {
  turns: MemoryTurn[] = [];
  constructor(private readonly maxTurns = 24) {}

  append(role: MemoryTurn["role"], content: string): void {
    this.turns.push({ role, content });
    if (this.turns.length > this.maxTurns) {
      this.turns = this.turns.slice(this.turns.length - this.maxTurns);
    }
  }

  transcript(): string {
    return this.turns
      .map((t) => `${t.role.toUpperCase()}: ${t.content}`)
      .join("\n");
  }

  clear(): void {
    this.turns = [];
  }
}
```

FIFO trimming — oldest turns fall out first — is the simplest correct policy, and its safety rests on one discipline the loop must uphold: **the goal is re-pinned every turn**. The decision request rebuilt in Chapter 7 always includes the original goal text, so dropping the oldest observation loses evidence, never intent. More sophisticated policies exist — summarize-then-drop, retrieve-on-demand embeddings — and Chapter 12's roadmap places them where they belong: as memory *implementations* behind the same four-method interface, adoptable when the task actually needs them, not before.

The transcript is a rendered string because its only consumer is the adapter, which serializes it into a prompt. That formatting choice — `ROLE: content`, one turn per line — is trivial here and will survive verbatim into a real prompt template, which is worth noticing: a context-engineering format decided in a sixty-line class in week one is still the format in production six months later. Choose it consciously.

## 3.4 The trim window is a policy decision

How big should `maxTurns` be? The honest answer is that it is a budget question, not a truth question. Our demo scenarios complete in four to six turns; 24 gives comfortable headroom. A reconciliation agent over a long CSV might generate one observation per chunk — 24 turns of those will evict early evidence, and the right response is either larger chunks or a memory implementation that summarises evicted turns. What is *not* acceptable is discovering the eviction at runtime. The workbook's Lab 3.2 runs a long scenario at a small window and asks you to find the turn where evidence vanished — the eviction is visible in the trace as an observation that the answer silently stops citing.

> **Key Concept — Budget the window, then prove the fit:** a context window is not "big enough" because the number is large; it is big enough when a golden run at maximum length stays inside it. Measure, then set, then re-measure when scenarios grow.

## 3.5 What goes where: a decision table

| Question | Trace | Memory |
| --- | --- | --- |
| Who consumes it? | Humans, auditors, tests | The adapter (the "model") |
| Growth policy | Append-only, unbounded within a run | FIFO, hard-capped at `maxTurns` |
| Contains failures? | Yes — blocks and errors are first-class | Yes — but hostile text is scrubbed before entry |
| Lifetime | One run (reset between runs) | One run (reset between runs) |
| Query interface | `byLabel(prefix)`, sequence order | `transcript()`, turn roles |

The last-but-one row is the subtle one: failures *do* enter memory — an `ERROR:` observation is exactly what teaches the adapter to route around a broken tool — but *hostile* text does not. The guardrail scrubber (Chapter 8) sits between raw tool output and `memory.append`, and that ordering is the entire security architecture in one sentence.

## Chapter checklist

You should be able to: state the two ledgers' audiences and growth policies; explain why sequence numbers live in the trace; re-implement FIFO trimming with the goal re-pinned; and name which text may enter memory only after passing the scrubber. Lab 3.1 rebuilds both classes from the chapter; Lab 3.2 is the eviction hunt. Next: hands — the tool registry and its validation gate.

## 3.6 A concurrency note, so it never surprises you

The reference runtime is single-threaded per run, and that is a decision, not an omission. `InMemoryTrace`'s sequence counter and `WorkingMemory`'s array are plain instance state; two loops writing one trace would interleave their events into a log no reading pass can reconstruct. The design answer is the same one Chapter 8 uses for teams: **isolation by construction** — each concurrent run gets its own agent instance with its own memory and trace, and a *session-level* trace collector merges runs afterward, prefixing labels with the run ID (`run-17:tool:calculator`). The merge is trivial because every event carries its sequence and timestamp; the reading passes of Chapter 14 filter per run and never parse interleavings.

Two rules make concurrent deployments safe and are worth writing on the wall. First, **tools must be pure or externally synchronized**: our four built-ins touch nothing shared, so isolation is free; a tool that mutates a shared store must take locks — and that requirement belongs to the tool's contract section, where Chapter 4's worked example put its purity note. Second, **memory is never shared across runs**: the temptation to "warm up" a new run with the last run's observations is the cross-run leak of Chapter 6 invariant 5 wearing a performance costume; the correct mechanism for prior-run knowledge is a knowledge-base entry (which is reviewable, allowlisted, and scrubbed like any other content), not a memory transplant. The workbook's Lab 3.3 runs two agents concurrently against one registry and asserts the traces never interleave — ten lines of test that pay for themselves the first time someone "optimizes" the isolation away.

## 3.7 Rendering traces for humans: the console's rules

The trace ships with a renderer — the console UI's execution panel — and the renderer follows four rules that any production trace UI should copy. **One line per event**, sequence-numbered, phase-tagged, label-prefixed: the fixed geometry is what makes scanning possible. **Guardrail events are visually distinct** (red-edged, rule code bolded): an auditor's eye should find every containment action without reading a word. **Detail text is verbatim** — the renderer never paraphrases, truncates, or summarizes; a trace UI that edits evidence is a liability. **Nothing is hidden behind expand-collapses for the primary path**: the four walkthroughs of Chapter 14 all fit on one screen each; if your trace needs folding to be readable, the trace design is emitting noise, and the fix belongs in what the loop logs (label granularity), not in the renderer's disclosure widgets. The renderer is ~60 lines of DOM code in `app/src/ui/console.ts` — worth reading as the minimal reference implementation of "evidence, verbatim, scannable".
