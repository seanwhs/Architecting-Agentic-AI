# Part A — Labs for Chapters 1–5 (Foundations)

## L1.1 Concept check: the loop, the seam, the framework

**Objective:** prove the Chapter 1 checklist without code. **Prerequisites:** Chapter 1 read; environment green.

**Tasks.** (1) Write the five phases of the loop in order from memory, and one sentence each on what makes the phase exit valid. (2) State the Four-Question Framework's questions in order, and apply all four to the concept *tool allowlist* in under 150 words. (3) Explain in two sentences why the adapter is swappable and what property of the loop makes the swap safe. (4) Compute the worst-case cost of a run with `maxSteps = 6`, decision cost 2 units, tool cost 1 unit — and state the formula you used.

**Self-check.** Your phase list matches: perceive → plan → decide/guard → act/observe → reflect. Your framework answers name the failure the allowlist prevents (unauthorized tool execution) and the boundary condition (deny-by-default; the runtime, not visibility, enforces). Your swap answer names the interface (`decide`/`compose`) as the seam. Your cost formula is `maxSteps × (decision + tool)` = 6 × 3 = 18 units.

## L1.2 The contract-violation experiment

**Objective:** feel why the ReAct invariant is enforced outside the brain. **Prerequisites:** L1.1 passed.

**Tasks.** (1) Write a `BrokenAdapter` implementing `LLMAdapter` that returns *both* `action` and `finalAnswer` for compute goals. (2) Run it in a scratch test file with the invoice goal; record what your (unchanged) loop does over eight steps. (3) Write the one-line invariant the runtime should assert and where it belongs.

**Self-check.** You observed the run burn its budget or stall — because a violation is undefined behavior until the runtime defines it. The assertion belongs at the loop's decision-consumption point, and the honest handling is a trace event plus defensive compose. Solution B shows the exact assertion used in production code.

## L1.3 The five-row funding document

**Objective:** draft the business case of Chapter 1.7 for *your* domain. **Prerequisites:** a domain you know well.

**Tasks.** Write five rows: goal classes (with volumes and per-run cost ceilings); control surface (map to the Chapter 11 register); evaluation plan (scenario counts and cadence); human-in-the-loop map (which moments need a named human and what they see); kill criteria (three, concrete, measurable). Time-box to 45 minutes.

**Self-check.** Every number is either from your real context or explicitly marked as an assumption. Row 2 cites specific register rows (R1–R8). Row 5's criteria are measurable — "two consecutive regressions with the same root cause", not "quality drops". Compare against the worked example in Solution B.

## L2.1 Extend the contract: the `warnings` field

**Objective:** feel how contracts ripple. **Tasks.** (1) Add `warnings?: string[]` to `ToolResult` in `src/core/types.ts`. (2) Run `npm run typecheck` and `npm test`; list every error and warning the change surfaces. (3) Decide the smallest change set that makes the suite green, and write down which call sites *ignored* the field.

**Self-check.** TypeScript surfaces the consumers that pattern-match on `ToolResult`; the gate and the loop need no change (optional field), but any test asserting exact result shapes does. Your notes should name at least `tools/builtin.ts` call sites and the adapter's observation path as *ignoring* the field — which is the point: optionality is a decision, not an absence.

## L3.1 Rebuild the organs from memory

**Objective:** own trace and memory. **Tasks.** Without opening the source: (1) re-implement `InMemoryTrace` with monotonic sequence numbers and prefix filtering; (2) re-implement `WorkingMemory` with FIFO trimming at a configurable cap; (3) write the four memory tests and three trace tests from the book's tables; (4) diff against `src/core/events.ts` and `src/core/memory.ts`.

**Self-check.** Your versions pass the shipped tests unchanged (`npx vitest run tests/memory.test.ts tests/trace.test.ts`). Differences from the source should be cosmetic; if yours diverges semantically (e.g., sequence numbers passed by callers), record why and fix toward the source's contract.

## L3.2* The eviction hunt

