# Chapter 11 Production Hardening and the Road Ahead

**In this chapter:** the risk register an agent program owes its stakeholders; the hardening checklist that turns this book's runtime into a production system; the open risks we have not solved; and a twelve-month adoption roadmap for a team like Merlion Bank's.

> **Key Concept — The register:** an agent program that cannot name its top risks, their owners, and their mitigations is a demo wearing a production lanyard. The register below is the minimum viable version; grow it, never shrink it.

## 11.1 The risk register

| # | Risk | Likelihood | Impact | Primary mitigation (chapter) | Residual action |
| --- | --- | --- | --- | --- | --- |
| R1 | Indirect prompt injection via loaded documents | High | High | Two-gate containment (7) | Behavioral evals; human review for high-stakes actions |
| R2 | Fabricated figures entering reports | Medium | High | Evidence-grounded composing; success predicate (5–6) | Forbidden-substring tests; spot audits |
| R3 | Context overflow on long tasks | Medium | Medium | FIFO window + budget from the cost curve (3, 6) | Summarizing memory implementation when scenarios grow |
| R4 | PII leakage through observations | Medium | High | Redaction before memory entry (7) | Jurisdiction-specific patterns; log review |
| R5 | Retry loops hammering blocked actions | Low | High | Canonical block signal + no-retry rule (5–6) | Watch `blockedCount` dashboards |
| R6 | Policy drift (allowlist grows silently) | Medium | Medium | Declarative policy diffs (2) | Policy change review board |
| R7 | Evaluation rot (golden set unreviewed) | Medium | High | Nightly replay + deployment block (9–10) | Quarterly golden-set audit |
| R8 | Team reports papering over failures | Low | Medium | Zero-acceptance escalation branch (8) | Page on escalation, not on report count |

Two register disciplines. First, **every mitigation cites a chapter** — if the mitigation has no artifact behind it (a test, a gate, a control), it is a wish, not a mitigation. Second, the register is *reviewed with the policy*: Chapter 2 made policy declarative precisely so that register and policy can be diffed and approved in the same meeting.

## 11.2 The hardening checklist

Swapping the deterministic adapter for a real model is step one of *many*. The checklist, in dependency order:

