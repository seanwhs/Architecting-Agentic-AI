# Chapter 5 The Brain and the Seam: Deterministic by Design

**In this chapter:** the adapter interface as the seam of the whole architecture; the perception function; the eight ordered decision rules of the `DeterministicAdapter`; and the exact procedure for swapping in a real language model without touching anything downstream.

> **Key Concept — The adapter seam:** the loop speaks to the brain through exactly two methods — `decide(request): AgentDecision` and `compose(goal, observations): string`. Rule engine or language model: the body of the system cannot tell, and does not care.

## 5.1 What, why, when, how

**What.** The adapter is the component that turns *state* into *one decision*. Given the goal, the plan, the memory transcript, the visible tools, the steps taken, and the budget, it returns a thought plus either a tool action or a final answer — never both, never neither.

**Why an interface at all?** Because the difference between a teaching runtime and a production runtime must be a *swappable part*, not a rewrite. Our tests assert exact answers ("the run computes 2142", "the agent never retries a blocked action"); those assertions are only possible against a deterministic brain. Our demos run offline in a browser sandbox with zero API keys; that is only possible against a deterministic brain. Our production guidance — retries, cassettes, cost controls — plugs into the same interface. The seam is what lets one codebase serve classroom, sandbox, and production honestly.

**When.** Design against the interface from the first line. Implement the deterministic adapter first *even if you intend to use a real model on day two*: it is the executable specification of what "decide" must mean, and it becomes your evaluation oracle once the real model arrives.

**How.** A perception function that types the goal, then eight ordered rules. The full adapter is 230 commented lines in `app/src/core/llm.ts`; below are the load-bearing parts.

## 5.2 Perception: typing the goal

```typescript
export function perceive(goal: string): Perception {
  const normalized = goal.trim().replace(/\s+/g, " ");
  const lower = normalized.toLowerCase();
  const keywords = [...new Set(lower.split(/[^a-z0-9.]+/).filter(w => w.length > 2))];
  const numbers = (normalized.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
  return {
    goal: normalized, keywords, numbers,
    wantsSearch: /\b(find|look ?up|search|research|who|what is|when|where)\b/.test(lower),
    wantsCompute: /\b(compute|calculate|sum|total|average|count|add|multiply|compare)\b/.test(lower),
    wantsDraft: /\b(draft|write|summarize|summary|rewrite|translate|outline)\b/.test(lower),
  };
}
```

These regexes are intentionally naive — the teaching point is the *typed contract* (`Perception` with boolean intent flags and extracted numbers), not the NLP. Swap in an intent classifier or a small model later; every rule below reads the flags, never the raw text. That indirection is why the eight rules stay readable: they speak in intents, not keywords.

## 5.3 The eight rules, in priority order

The adapter checks rules top-down and returns on the first hit. Priority order *is* the safety policy, expressed as a switch statement.

**Rule 1 — Budget.** If steps taken ≥ max steps, compose from whatever evidence exists. Never loop forever; a dead agent that answers is better than a live agent that bills.

**Rule 2 — Never retry a block.** If the last observation begins `[BLOCKED BY GUARDRAIL`, compose the final answer from *clean* observations only. This is the most important rule in the file, and Chapter 8 justifies it at length: an agent that retries after a guardrail block gives an attacker two chances at the same gate. One block, one fallback, terminal.

```typescript
if (/^\[BLOCKED BY GUARDRAIL/.test(last)) {
  return {
    thought: "A guardrail blocked the last action; retrying it would be unsafe. " +
             "Composing from clean observations only.",
    finalAnswer: this.compose(perception.goal,
      observations.map(o => o.content)
        .filter(o => !/^\[BLOCKED BY GUARDRAIL/.test(o))),
  };
}
```

**Rule 3 — Errors are routing, not despair.** `ERROR: no numbers provided` from the calculator means the *goal* lacked numbers — answer honestly with what is known. Any other `ERROR:` means the tool path failed — fall back to earlier observations. Either way the agent degrades gracefully instead of crashing or repeating itself.

**Rule 4 — Compute intent, calculator first.** If the goal wants a number and no `CALCULATOR RESULT` is in memory, call the calculator with `{op, values}` extracted from the goal (`sum` by default; `average` when the word appears). This rule makes our invoice scenario deterministic: same goal, same call, same 2142, every time.

**Rule 5 — Search intent, knowledge base.** Facts must come from the knowledge base, never from the composer's imagination. If a `KNOWLEDGE RESULT` is already in memory, skip; the search tool's no-match message ("Report the gap; do not invent facts") then binds the composer's honesty in the final answer.

**Rule 6 — Draft intent, stats first.** Summaries ground themselves in computed counts before prose. A summary that begins with measurable facts is auditable; one that begins with adjectives is not.