**Objective:** watch FIFO evict load-bearing evidence. **Pitfall trap.**

**Tasks.** (1) Set `new WorkingMemory(4)` inside the agent (scratch copy). (2) Run a compound goal: "Find the approval policy and compute the total of 10, 20, 30, 40, 50, 60, 70 and 80" with policy `["calculator","knowledgeSearch"]`. (3) Read the trace: find the turn where the calculator's observation fell out of the window. (4) Answer: does the final answer still cite the calculator result? Why not?

**Self-check.** With the window at 4, by the time the search and compose turns run, the early observation has been evicted; the compose either loses the number or the answer reflects only surviving evidence — and `success` may be `false` because no *clean* observation survived. The fix is not a bigger window by reflex: measure utilization (Chapter 13.5) first. Solution B walks the exact trace.

## L4.1 Build the `dateMath` tool

**Objective:** build a tool end to end (Chapter 4.5 is the walkthrough). **Tasks.** (1) Write the schema (`date: string`, `days: number`, both required). (2) Implement `run` with the four validation branches: format, finite-integer offset, valid calendar date, and the success path emitting `DATE RESULT:` plus `data`. (3) Register it in `registerBuiltinTools`. (4) Write the validation-gate tests with exact error strings. (5) Only after green: add `dateMath` to `DEFAULT_POLICY.allowedTools` and note the diff shape a reviewer sees.

**Self-check.** `npx vitest run tests/tools.test.ts` passes with your new block; `npm test` passes 79 + your tests. Your error strings start with `ERROR:` and name the offending parameter. The allowlist diff is one reviewed line.

## L4.2* Break the gate

**Objective:** feel what dies without validation. **Pitfall trap.**

**Tasks.** (1) In a scratch copy, delete the `validate` call from `executeTool`. (2) Run the suite; record every failure. (3) Re-add validation but weaken it — required check only, no type check. (4) Craft the input that now poisons the calculator (`values: "abc"` as a string) and predict the observation before running.

**Self-check.** Without validation, type tests fail with exceptions or wrong outputs — the suite's exact-string tests are the tripwire. Weakened validation lets non-finite/`NaN` paths return confident nonsense (`CALCULATOR RESULT: NaN`), which is the corruption case Chapter 4 opened with. Your prediction matched the run; if not, re-read Section 4.4.

## L5.1 The adapter from rules

**Objective:** implement `DeterministicAdapter.decide` from the eight-rule table alone. **Tasks.** (1) Stub a new adapter class; implement rules 1–8 in priority order, memory-state guards included. (2) Point a scratch agent at it; run all four scenarios from the book (invoice, lookup, average, no-numbers). (3) Diff your decisions against the shipped adapter for the same requests.

**Self-check.** Same goal → same decision sequence for all four scenarios. The two most commonly missed guards are rule 4's "calculator has not answered yet" and rule 2's clean-observation filter; if your version retried the calculator, that is the missing guard.

## L5.2* The retry experiment

**Objective:** watch a block retry become a double exposure. **Pitfall trap.**

**Tasks.** (1) Modify rule 2 to *retry once* on a guardrail block (scratch copy only). (2) Run the poisoned-KB integration test. (3) Record `blockedCount` and what memory holds after the run. (4) Restore the shipped rule and re-run.

**Self-check.** With retry-once, the poisoned observation gets two passes at the gate and `blockedCount` rises; with the shipped rule, one block, terminal, honest compose. The exercise exists to make "never retry" a memory, not a rule number.

## L5.3 The swap rehearsal

**Objective:** rehearse the production swap on paper. **Tasks.** (1) Write the four-step swap procedure (serialize, call, coerce, cache) as you would present it in a design review. (2) For each step, name the test class from Chapter 9 that guards it. (3) Name the one downstream artifact that must *not* change.

**Self-check.** Coercion's guard is the both/neither test; caching's is cassette replay; serialize's is the prompt-shape diff; the artifact that must not change is everything downstream — loop, gates, trace, tests.
