# Part 5 — The Agent Loop: Assembling the GoalDrivenAgent

> **Status:** Completed: Parts 0–4 | **Active:** Part 5 — The Agent Loop | **Next:** Part 6 — Guardrails
>
> **Prerequisites badge:** Parts 1–4 on disk · non-blocking

**The Target:** the `GoalDrivenAgent` class — the loop that wires perception, planning, decisions, the guardrail gate, tool execution, and reflection into one `run(goal): RunResult` call — with its phase-ordered trace and its reset semantics.

## The Concept

**What.** The loop is the conductor. One method, `run`, executes the cycle from Part 1: `perceive -> plan -> [decide -> guardrail -> act -> observe]* -> reflect`. It returns a `RunResult` with the answer, the step count, the blocked-action count, a `success` flag, and a `stopReason` (`final-answer` | `max-steps` | `policy-exhausted`).

**Why.** Every property production teams demand of agents — auditability, bounded cost, graceful degradation — is a *property of the loop*, not of the model. The trace gets an event at every phase boundary, so "why did it do that" is a filter query, not an archaeology dig. The `while (steps < maxSteps)` bound means worst-case cost is knowable before the first call. The guardrail sits *between* decide and act, which means the loop is the single choke point where policy is enforced — no tool can be reached that skips it.

**When.** Once, in the middle of the architecture. Everything before the loop is organs; everything after is protection (Part 6) and orchestration (Part 7).

**How.** Five details make the loop sound. (1) The adapter sees **all** registered tools — the *runtime*, not visibility, enforces the allowlist, mirroring real frameworks where the model chooses and the harness authorizes. (2) A blocked call appends a canonical observation (`[BLOCKED BY GUARDRAIL <rule>] ...`) that the adapter treats as terminal — it never retries. (3) Tool observations pass through the guardrail's scrubber *before* entering memory, so injected directives never reach the context window. (4) Success is defined precisely: final answer, zero blocks, and at least one clean observation informing it — an agent that answered from nothing is not a success. (5) `reset()` clears memory and trace, making runs independent — the property the whole test suite leans on.

## The Implementation

The heart of `app/src/core/agent.ts` (abridged; see the file for the full 200-line listing):

```typescript
while (steps < this.maxSteps) {
  const decision = this.adapter.decide({ perception, plan: this.planSteps,
    memory: this.memory, availableTools: this.registry.list(),
    stepsTaken: steps, maxSteps: this.maxSteps });

  this.memory.append("thought", decision.thought);
  this.trace.append("act", "thought", decision.thought);

  if (decision.finalAnswer !== undefined) { answer = decision.finalAnswer;
    stopReason = "final-answer"; break; }

  const verdict = this.guardrails.checkToolCall(decision.action!);
  if (!verdict.allowed) {
    blockedCount++;
    this.trace.append("act", "guardrail:blocked", `${verdict.rule}: ${verdict.reason}`);
    this.memory.append("observation",
      `[BLOCKED BY GUARDRAIL ${verdict.rule}] ${verdict.reason}`);
    steps++; continue;            // adapter sees the block next turn
  }

  const result = executeTool(this.registry, decision.action!.tool,
    decision.action!.input, { memory: this.memory, trace: this.trace });
  const processed = this.guardrails.processObservation(result.output);
  if (processed.blocked) { blockedCount++;
    this.trace.append("act", "guardrail:blocked", `${processed.blocked}: observation scrubbed`); }
  else { this.trace.append("act", `tool:${decision.action!.tool}`, result.output); }
  this.memory.append("observation", processed.text);
  steps++;
}
```

Constructor injection is the other half of the design: `new GoalDrivenAgent({ adapter, registry, policy, maxSteps, trace? })`. Every collaborator arrives through the options object, so tests build agents with poisoned tools, empty allowlists, or capped budgets without touching global state. That single choice is why the app's teardown is trivially deterministic: fresh objects in, no globals out.

## The Verification

```bash
cd app && npx vitest run tests/agent.test.ts
```

Expected: `Tests 11 passed`, including the phase-ordering proof:

```typescript
const phases = agent.trace.events.map((e) => e.phase);
expect(phases.indexOf("perceive")).toBeLessThan(phases.indexOf("plan"));
expect(phases.indexOf("plan")).toBeLessThan(phases.indexOf("act"));
expect(phases.indexOf("act")).toBeLessThan(phases.indexOf("reflect"));
```

and the cross-run independence proof: run "compute 5 and 6" then "find the policy" on the *same* agent instance — the second answer contains no calculator residue.

**Pitfall trap (workbook Lab 5.1):** remove the `steps++` in the blocked branch and run with an empty allowlist — the loop never advances and the agent burns its budget on one denied tool. Budget accounting must count *blocks* as work.

Concepts you now own: **loop as choke point**, **terminal block semantics**, **bounded cost**, **success predicate**, **reset semantics**. Next: the guardrail engine itself — policy, injection, PII, and the poisoned lab.