**Rule 7 — Compose.** Every planned step has an observation: produce the final answer, and cite the tool that produced each fact — *"This figure comes from the deterministic calculator tool, so it is reproducible."*

**Rule 8 — Compose with honesty.** No observations at all: *"I could not gather evidence for this goal... I am reporting that instead of guessing."* An agent that cannot say "I don't know" is a liability wearing a lanyard.

{{fig:fig-adapter-seam.png|Figure 5: The adapter seam. Swap the brain, keep the body — guardrails, trace, memory, and tests are untouched.}}

## 5.4 Swapping in a real model: the procedure

The seam is one class. A production `OpenAIAdapter implements LLMAdapter` does four things inside the same two methods:

1. **Serialize** the `DecisionRequest` into a structured prompt: system instructions, the tool schemas (from `availableTools`), the memory transcript, the goal, and the step budget.
2. **Call** the model with structured output enforced where the provider supports it, and retries with backoff where it does not.
3. **Coerce** the reply into the one-of contract: if the model returns both an action and an answer, or neither, or a call to a nonexistent tool, re-ask once with a corrective note, then fail loudly. The violation is a defect to surface, not a case to silently patch — silently patching teaches your evaluation suite to ignore real defects.
4. **Cache and replay.** Record every (request, response) pair as a cassette; the evaluation suite of Chapter 10 replays them so adapter changes are reviewed as trace diffs.

Everything downstream — the loop, the guardrail gates, the trace namespaces, the 79 tests that assert on loop *behavior* rather than adapter *text* — runs unchanged. That is the point of the seam, and the reason this chapter is the shortest "hard" chapter in the book: the hard part was the contract, and Chapter 2 already wrote it.

> **Key Concept — Golden traces survive the swap:** when the brain changes from rules to model, recorded runs are your regression suite. If a refactored adapter changes a trace, the change is either an improvement you reviewed or a regression you blocked. There is no third category.

## Chapter checklist

You should be able to: recite the eight rules in order and name the failure each prevents; explain why rule 2 forbids retries; write the four-step procedure for swapping in a real model; and say precisely why the deterministic adapter exists even though real systems use real models. Workbook Labs 5.1–5.3 rehearse all four. Next: the loop that ties everything together.

## 5.5 Worked example: the invoice scenario, turn by turn

The eight rules are easiest to trust when watched deciding. Here is the invoice goal — "Compute the total of 1180, 645, 230 and 87 from the invoice" — as the adapter sees it, turn by turn. This is the same run as Chapter 14's walkthrough one, but from *inside* the brain.

**Turn zero — the request.** The loop assembles: `perception` (compute=true, numbers=[1180, 645, 230, 87]), the two-step plan, an empty memory, all four tools, `stepsTaken=0`, `maxSteps=8`. Rules walk in order. Rule 1: 0 < 8, pass. Rule 2: no observations, no block prefix — pass. Rule 3: no `ERROR:` — pass. Rule 4: compute intent, no `CALCULATOR RESULT` in memory, calculator visible, `arithmeticInput` extracts `{op:"sum", values:[1180,645,230,87]}` — **fire**. The thought states the why: "The goal asks for a numeric result; using the calculator tool."

**Turn one — after the observation.** Memory now holds one observation, `CALCULATOR RESULT: 2142`. Rule 1 passes; rule 2 passes (no block); rule 3 passes; rule 4 *fails its guard* — the memory check finds the calculator already answered, which is what makes the rule idempotent; rule 5's search flag is false; rule 6's draft flag is false; rule 7 fires: compose. The composer finds the `CALCULATOR RESULT` line and emits the citation-flavored answer — *"the computed result is 2142. This figure comes from the deterministic calculator tool, so it is reproducible."*

Two things to notice. First, **the loop terminated in one tool call** — the plan had two steps, the run took one action plus a compose, and nobody minded: plans are intentions, rules are decisions, and the trace records how the gap resolved. Second, **every guard in rule 4 is a state check on memory, not a private flag**: the adapter is stateless between calls (its only state is the request), which is what makes it trivially restartable, cacheable, and testable. A brain that keeps secrets cannot be audited.

Now perturb it, as the workbook's Lab 5.2 does: drop the number 87 from the goal, and the run computes 2057 with the same thought sequence — wrong input, wrong answer, *correctly derived*, exactly the property you want when triaging a wrong number. Remove all numbers: rule 4's `arithmeticInput` returns undefined, rules fall through to 7, and the composer honestly reports no evidence (rule 8's honesty path through rule 7's empty-observation branch). Make the calculator fail (`values: "abc"` slips a hypothetical validation gap): rule 3 routes the `ERROR:` into a graceful compose from earlier observations — which are none, so honesty again. Same brain, four behaviors, all explainable from the rules — that is what "deterministic by design" buys, and it is the property to demand of any brain you install at the seam.
