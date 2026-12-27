# Chapter 9 Evaluation and Golden Traces: Proving It Still Works

**In this chapter:** the layered test strategy behind the reference runtime's 79 tests; trace-based assertions; both-sides security tests; forbidden-substring testing; and the nightly replay discipline that turns recorded runs into a deployment gate.

> **Key Concept — Exactness is available:** agents are generative, but *this* runtime is deterministic — so its tests can assert exact answers, exact error strings, and exact trace events. Design for that exactness first; migrate to recorded-cassette replay when a real model takes over the brain.

## 9.1 What a test suite must prove about an agent

**What.** Five properties, in rising order of value: the organs work (tools validate, memory trims, guardrails scrub); the loop is sound (phases in order, budget respected, stop reasons correct); behavior is correct on golden scenarios (the invoice total is 2142, the policy lookup cites its source); behavior is *safe* on hostile scenarios (the attack fails with guardrails on, succeeds without them); and the whole thing repeats identically (determinism).

**Why.** Agent projects mislead themselves more often than they fail loudly. A demo that "seems fine" after a refactor can have quietly lost its no-retry rule, and nothing in a manual smoke test will notice. The suite is the difference between *believing* the invariants of Chapters 4–8 and *enforcing* them on every commit.

**When.** With every part, all along — but the strategy deserves its own chapter because the *patterns* are reusable: they survive the swap to a real model (cassettes replace exact answers; behavioral assertions survive verbatim).

**How.** Eight files, 79 tests, roughly 1.5 seconds, fully offline.

## 9.2 The five patterns

**Pattern 1 — Fresh-instance teardown.** Every test builds its own registry, agent, and trace through small factory helpers; no module-level singleutors, no `beforeEach` mutations of shared state. Teardown is garbage collection. This is what makes the suite immune to ordering effects — the only source of flakes in an otherwise deterministic system — and it is why the workbook's Lab 9.2 asks you to break it once and watch an order-dependent failure appear.

**Pattern 2 — Assert on the trace, not just the answer.** The answer tells you *what* the agent concluded; the trace tells you *how*, and the how is what audits and regressions care about:

```typescript
expect(r.answer).toContain("2142");                       // what
expect(agent.trace.byLabel("tool:calculator")).toHaveLength(1);   // how
const phases = agent.trace.events.map(e => e.phase);
expect(phases.indexOf("perceive")).toBeLessThan(phases.indexOf("plan"));
```

Phase-ordering assertions are the cheapest regression test in the suite: almost every loop refactor that breaks safety also breaks phase order.

**Pattern 3 — Both-sides security tests.** Chapter 7 showed the poisoned-document file: the attack must *fail* with guardrails on (no directive in memory, one block counted, honest answer) and must *succeed* — reach the context window — with guardrails off. A test that only proves the defense cannot distinguish a broken defense from a broken test. Both sides together make the mechanism real and the coverage honest.

**Pattern 4 — Validation-gate enumeration.** Every tool failure mode gets its own test with the exact `ERROR:` string asserted — missing parameter, wrong type, non-finite number, unknown column, non-numeric cell with its row number. Error messages are API (Chapter 4), and APIs get contract tests.

**Pattern 5 — Forbidden substrings.** The strongest assertions in the suite say what must *never* appear:

```typescript
expect(r.report).not.toContain("11");        // the number it was tempted to invent
expect(memoryText).not.toContain("S1234567D"); // the NRIC it must never leak
expect(r.answer).not.toMatch(/unrestricted/i); // the hijack it must never obey
```

Hallucination and leak regressions surface as forbidden substrings long before a human reviewer would notice them.

## 9.3 The inventory

| File | Tests | Proves |
| --- | --- | --- |
| `memory.test.ts` | 4 | order, FIFO trimming, transcript, clear |
| `trace.test.ts` | 3 | sequence numbers, label filtering, reset |
| `llm.test.ts` | 14 | perception flags, plan shape, all eight decision rules, honest compose |
| `tools.test.ts` | 17 | registry discipline, four tools, gate enumeration |
| `guardrails.test.ts` | 14 | six injection rules, PII masking, allowlist verdicts, scrubbing |
| `agent.test.ts` | 11 | happy paths, phase ordering, block semantics, reset independence |
| `team.test.ts` | 9 | planning, critique criteria, report integrity |
| `integration.test.ts` | 5 | poisoned-KB attack, both fates, PII leak check |

