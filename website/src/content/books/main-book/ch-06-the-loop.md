# Chapter 6 The Loop: Assembling the GoalDrivenAgent

**In this chapter:** the while-loop that makes the agent; the five loop invariants; the exact semantics of blocks, budgets, and stop reasons; and the reset discipline that makes runs independent.

> **Key Concept — The choke point:** every decision passes the guardrail gate, every observation passes the scrubber, every phase boundary writes the trace, and the cost is bounded by construction. Auditability, containment, and cost control are properties of the *loop*, not of the model.

## 6.1 The shape of the run

A run is one method call: `run(goal): RunResult`. Inside, five phases execute in order, and the trace records each boundary — which is why Chapter 3's trace design matters retroactively: the phase tags (`perceive`, `plan`, `act`, `reflect`) in the event type exist *because* the loop needs to mark these boundaries. The phases:

```text
perceive -> plan -> [ decide -> guardrail -> act -> observe ]* -> reflect
```

Perception and planning happen once per run. The bracketed cycle repeats until the adapter returns a final answer or the budget is spent. Reflection always runs — even after a budget exit — because the trace summary ("steps=8 blocked=1 stop=max-steps") is what dashboards and tests consume.

## 6.2 The loop, abridged

The full class is 200 lines in `app/src/core/agent.ts` (constructor, run, reset, helpers); the heart:

```typescript
while (steps < this.maxSteps) {
  const decision = this.adapter.decide({
    perception, plan: this.planSteps, memory: this.memory,
    availableTools: this.registry.list(),          // ALL tools, not just allowed
    stepsTaken: steps, maxSteps: this.maxSteps,
  });

  this.memory.append("thought", decision.thought);
  this.trace.append("act", "thought", decision.thought);

  if (decision.finalAnswer !== undefined) {
    answer = decision.finalAnswer;
    stopReason = "final-answer";
    break;
  }

  const verdict = this.guardrails.checkToolCall(decision.action!);
  if (!verdict.allowed) {
    blockedCount++;
    this.trace.append("act", "guardrail:blocked", `${verdict.rule}: ${verdict.reason}`);
    this.memory.append("observation",
      `[BLOCKED BY GUARDRAIL ${verdict.rule}] ${verdict.reason}`);
    steps++;                                        // blocks count as work
    continue;
  }

  const result = executeTool(this.registry, decision.action!.tool,
    decision.action!.input, { memory: this.memory, trace: this.trace });
  const processed = this.guardrails.processObservation(result.output);
  if (processed.blocked) {
    blockedCount++;
    this.trace.append("act", "guardrail:blocked",
      `${processed.blocked}: observation scrubbed from context`);
  } else {
    this.trace.append("act", `tool:${decision.action!.tool}`, result.output);
  }
  this.memory.append("observation", processed.text);
  steps++;
}
```

## 6.3 Five invariants, and why each is load-bearing

**Invariant 1 — The adapter sees every tool; the runtime enforces the policy.** The decision request passes `registry.list()` unfiltered. This mirrors real agent frameworks, where the model may *choose* anything and the harness *authorizes* the choice. The alternative — hiding disallowed tools from the adapter — feels safer and is actually worse for the security story: it means the guardrail gate never gets exercised, and the first time a policy misconfiguration lets a hidden tool through, no codepath exists to block it. Defense lives at the gate, not at the blinds.

**Invariant 2 — A block is terminal for that action.** The blocked branch appends the canonical observation `[BLOCKED BY GUARDRAIL <rule>] ...` — the *same prefix* the observation scrubber uses (Chapter 8) — and increments `steps`. The adapter's rule 2 sees the prefix and refuses to retry. One prefix, two block paths, one no-retry rule: this symmetry is deliberate, and the workbook's Lab 6.2 breaks it to watch the agent hammer a denied tool until the budget dies.

**Invariant 3 — Blocks count as work.** The `steps++` in the blocked branch is easy to "fix" away and fatal to remove: without it, a denied tool costs nothing, the loop never advances, and the budget never protects anyone. Worst-case cost is `maxSteps × cost-of-one-cycle`; blocks are cycles.

**Invariant 4 — Nothing enters memory unscrubbed.** The observation that reaches `memory.append` is `processed.text` — truncated to policy size, PII-redacted, injection-scanned — *never* `result.output` raw. This single line is the containment architecture from Chapter 1, expressed as a variable choice.