**Contracts and validation.** Structured-output enforcement on every model call; the one-of decision contract coerced with a corrective re-ask, then a loud failure (Chapter 5's procedure, verbatim).

**Budgets and cost.** The cost curve re-measured with real model pricing; per-run and per-day ceilings enforced in the harness; cache-friendly prompt serialization (the sorted `availableTools` of Chapter 4 was the cheap start).

**Containment.** Chapter 7's gates stay; add URL-fetch allowlists, egress restrictions on tools that touch the network, and per-tool rate limits. The principle is unchanged: the model proposes; the runtime disposes.

**Identity and authority.** Tools stop acting as a shared service account. Each agent gets a least-privilege identity; payment-class actions require a named human approver (Merlion Bank's SGD 500 rule, generalized); approvals are recorded against the trace ID.

**Evaluation.** Cassettes for determinism; a live behavioral suite for reality; the golden set reviewed quarterly; forbidden substrings extended with domain-specific leak patterns.

**Operations.** Trace storage with retention policy; dashboards on stop reasons and `blockedCount` (Chapter 6's three stop reasons finally earn their keep as alert dimensions); an incident runbook that begins "pull the trace" — because the trace was designed in Chapter 3 to answer exactly that moment.

## 11.3 What we have not solved

Honesty extends to the roadmap. Four open problems this book's runtime does *not* claim to solve: **paraphrased injection** beyond the six pattern families (behavioral evals reduce, not eliminate); **long-horizon memory** (the summarizing-memory implementation is designed-for but not built); **multi-team authorization** (worker isolation covers contamination, not privilege boundaries between teams); and **cost-quality trade-offs under model churn** (the flywheel detects regressions when the provider silently updates a model, but the re-tuning is manual). Each is named in the register with its owner and review date; naming unsolved problems is a feature of an engineering culture, not a confession.

## 11.4 A twelve-month roadmap for Merlion Bank

**Quarters 1–2 — Contained pilots.** Ship the runtime as built: deterministic adapter where determinism is a feature (reconciliation checks, policy Q&A over the runbook corpus), the four tools, the two gates, the nightly golden set at 20 scenarios. Success measure: zero PII leaks, zero fabricated figures on the golden set, every run traceable end-to-end.

**Quarters 3–4 — The real brain, the same body.** Swap in a hosted model behind the adapter seam; cassettes plus a sampled live suite; budget from the re-measured cost curve; add a drafting tool and a read-only ticketing tool. Success measure: golden traces survive the swap with reviewed diffs only; cost per run within the modeled ceiling.

**Quarters 5–6 — Hardened operations.** Least-privilege identities; human-approval gates wired to the trace ID; the full hardening checklist of 11.2 audited by the security team; the risk register grown to include the open problems of 11.3 with owners. Success measure: first real production incident resolved using the trace alone, inside the runbook's time budget.

The roadmap's rhythm is the book's thesis in motion: **contract, contain, evaluate, harden** — in that order, with evidence at every step.

{{fig:cartoon-guardrail-bouncer.png|Cartoon B: Tool output is data, not instructions — check it at the door. The bouncer scales to production; the checklist above is his staff handbook.}}

## 11.5 Closing: the discipline that transfers

Eleven chapters built one small system with one large property: every claim it makes is checkable — types check the contracts, tests check the behavior, traces check the history, and the pipeline checks everything, every push, before anyone sees it. Swap the brain, scale the tools, replace the knowledge base with your domain: the property transfers, because it was never in the model. It was in the loop, the gates, and the discipline. That is the whole book. The workbook will now make your hands prove it.

## Chapter checklist

You should be able to: reproduce the eight-row risk register with owners; execute the hardening checklist in order and say why the order matters; name the four open problems and why they are named; and map the three roadmap phases to the chapters that underwrite them. Workbook Lab 11.1 is the capstone: your domain, your register, your first golden run.

## 11.6 The runtime glossary

Twenty terms, defined as this book uses them — the shared vocabulary the trainer guide and student guide also assume.

**Adapter.** The swappable brain implementing `decide` and `compose`. **Allowlist.** The policy list of callable tools; enforced at Gate 1. **Block (canonical).** The `[BLOCKED BY GUARDRAIL <rule>]` observation prefix both gates emit; terminal for the blocked action. **Cassette.** A recorded (request, response) pair from a real-model run, replayed for deterministic evaluation. **Choke point.** The loop: the only path from decision to action. **Critic criteria.** The four checkable acceptance tests of Chapter 8. **Decision request.** The state bundle (goal, plan, memory, tools, budget) the adapter decides on. **Drill.** The five-step domain derivation: goal classes, allowlist, policy, golden scenarios, escalation. **Escalation branch.** The zero-acceptance path that pages a human instead of fabricating. **Gate 1 / Gate 2.** `checkToolCall` (before actions) and `processObservation` (after tool results). **Golden run.** A reviewed, blessed (goal, policy, trace, answer) tuple used as a regression baseline. **Injection (indirect).** Hostile instructions arriving through tool output or loaded documents. **Loop invariants.** The five properties of Chapter 6.3. **Policy.** The declarative `GuardrailPolicy`; reviewers approve it, engines enforce it. **Scrubber.** Gate 2's truncate-redact-scan pipeline. **Seam.** The adapter interface that separates brain from body. **Stop reasons.** `final-answer`, `max-steps`, `policy-exhausted`. **Success predicate.** Final answer + zero blocks + at least one clean observation. **Trace.** The append-only audit log with namespaced labels. **Window.** The bounded context the adapter sees each turn.

If a review meeting uses these twenty words, this book has done its vocabulary work; the trainer guide's glossary module drills them with the quiz bank, and the student guide's action plan asks each learner to define ten of them from memory before the capstone.