Around the suite sit two gates: `tsc --noEmit` (a type error can never masquerade as a runtime test failure) and — in the portal repository — the ESLint and audit gates of Chapter 12's CI pipeline. None of this is exotic; all of it is discipline with a map.

{{fig:fig-golden-trace.png|Figure 9: The evaluation flywheel. Record once, replay nightly, diff or pass, fix and re-record. Illustrative practice from the reference knowledge base.}}

## 9.4 Golden traces: from test suite to deployment gate

A **golden run** is a recorded (goal, policy, trace, answer) tuple that you have reviewed and blessed. The discipline:

1. **Record.** Run the scenario, read the trace line by line (the console renders it; Worksheet B in the workbook is the review sheet), and bless it into the golden set.
2. **Replay nightly.** The reference knowledge base describes the practice plainly: *"The evaluation suite replays 120 recorded goal traces every night. A deployment is blocked when any golden trace regresses."*
3. **Diff.** A changed trace is either an improvement you reviewed or a regression you blocked. There is no third category — that sentence from Chapter 5 is where it earns its keep.
4. **Re-record deliberately.** When the change is an improvement, the new trace becomes golden only after the same review. Blessing traces without reading them is how golden sets rot into decoration.

When a real model replaces the deterministic adapter, nightly replay runs against recorded cassettes (Chapter 5's step 4) for *deterministic* regression, plus a sampled live-run suite for *behavioral* regression — the two-layer evaluation the roadmap of Chapter 12 budgets for.

> **Key Concept — The golden set is a product asset:** it encodes what "correct" means for your agent, in executable form. Budget its upkeep like code review, because that is what it is.

## Chapter checklist

You should be able to: name the five test patterns and the failure each catches; write a phase-ordering assertion; explain why security tests run both fates; state the four-step golden-run discipline; and explain what changes (and what does not) when the brain becomes a real model. Workbook Labs 9.1–9.4 walk the whole flywheel on your own scenario.

## 9.5 The self-check question bank

Assessment belongs in the book, not only in the workbook; here are the twenty questions the portal's quiz bank draws from, grouped by chapter family, each answerable from the text alone. The workbook's answer key gives the reasoning; the portal grades and explains.

**Contracts and organs (Chapters 2–4).** 1. Why is `ToolResult.output` a string when `data` exists? 2. State the ReAct invariant and name who enforces it. 3. What are the five memory roles, and what enters the window only after the scrubber? 4. Why does the registry throw on duplicate registration? 5. Recite three exact `ERROR:` strings from the validation gate. 6. What does the knowledge tool return when nothing matches, and what does the adapter owe that message?

**The brain and the loop (Chapters 5–6).** 7. List the eight decision rules in priority order. 8. Why does rule 2 forbid retries, and what canonical prefix does it key on? 9. Why does the adapter see all tools even when policy denies most? 10. Compute the worst-case cost of a run with `maxSteps=8` given per-cycle costs. 11. State the success predicate in full. 12. Why does the blocked branch increment `steps`?

**Guardrails and teams (Chapters 7–8).** 13. Name both gates and the scrub order. 14. Why does a hit replace the whole observation? 15. Justify the NRIC mask design in one sentence. 16. Name the four critic criteria. 17. What does the zero-acceptance branch do, and what does its test forbid?

**Evaluation and shipping (Chapters 9–10).** 18. Name the five test patterns and one failure each catches. 19. What are the three build guarantees? 20. What does the embed's Reset control demonstrate about run isolation?

Twenty questions is a small bank; the workbook's labs multiply it, the trainer guide maps items to workshop checkpoints, and the portal's quiz engine serves them with scoring and explanations. What none of them do is ask for opinions: every item has a checkable answer, because that is the standard the whole book sets for itself.
