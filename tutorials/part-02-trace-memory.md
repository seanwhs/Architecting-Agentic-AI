# Part 2 — Trace & Memory: The Agent's Black Box and Working Set

> **Status:** Completed: Parts 0–1 | **Active:** Part 2 — Trace & Memory | **Next:** Part 3 — Tools
>
> **Prerequisites badge:** `types.ts` on disk from Part 1 · non-blocking

**The Target:** two working modules — `InMemoryTrace`, an append-only audit log of every phase transition, and `WorkingMemory`, a bounded transcript that simulates a context window — each covered by unit tests you can run right now.

## The Concept

**What.** The **trace** is a chronological, append-only record of everything the agent did: every thought, plan, tool call, guardrail block, and summary, with a sequence number and phase tag. The **memory** is different and plays a different role: it is the *rolling window of text the model actually sees* when making its next decision.

**Why.** Confusing these two is the most common architecture mistake in agent projects. The trace exists for *humans and auditors*: when a regulator, a security team, or your future self asks "why did the agent do that?", the trace must answer without interpretation. The memory exists for the *model*: because context windows are finite and expensive, old turns must fall out in a principled way. An agent without a trace is undebuggable; an agent without bounded memory is unbankable — its cost per turn grows forever and its oldest context silently truncates under you.

**When.** Build both from the very first prototype. Retrofitting a trace onto a working demo means re-plumbing every function signature; starting with `Trace` as a constructor dependency (Part 1's `ToolContext`) makes it free. Bound the memory from day one too — a context limit is not an edge case, it is the normal operating condition of every production agent.

**How.** Two tiny classes, no dependencies:

## The Implementation

`app/src/core/events.ts`:

```typescript
import type { AgentPhase, Trace, TraceEvent } from "./types.js";

export class InMemoryTrace implements Trace {
  events: TraceEvent[] = [];
  private nextSeq = 0;

  append(phase: AgentPhase, label: string, detail: string): void {
    this.events.push({
      seq: this.nextSeq++,
      phase,
      label,
      detail,
      timestamp: Date.now(),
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

`app/src/core/memory.ts`:

```typescript
import type { Memory, MemoryTurn } from "./types.js";

export class WorkingMemory implements Memory {
  turns: MemoryTurn[] = [];
  constructor(private readonly maxTurns = 24) {}

  append(role: MemoryTurn["role"], content: string): void {
    this.turns.push({ role, content });
    if (this.turns.length > this.maxTurns) {
      // FIFO: the oldest turns fall out; the agent re-pins the goal each
      // turn, so dropping the oldest observation is safe for our demos.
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

Design notes worth internalizing. The trace's `label` field is a *namespaced string* (`tool:calculator`, `guardrail:blocked`, `team:report`), so `byLabel(prefix)` becomes the single query API for tests and the console UI — no second query language. Sequence numbers are assigned by the trace, not passed in, which makes interleaved writers (multi-agent, Part 7) still produce a globally ordered log. Memory's transcript is a rendered string, not a data structure, because its consumer is the adapter's "prompt builder" — exactly what a real LLM call would serialize.

## The Verification

These tests ship in `app/tests/memory.test.ts` and `app/tests/trace.test.ts`:

```bash
cd app && npx vitest run tests/memory.test.ts tests/trace.test.ts
```

Expected:

```text
Test Files  2 passed (2)
     Tests  8 passed (8)
```

**Pitfall trap (workbook Lab 2.1):** raise `maxTurns` to 1_000_000 and run the six-week throughput scenario in the workbook; measure memory growth per turn. The lesson: *unbounded context is a slow-motion outage*, and the fix belongs in the data structure, not in a cleanup cron.

Concepts you now own: **audit trace**, **phases as function boundaries**, **working memory vs. audit log**, **context window simulation**. Next: hands — the tool registry and the four built-in tools.
