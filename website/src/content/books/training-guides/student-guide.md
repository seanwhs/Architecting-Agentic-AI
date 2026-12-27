# Student Guide — Architecting Agentic AI Workshop

**Your two days, in one page of expectations:** you leave with a working, tested, auditable agent runtime on your laptop, a blessed golden run with your name on it, a domain drill page for your own organization, and a signed action plan. **Draft Edition — complete content under review.**

## Before day 1 — prep checklist

- [ ] Laptop with Node 22+ and git; 2 GB free disk; admin rights not required.
- [ ] Clone the repository; run `cd app && npm ci && npm test` — expect **Tests 79 passed (79)**.
- [ ] Run `npm run dev` and open the console; run the invoice scenario once.
- [ ] Open the portal; bookmark the **mastery tracker** (it is your checkpoint log).
- [ ] Skim: main book Chapters 1–2; tutorials Part 0. Bring one question.
- [ ] Think of one task in your work you wish an agent could do — you will drill it on day 2.
- [ ] Airplane mode is fine. Everything here runs offline by design.

## Day 1 in brief — Foundations, Brain, Safety

**Morning (foundations).** The gap between a prompt and a system; the five-phase loop (perceive, plan, decide/guard, act/observe, reflect); the runtime's five organs and the one choke point; the five type families (Hands, Brain, Ledgers, Law, Verdict); trace vs. memory — two ledgers, two audiences; the tool validation gate and the `ERROR:` protocol. **Lab:** build the `dateMath` tool end to end (L4.1), then break the gate and repair it (L4.2*).

**Afternoon (brain, loop, safety).** The adapter seam and its eight ordered rules — rule 2, *never retry a block*, is the one to memorize; the loop's five invariants; budget from the knee of the cost curve; the two guardrail gates and the six injection-pattern families — plus their honest limits; the poisoned-document demo (guardrails on, then off — watch where the directive lives); the planner-worker-critic team and its zero-acceptance escalation branch. **Lab:** the retry experiment (L5.2*).

**Day-1 checkpoints (answer in your tracker):**
- C1 · Name the five type families and state the success predicate in full.
- C2 · List the eight rules in order; explain why rule 2 forbids retries.
- C3 · Name both gates, the scrub order, and the canonical block prefix.

## Day 2 in brief — Proof, Ship, Apply

**Morning (proof).** The five testing patterns behind 79 tests (fresh instances, trace assertions, both-sides security, error enumeration, forbidden substrings); manufacture and kill a flake (L9.2*); bless your first golden run (L9.3) with Worksheet B; the three build guarantees and CI-as-publisher; the portal tour — reader, embedded app, 3D control tower, mastery tracker.

**Afternoon (apply).** The five-step domain drill (goal classes → allowlist → policy → golden scenarios → escalation) on *your* task; the risk register with chapter-cited mitigations; capstone assembly and ten-minute talks; action plan.

**Day-2 checkpoints:**
- C4 · Name the five test patterns and what each catches; explain a both-sides test.
- C5 · Your golden run is blessed: two identical consecutive runs, regression sentence written.
- C6 · Your drill page survives peer review against the ten-question checklist.

## Lab index (workbook references)

| Lab | What you build/break | When |
| --- | --- | --- |
| L4.1 / L4.2* | dateMath tool / broken gate | Day 1 am |
| L5.2* | Retry experiment | Day 1 pm |
| L9.2* / L9.3 | Flake / golden blessing | Day 2 am |
| L12.1 | Domain drill | Day 2 pm |
| L11.1 / L15.1 | Register / capstone | Day 2 pm |

Starred labs are Pitfall Trap Labs — the break is staged, the repair and the lesson are yours.

## Glossary (the twenty terms)

Adapter · Allowlist · Block (canonical) · Cassette · Choke point · Critic criteria · Decision request · Drill · Escalation branch · Gate 1 / Gate 2 · Golden run · Injection (indirect) · Loop invariants · Policy · Scrubber · Seam · Stop reasons · Success predicate · Trace · Window. Full definitions: main book Chapter 11.6. Self-check: define ten from memory before the capstone.

## Action plan (template — fill before you leave)

1. **My domain drill (two weeks):** book a 30-minute slot; agenda = my L12.1 page + L11.1 register; attendees: ____.
2. **My first golden run:** scenario ____; blessed by ____ (date); regression sentence: ____.
3. **My allowlist review:** current tools I would allowlist for my task; what I would *not* allow and why: ____.
4. **My escalation rule:** who is paged, with what artifact: ____.
5. **My open problem (named honestly):** ____; owner: ____; review date: ____.

Bring the action plan to your slot. The drill that survives the ten questions is the pilot that deserves production — and the discipline you practiced for two days is what gets it there.
