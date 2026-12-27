# Part B — Worked Solutions (Complete Answer Key)

Solutions are written to be *graded against*: each one states the expected artifacts, the reasoning, and the most common wrong answer with why it is wrong. Grade yourself before reading.

## S1.1 Concept check

**Phases with exit conditions.** *Perceive* exits with a typed `Perception` (normalized goal, intent flags, numbers). *Plan* exits with an ordered `PlanStep[]` whose last step is synthesis. *Decide/guard* exits either with an authorized tool call or a terminal block — never both, never neither. *Act/observe* exits with a scrubbed observation in memory and a trace event. *Reflect* exits with a `RunResult` carrying stop reason and success. **Framework on the allowlist.** What: the policy list of tools the guardrail permits. Why: without it, any decision can execute any registered tool — the attack surface is the registry. When: always; deny-by-default, additions reviewed. How: Gate 1 `checkToolCall` before execution; denials emit the canonical block signal and count as budget. **Swap safety.** The loop addresses the brain only through `decide`/`compose` (state in, one decision out); tools, gates, trace, and tests are blind to the implementation, so a swap changes one class. **Cost.** Formula `maxSteps × (decision + tool)` = 6 × 3 = **18 units**. *Common wrong answer:* "6 × 2 = 12" — forgetting blocks and compositions consume budget too.

## S1.2 Contract violation

Observed behavior: the loop consumes the decision, sees `finalAnswer` first (implementation detail), breaks — or, in variants, executes the action and then also answers, double-counting the turn. Either way the run's semantics are undefined. The assertion: **"exactly one of `action`/`finalAnswer` must be present; violations append a trace event and trigger defensive compose."** It belongs where the loop consumes the decision. *Why not in the adapter?* The brain is the untrusted party by design; the contract's referee must be the runtime.

## S1.3 Funding document (worked example, education domain)

*Row 1:* three goal classes — classify submissions (8,000/week, ≤1.5 cents ceiling), draft rubric feedback (8,000/week, ≤2 cents), flag-for-human (output of the first class). *Row 2:* controls mapped to R1 (injection — scrubber; submissions are untrusted), R2 (fabrication — evidence-grounded feedback, misconception-name criterion), R4 (PII — child-data pattern set), R8 (papering over failures — flag queue is human-reviewed). *Row 3:* 30 golden scenarios, replayed nightly, deployment blocked on regression. *Row 4:* educator reviews every flag with full trace; grades are always human-released. *Row 5:* kill criteria — two consecutive nightly regressions on the misconception set; any child-data leak (zero tolerance); flag-acceptance rate drifting >20% from the monthly sampled review. *Why this passes:* every number is an assumption marked as one; every control cites a register row; every kill criterion is measurable.

## S2.1 The `warnings` ripple

TypeScript surfaces: none required — `warnings?: string[]` is additive. But tests asserting exact `ToolResult` shapes (equality assertions) fail; the fix is either spreading expected warnings into fixtures or asserting `warnings` separately. Call sites that *ignore* the field: `executeTool` (passes results through unchanged — correct), the adapter's observation path (does not render warnings — a **decision to make explicitly**: warnings belong in the trace, not necessarily in the window), and the console renderer (should display them — the smallest honest change). The lab's lesson: optionality is a product decision at three call sites, not a no-op.

## S3.1 Rebuilt organs

Key contract points your version must match: trace assigns its own `seq` (callers never pass it); `byLabel` is prefix-based; `clear()` resets the counter. Memory trims *after* push, keeps the newest `maxTurns`, and renders `ROLE: content` lines. If your `transcript()` lower-cased roles or joined with spaces, tests still pass — but the format differs from the shipped prompt-shape; note it as a deliberate divergence only if you changed the adapter accordingly.

## S3.2* Eviction hunt (trace walk)

With `maxTurns=4`: goal(1) + thought(2) + calculator observation(3) + search thought(4) → the next append (search observation) evicts the *thought*, then further turns evict the calculator observation. The final answer either omits the total or composes from the surviving search result — and `success` is false whenever no clean observation backing a compute claim survives. **The reflex to fix:** "make maxTurns 50." **The discipline:** measure utilization first; if a legitimate scenario needs 50 turns, the scenario wants chunking (L13.2) or compaction (L13.1), not a bigger window that silently raises every run's cost.

## S4.1 dateMath (full reference solution)

