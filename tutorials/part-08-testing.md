# Part 8 — Testing Strategy: 79 Tests, Zero Flakes

> **Status:** Completed: Parts 0–7 | **Active:** Part 8 — Testing the Agent | **Next:** Part 9 — Capstone: Build, Embed, Deploy
>
> **Prerequisites badge:** Parts 1–7 on disk · non-blocking

**The Target:** the complete test suite — 79 tests across 8 files in `app/tests/` — passing in about 1.5 seconds, fully offline, with deterministic teardown and a named pattern for every layer of the system.

## The Concept

**What.** The suite is layered to match the architecture: unit tests per organ (memory, trace, adapter rules, tools, guardrails), loop tests for the agent, orchestration tests for the team, and one integration file that stages a full attack. Every test is *pure*: fresh objects constructed per test, no shared state, no network, no clock dependencies beyond trace timestamps that no assertion reads.

**Why.** Agents scare conventional QA because output is generative. Our answer is structural: make every layer *observable* (the trace, typed results) and *injectable* (constructor options), and assertions become exact, not fuzzy. `expect(r.answer).toContain("2142")` is a meaningful test only because the brain is deterministic — which is the payoff of Part 4's design decision. The same suite, pointed at a real LLM adapter, would swap exact-answer assertions for recorded-cassette replay; the layering survives, the risk profile changes, and the book's Chapter 10 shows that migration in full.

**When.** Every part, all along — but the *strategy* is worth stating once, and this is it.

**How.** Five patterns to steal:

1. **Fresh-instance teardown.** No `beforeEach` mutations of shared state; every test builds its own registry/agent via `makeAgent()` helpers. Teardown is garbage collection — nothing can leak between tests by construction.
2. **Assert on the trace, not just the answer.** `agent.trace.byLabel("guardrail:blocked")` proves *how* the answer was produced, which is the property audits care about.
3. **Both-sides tests for security.** The poisoned-KB integration file proves the attack *fails* with guardrails on *and succeeds* (reaches memory) with guardrails off. A test that only checks the happy path cannot tell you whether your defense or your test is broken.
4. **Validation-gate enumeration.** Each tool's failure modes (missing param, wrong type, non-finite number, unknown column) gets its own test with the exact `ERROR:` string asserted — error messages are API.
5. **Forbidden-substring assertions.** `expect(r.report).not.toContain("11")` — assert not only what the agent said, but what it must *never* say. Hallucination regressions show up as forbidden substrings before they show up in reviews.

## The Implementation

The suite inventory (all files in `app/tests/`):

| File | Tests | Covers |
| --- | --- | --- |
| `memory.test.ts` | 4 | append order, FIFO trimming, transcript, clear |
| `trace.test.ts` | 3 | sequence numbers, label filtering, reset |
| `llm.test.ts` | 14 | perceive flags, plan shape, all 8 decision rules, honest compose |
| `tools.test.ts` | 17 | registry discipline, 4 tools, validation gate |
| `guardrails.test.ts` | 14 | 6 injection rules, PII masking, allowlist verdicts, scrubbing |
| `agent.test.ts` | 11 | happy paths, phase ordering, block semantics, reset |
| `team.test.ts` | 9 | planning, critique criteria, report integrity |
| `integration.test.ts` | 5 | poisoned-KB attack, on/off contrast, PII leak check |

Plus the CI discipline: `npm run typecheck` (`tsc --noEmit`, zero errors) gates the tests, so a type error can never masquerade as a test failure at runtime.

## The Verification

```bash
cd app && npm test
```

Expected:

```text
Test Files  8 passed (8)
     Tests  79 passed (79)
Duration  ~1.5s
```

**Pitfall trap (workbook Lab 8.2):** make one test reuse a module-level agent and run the suite with `--sequence.sequential` off; watch a pass become an order-dependent flake. Shared state is the only source of flakes in an otherwise deterministic system.

Concepts you now own: **layered test strategy**, **trace assertions**, **both-sides security tests**, **forbidden-substring testing**. Final part: building the bundle, embedding it in the React portal, and shipping to GitHub Pages.