**Invariant 5 — Runs are independent.** `reset()` clears memory, trace, and the plan; the constructor wires fresh collaborators. Cross-run leakage — yesterday's observations informing today's answer — is the subtlest bug class in agent systems, and the reference runtime makes it structurally impossible rather than test-dependent.

## 6.4 Stop reasons and the success predicate

The `RunResult` returned after reflection carries one of three stop reasons. `final-answer` means the adapter declared completion. `max-steps` means the budget expired mid-work — reflection composes the best available answer and flags it. `policy-exhausted` means the adapter had neither an action nor an answer — a contract violation surfaced defensively. The **success predicate** (Chapter 2) combines them: *final answer, zero blocks, and at least one clean observation informed the answer.* The last clause exists because a "successful" answer built from nothing is the most expensive failure mode an agent has — it is confident, it is wrong, and nothing in a naive dashboard flags it.

{{fig:fig-budget-curve.png|Figure 10: Cost grows linearly with budget while success saturates (synthetic illustrative values). Budget-setting procedure: pick the knee, add one, stop.}}

## 6.5 Choosing the budget

The budget is the one number operations will ask you about. Set it from the curve, not from anxiety: run your golden scenarios at budgets 2, 4, 6, 8, 10, 12; record tokens and success; find the knee where success flattens; add one step of headroom; stop. In the illustrative data above, success saturates near budget 8 while cost keeps climbing — so 8 is the answer, and 12 is the number to quote when someone asks "what happens if it gets stuck?" (it gets stuck *cheaper* than it would at 24). Re-run the curve when scenarios or tools change; a budget is a policy, and policies get reviewed.

> **Key Concept — Bounded by construction:** if you cannot compute `maxSteps × (decision cost + tool cost)` before the first run, the loop is not finished. Hope is not a budget.

## Chapter checklist

You should be able to: trace a blocked call through the loop and name every side effect; explain why the adapter sees all tools; compute a worst-case cost; state the success predicate from memory; and explain why `steps++` appears in the blocked branch. Workbook Labs 6.1–6.3 cover the trace walk-through, the broken-`steps++` experiment, and a budget-curve run on your own scenario. Next: the guardrail engine the loop has been calling all along.

## 6.6 Idempotency, restartability, and what happens if the process dies

Production loops die: deploys, provider blips, the ops engineer's redeploy at 4 p.m. Friday. A loop built like ours resumes safely because of three properties that were cheap to build and are priceless to inherit. **Statelessness of the brain:** the adapter holds nothing between calls (Chapter 5.5), so a killed run loses nothing that a restart cannot rebuild from the trace. **The trace as recovery journal:** every completed phase and every observation is in the log before it is consumed, so a restarted run can be resumed *from the trace* — replay the goal, fast-forward through recorded observations, continue at the first missing event. (The reference runtime does not implement resume; the roadmap of Chapter 12 does, and the design cost nothing because the journal already existed.) **Idempotent tools:** pure functions replay identically; side-effecting tools need idempotency keys *in the tool contract* before the loop may retry them — the reason Chapter 2's `Tool` type carries a context object and the hardening checklist carries the key requirement.

The same three properties answer the audit question "what exactly did the agent do after the crash?" with "read the trace; the trace is the run." That sentence is this book in miniature: the durable artifact is evidence, not vibes.

## 6.7 Anti-pattern gallery: four loops that look right

The fastest way to trust the invariants is to see their absence. Four loop shapes from real code reviews, each plausible, each wrong.

**The eager loop:** calls the tool *before* the guardrail check "to save a round trip." Every block now happens after the side effect — the guardrail becomes documentation. Chapter 6's gate order exists precisely so the side effect is the last thing that can happen.

**The forgiving loop:** on contract violation (both action and answer present), "prefers" the answer and moves on. The violation is now invisible — the evaluation suite never sees it, and the first loud failure happens in a demo you do not control. Chapter 6 surfaces violations as trace events; Chapter 9 tests that they surface.

**The optimistic loop:** `steps++` only on successful tool calls, so blocks are free. The budget stops bounding anything; the denied-tool run of Chapter 14.4 spins until some other failure saves it. The `steps++` in the blocked branch is one character of security.

**The chatty loop:** appends every tool result to memory *and* renders every thought into the answer string. Memory bloats, the answer becomes a debug log, and the citation discipline drowns. Answers are composed from observations; thoughts are trace material; the two streams exist because their readers differ.

Each of these ships with its own lab in the workbook's Lab 6.4, each illustrated by the trace that exposes it. Break the invariants in a classroom, not in production — that is what the labs are for.