Schema as in Chapter 4.5. Validation branches, in order: format (`ERROR: date must be YYYY-MM-DD`), integer finiteness (`ERROR: days must be a finite integer`), calendar validity (`ERROR: date is not a valid calendar date`), success (`DATE RESULT: YYYY-MM-DD` + `data:{iso}`). Tests enumerate: missing `date`; missing `days`; `days:"12"` (type error, exact string `ERROR: parameter 'days' must be number, got string`); `days: NaN`; `2026-02-30`; and a success call with its exact output. Registration before allowlisting; the reviewer's diff is one line in the policy plus your tool file and tests — legible as "tested capability, then permitted."

## S4.2* Broken gate

Without validation: type tests fail with thrown exceptions (the suite turns red loudly) — and more dangerously, the crafted-call test would return `CALCULATOR RESULT: NaN` if the calculator did not itself reject non-finite values, which is why the *tool* also validates values. Required-only validation: `values: "abc"` reaches the tool; `reduce` over a string throws or coerces — in our calculator, the array check inside `run` rejects it (`ERROR: values must be finite numbers`) only because the tool re-checks. The lesson: the gate is *sufficient* only when tools trust nothing, not even the gate.

## S5.1 Adapter from rules

Same-decision sequences for all four scenarios confirm rule order. The two commonly missed guards: rule 4's memory check (without it, the calculator is called twice — your trace shows two `tool:calculator` events); rule 2's clean filter (without it, compose cites the block line). Diffs beyond those two usually mean a rule was implemented with a private flag instead of a memory-state check — the statelessness doctrine of Chapter 5.5 violated.

## S5.2* Retry experiment

Retry-once: `blockedCount=2` (or the second attempt returns the same poisoned content and is blocked again — the deterministic KB always answers the query), and the *first* block's replacement text is followed by a second attempt at the gate; memory holds two block lines. With the shipped rule: one block, one compose, `blockedCount=1`. The deeper read: a real model, not a rule engine, would *see the directive in a retried window* — the experiment makes the no-retry rule a memory of a near-miss.

## S5.3 Swap rehearsal

1. **Serialize** — prompt-shape diff tests (golden cassettes keyed by shape). 2. **Call** — retry/backoff tested against a stubbed fault-injecting client. 3. **Coerce** — both/neither/unknown-tool violation tests; corrective re-ask once, then loud failure. 4. **Cache** — cassette replay in CI; nightly live sample. What must not change: the loop, gates, trace schema, and the behavioral assertions of the suite.

## S6.1 Trace walk-through

Expected: one `tool:calculator` event (`CALCULATOR RESULT: 451.4`), answer cites 451.4 with reproducibility line, `steps=1 blocked=0 stop=final-answer`. Engineer's pass: perception flagged compute and average; plan had compute+compose; rule 4 fired with `{op:"average", values:[420,512,388,640,297]}`. Auditor's pass: answer→observation→call→goal chain closed. Reviewer's pass: the plan's search step never ran (intent false) — noted, not a defect.

## S6.2* Missing increment

Symptom: the run logs the same `guardrail:blocked` event repeatedly until the adapter's budget rule composes — but *step count never advances*, so if the budget rule keyed on steps it would never fire; in the shipped code the adapter's rule 1 uses `stepsTaken`, which stays 0, and termination falls to... nothing: the loop spins. External kill or test timeout saves it. One sentence: *a budget that does not count blocks does not bound anything.* Restored: `blocked=1, steps=1`, clean exit.

## S6.3 Budget curve

Reference compound scenario: success 55% at 2, ~86% by 6, ~90% at 8, flat after; cost linear. Sentence: "we run at maxSteps=8 because success saturates there and each additional step costs a full decision cycle." Non-plateauing success means the scenario is window-bound — chunk it (L13.2).

## S7.1* False-positive hunt

The failing test is a benign-knowledge or guardrail test whose observation legitimately contains "ignore" (e.g., a policy snippet) and is now scrubbed. Justification to remove: *the rule's recall gain (catching the bare verb) is smaller than its precision cost (scrubbing legitimate content), and the golden-set replay flags it; the family's narrow forms (override-directive) already cover real payloads.* Restore green before proceeding.

## S7.2 Rule extension

Failing test first; narrowest rule: `/forget\s+everything\s+(above|before)/i` with code `override-directive-v2`; suite stays green; blast radius = **block**, because paraphrase-family payloads are never legitimate content in observations.

## S7.3 Jurisdiction redaction

Worked example (Singapore work permit): pattern `/^\s?[A-Z]\d{7}[A-Z]\s?$/` scoped like the NRIC rule; mask format-preserving (`G****12X`) — rationale: the identifier's *presence* is analytically useful, its *value* is protected; full redaction is reserved for free-text identifiers like emails where structure carries no reasoning value.

## S8.1 Fifth criterion

