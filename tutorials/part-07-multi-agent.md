# Part 7 — Multi-Agent Teams: Planner, Workers, Critic

> **Status:** Completed: Parts 0–6 | **Active:** Part 7 — Multi-Agent Orchestration | **Next:** Part 8 — Testing Strategy
>
> **Prerequisites badge:** Parts 1–6 on disk · non-blocking

**The Target:** the `AgentTeam` — a deterministic planner that decomposes a goal, two worker agents that execute subtasks with full tool access, and a critic that accepts or rejects each subtask against explicit criteria — producing a consolidated report that only contains accepted work.

## The Concept

**What.** A multi-agent system is not several chatbots in a group chat. It is a *division of labor with quality control*: a **planner** turns one goal into ordered subtasks; **workers** run the existing single-agent loop on each subtask; a **critic** reviews every result against named criteria and rejects what fails.

**Why.** Single agents fail in two predictable ways. Long tasks blow the context window and the step budget; and one agent grading its own homework tends to pass it. Separation of roles attacks both: each worker gets a *small* task that fits its budget, and the critic is a different function with different criteria — it never sees the worker's reasoning, only the work product, which is exactly what you want from review. The critic is also where "the answer leaned on blocked actions" gets caught (criterion: no guardrail blocks in the answer), turning a security property into a quality gate.

**When.** Add a team when subtasks are decomposable and independently verifiable — research reports, multi-source reconciliation, batch triage. Do not add one when a single loop finishes under budget; multi-agent multiplies traces, latency, and failure surfaces, and those costs must buy something.

**How.** `planGoal` is a rule-based decomposer: numeric compute intents become a compute task, factual intents become a lookup task, and every plan ends with a synthesis task. `critique(task, answer)` applies four explicit, testable criteria — minimum substance (≥ 20 chars), no "no evidence" confession, no "do not invent facts" confession, no guardrail-blocked content — and returns an accept/reject with the *reason stated*. Workers round-robin across two `GoalDrivenAgent` instances, each with private memory and a shared trace (`team:worker1` labels), so failures stay isolated but the audit story stays whole.

## The Implementation

`app/src/agents/team.ts` — the run method (abridged):

```typescript
run(goal: string): TeamResult {
  const plan = planGoal(goal);
  const results: SubTaskResult[] = [];

  plan.forEach((task, i) => {
    const worker = this.workers[i % this.workers.length];
    const run = worker.run(task);
    const verdict = critique(task, run.answer);
    results.push({ task, answer: run.answer,
      accepted: verdict.accepted, critique: verdict.critique });
    this.trace.append("act", `team:worker${(i % this.workers.length) + 1}`,
      `${task} -> accepted=${verdict.accepted}`);
  });

  const accepted = results.filter((r) => r.accepted);
  const report = accepted.length === 0
    ? `No subtask met the critic's criteria for "${goal}". ` +
      `Escalate to a human with the trace; do not fabricate a report.`
    : [`Report for: ${goal}`, "",
       ...accepted.map((r, i) => `${i + 1}. ${r.answer}`), "",
       rejectedCount > 0
         ? `${rejectedCount} subtask(s) were rejected by the critic and are excluded.`
         : "All subtasks passed the critic's review."].join("\n");

  this.trace.append("reflect", "team:report",
    `plan=${plan.length} accepted=${accepted.length} rejected=${rejectedCount}`);
  return { plan, results, report, rejectedCount };
}
```

The zero-acceptance branch is the ethical core of the pattern: a team whose every subtask failed must **escalate, not improvise**. In production this is where you page a human — the trace you attach is the one this course has been teaching you to read since Part 2.

## The Verification

```bash
cd app && npx vitest run tests/team.test.ts
```

Expected: `Tests 9 passed`. The decisive one:

```typescript
it("excludes rejected subtasks instead of fabricating a report", () => {
  const team = makeTeam({ allowedTools: [] });
  const r = team.run("Compute the total of 5 and 6");
  expect(r.rejectedCount).toBeGreaterThan(0);
  expect(r.report).toMatch(/No subtask met the critic's criteria/);
  expect(r.report).not.toContain("11");   // the number it was tempted to invent
});
```

**Pitfall trap (workbook Lab 7.1):** let the critic see the worker's *thought* trace and pass it — notice how the review becomes a rubber stamp ("the reasoning looked thorough"). Critiques must judge artifacts, not intentions.

Concepts you now own: **role separation**, **critic criteria**, **escalation over fabrication**, **trace namespace for teams**. Next: the testing strategy that keeps all of it provable as the system grows.
