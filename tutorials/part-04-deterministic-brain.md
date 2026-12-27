# Part 4 — The Deterministic Brain: Adapter Rules and the LLM Seam

> **Status:** Completed: Parts 0–3 | **Active:** Part 4 — DeterministicAdapter | **Next:** Part 5 — The Agent Loop
>
> **Prerequisites badge:** Parts 1–3 on disk · non-blocking

**The Target:** the `DeterministicAdapter` — an eight-rule decision policy behind the `LLMAdapter` interface — plus the perception function that turns a goal sentence into typed intent flags, and the exact seam where a real language model would plug in.

## The Concept

**What.** The adapter is the agent's brain: given the goal, the plan, the memory transcript, the visible tools, and the step budget, it returns exactly one decision — a thought plus either a tool action or a final answer. Ours is rule-based and therefore **deterministic**: same request in, same decision out, forever.

**Why.** Reproducibility is not an academic nicety; it is what makes the rest of the course possible. Tests that assert "the agent computes 2142 and never retries a blocked action" only work because the brain is a function. Determinism also gives you a *golden trace* discipline: record a run once, and every future refactor must either reproduce it byte-for-byte or justify a reviewed diff. When you later swap in a real LLM, you keep that discipline with recorded cassettes and regression suites — the architecture does not change, only the risk profile does.

**When.** Always design against the adapter interface; implement it with a deterministic policy in development and evaluation, and with a real model behind the same interface in production. The seams matter more than the model.

**How.** Eight ordered rules, each cheap to check, each a teaching example of a real agent-runtime concern. In priority order:

1. **Budget** — steps taken ≥ max → compose from what exists. Never loop forever.
2. **Guardrail block** — last observation begins `[BLOCKED BY GUARDRAIL` → compose from *clean* observations only. A blocked action is terminal; retrying it is how agents get jailbroken twice.
3. **Tool error** — `ERROR: no numbers` → answer honestly ("cannot compute"); other `ERROR:` → fall back to earlier observations. Errors are *protocol*, not exceptions.
4. **Compute intent** — calculator has not answered yet → call it with `{op, values}` extracted from the goal.
5. **Search intent** — knowledge base has not answered → call `knowledgeSearch`.
6. **Draft intent** — text stats has not answered → ground the summary in counts.
7. **Compose** — every planned step has an observation → final answer citing the tool that produced each fact.

Rule 7 is the honesty rule: the composer either states the computed figure, the cited knowledge snippet, or — if there is nothing — *"I could not gather evidence... I am reporting that instead of guessing."* An agent that cannot say "I don't know" is a liability, not a product.

## The Implementation

Perception, from `app/src/core/llm.ts`:

```typescript
export function perceive(goal: string): Perception {
  const normalized = goal.trim().replace(/\s+/g, " ");
  const lower = normalized.toLowerCase();
  const words = lower.split(/[^a-z0-9.]+/).filter(Boolean);
  const keywords = [...new Set(words.filter((w) => w.length > 2))];
  const numbers = (normalized.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
  return {
    goal: normalized, keywords, numbers,
    wantsSearch: /\b(find|look ?up|search|research|who|what is|when|where)\b/.test(lower),
    wantsCompute: /\b(compute|calculate|sum|total|average|count|add|multiply|compare)\b/.test(lower),
    wantsDraft: /\b(draft|write|summarize|summary|rewrite|translate|outline)\b/.test(lower),
  };
}
```

Kept deliberately naive — the teaching point is the *typed contract* around perception, not the regexes. The decision core (abridged; full source is 230 commented lines):

```typescript
// Rule 2: a guardrail block is terminal for that action.
if (/^\[BLOCKED BY GUARDRAIL/.test(last)) {
  return {
    thought: "A guardrail blocked the last action; retrying it would be unsafe. " +
             "Composing from clean observations only.",
    finalAnswer: this.compose(
      perception.goal,
      observations.map((o) => o.content)
        .filter((o) => !/^\[BLOCKED BY GUARDRAIL/.test(o)),
    ),
  };
}
```

**Swapping in a real model.** The seam is exactly one class. A production `OpenAIAdapter implements LLMAdapter` would serialize `DecisionRequest` (goal, transcript, tool schemas) into a structured prompt, call the model, and *coerce* the reply into the one-of contract — rejecting both/neither responses and re-asking. Everything downstream (loop, guardrails, trace, tests) is unchanged. The workbook's Lab 4.1 has you write the prompt template; the book's Chapter 7 covers provider SDKs, retries, and cost controls.

## The Verification

```bash
cd app && npx vitest run tests/llm.test.ts
```

Expected: `Tests 14 passed`. Two worth quoting:

```typescript
it("recovers from a failed calculator call by composing gracefully", () => {
  const d = adapter.decide(request("Compute the total", "ERROR: no numbers provided"));
  expect(d.finalAnswer).toBeDefined();
  expect(d.thought).toMatch(/calculator needs numbers/i);
});

it("compose is honest when there is no evidence", () => {
  expect(adapter.compose("Find the policy", [])).toMatch(/could not gather evidence/i);
});
```

**Pitfall trap (workbook Lab 4.2):** swap rule 2 to *retry once* on a guardrail block and re-run the poisoned-document integration test — the blocked count jumps and the injected directive gets two chances to leak. This is the "why never retry" experiment; the book's Chapter 8 walks the full attack tree.

Concepts you now own: **adapter seam**, **decision policy as ordered rules**, **golden traces**, **honest composing**. Next: the loop that ties perception, planning, decisions, guardrails, and tools into a running agent.