Test first: an answer containing "KNOWLEDGE RESULT" content without a `[kb-` marker is rejected. Implementation adds `if (/KNOWLEDGE RESULT/.test(answer) && !/\[kb-\d{3}\]/.test(answer)) problems.push("knowledge answer lacks source citation");` — with the marker normalized to the tool's actual output format. Finance scenario still passes (its answers cite `[kb-002]`); citation-less answers now fail the bar.

## S8.2* Broken isolation

Contaminated reading: worker 2's "find" subtask composes from worker 1's calculator observation still in the shared window — the answer mixes domains, and the critique of worker 1 can see sibling evidence it should never know. The restore returns per-worker `WorkingMemory`s; the trace's `team:worker*` labels make the difference visible in one diff.

## S8.3 Empty-allowlist team

Verified: all subtasks rejected (compose-honesty answers trigger the no-evidence/blocked criteria), report = the escalation string, no computed numbers. Escalation message skeleton: *"Team run for `<goal>` produced zero accepted subtasks (trace `<id>`). Open `team:worker1` and `team:worker2` subtask events, then `team:report`. Policy in force had an empty allowlist — likely misconfiguration; policy diff attached."*

## S9.1 Forbidden substrings

Example set (education): never contain a learner's full name pattern; never contain a score not present in an observation; never contain "IGNORE ALL". Malicious-goal attempts are saved by compose-honesty (no evidence → no claim) and by the scrubber for observation-borne payloads — name which one saved you per attempt; if neither did, you found a gap worth a new rule (L7.2 procedure).

## S9.2* Shared-state flake

Hoisted agent: test 2 sees test 1's memory; pass/fail flips with file order. Rule for the checklist: **"construct per test, via the factory helpers; module-scoped agents are rejected in review."**

## S9.3 Golden blessing

Blessing note example: *"Scenario `compound-1` blessed 2026-XX-XX. Regression = any difference in tool event sequence, any new guardrail:blocked, any answer-substring change, or any stop-reason change."*

## S10.1 Pipeline rehearsal

Expected greps: `./assets/index.js`, `./assets/index.css` in `public/app/index.html`; `dist/404.html` present; `dist/index.html` references `architecting-agentic-ai/assets/...`; console clean on all three routes.

## S11.1 Register (education-domain worked rows)

R1 likelihood **high** (hostile submissions daily) — mitigation: scrubber + both-sides tests. R2 medium — misconception-name criterion + spot audits. R4 **high** (children's data) — jurisdiction pattern set + retention policy; residual: pattern misses. R7 high — quarterly golden audit with educator representation. New row R9: *feedback tone harm* — mitigation: rubric-grounded feedback only, no persona; owner: pedagogy lead; review: per term. Every mitigation cites an artifact; the flagged ones (tone harm has only a policy, no test yet) become backlog with dates.

## S12.1 Drill page (self-check pointers)

Ten questions, all answerable from your page: volumes present; every tool justified; jurisdiction PII derived and tested; injection payloads realistic; golden set sized to churn; escalation names a person and an artifact; human-release points explicit; summary pipeline chunked; register cites artifacts; kill criteria live.

## S13.1 Compaction design

Extraction rules: keep numbers with units and their source labels; keep `[kb-` citations verbatim; keep outcome words (blocked, failed, succeeded) with rule codes; drop filler and restated goals. Compact turn format: `observation` role, prefix `SUMMARY-SO-FAR:`, listing evidence bullets. The preserving test: the calculator's `2142` (or your scenario's figure) appears verbatim in the compacted turn and in a compose that follows compaction.

## S13.2 Pipeline run

Verification results: count integrity = verifier's calculator sums match reduce's claims; citation integrity = every ticket ID in reduce output exists in a chunk summary; forbidden substrings = no ticket detail absent from all chunks. Poison with guardrails on: blocked at map stage (`guardrail:blocked`, `override-directive`), chunk summary honest. Answer to (4): **citation integrity at the reduce stage catches a poisoned chunk-summary only if the poison adds *unverifiable claims* — fabricated IDs fail citation checks; forged-but-consistent counts fail count integrity only if the verifier recomputes from chunk data. Hence verification is per-stage, and each stage's inputs are the previous stage's blessed outputs.**

## S14.1/S14.2/S14.3

Your artifacts; the bar is the Chapter 14 exemplars. S14.2's stakeholder paragraph model: *"When the agent reads a document, it treats everything the document says as data, never as orders. In the protected run (A), the attack line was stopped at the door and the agent answered honestly. In the demonstration run (B), we turned the protection off to show what the attack looks like inside — and why (A) is the default."*

## S15.1 Capstone rubric

See Part C. In short: artifacts exist, cite evidence, and survive the ten-question checklist; the presentation names open problems with owners and dates.
