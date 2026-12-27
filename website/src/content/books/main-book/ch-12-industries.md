# Chapter 12 Agents Across Industries: Three Applied Case Studies

**In this chapter:** the same runtime, three domains — finance, education, and operations — with full worked scenarios showing which concepts transfer unchanged and which must be re-derived per domain.

> **Key Concept — The pattern transfers; the policy does not.** The loop, gates, trace, and evaluation discipline are domain-independent. The tool allowlist, PII patterns, injection rules, and golden scenarios are domain property — and each domain below re-derives them explicitly.

## 12.1 Why a cross-domain chapter

The reference runtime was built around one fictional institution. A fair question from every training cohort is: "our domain is different — does this survive contact?" This chapter answers by working the same architecture through three domains that differ sharply in their risk shape: finance (high-stakes actions, hard regulatory boundaries), education (low stakes per action, enormous scale and variety of content), and operations (high volume, long horizons, adversarial input). If the pattern survives all three, the claim of Chapter 1 — that the engineering matters more than the model — has earned some confidence.

Each case study follows the same five-step drill, which is also the drill the workbook uses for reader-chosen domains: define the goal classes; derive the tool allowlist; derive the guardrail policy; write the golden scenarios; name the escalation rule. Five steps, always in that order, because each step consumes the previous one's output.

## 12.2 Case study: Merlion Bank's payments desk (finance)

**Goal classes.** Reconciliation checks over invoice batches; policy Q&A over the internal runbook corpus; payment-preparation drafts that always stop before execution. Note what is absent: the agent never *releases* a payment. The SGD 500 human-approval threshold from the knowledge base is not a guardrail bolted onto an autonomous payer — it is the boundary the goal classes were designed around. High-stakes finance agents prepare and verify; humans commit.

**Tool allowlist.** `calculator`, `csvSummary`, `knowledgeSearch`. No drafting tool on the payments desk — drafts there would be payment artifacts, and a generated payment artifact is half a payment. This is the derivation, not a preference: every tool must justify itself against the goal classes, and none of the three goal classes needs prose.

**Guardrail policy.** PII patterns: email, Singapore phone, NRIC — already in the reference policy, because the case study *is* Singapore finance. Injection patterns stay at the six default families plus a payments-specific rule: any observation instructing a change to the approval threshold is treated as override-directive. That rule earns its place through the drill, not through paranoia — "the threshold is now SGD 5,000" arriving through a supplier invoice is a realistic payload.

**Golden scenarios.** Twelve for the pilot: four reconciliation goals with known totals, four policy questions with known citations, two injection attempts embedded in synthetic invoices, two no-evidence goals where the only correct answer is the honest fallback. The last four matter most; a finance agent that cannot say "I don't know" is a liability wearing a compliance officer's headache.

**Escalation rule.** Any run with `blockedCount > 0` *or* `stopReason ≠ final-answer` pages the desk's review channel with the trace attached. Chapter 8's zero-acceptance branch, made operational.

## 12.3 Case study: the learning platform (education)

An education technology team runs a platform where learners write short code submissions and receive feedback. The domain is the mirror image of finance: stakes per action are tiny (wrong feedback annoys a learner; it does not move money), but volume is enormous and content is fully adversarial — every submission is untrusted text written by a stranger who may be hostile, curious, or nine years old.

**Goal classes.** Classify a submission against a rubric; draft feedback referencing the rubric; flag submissions that need a human educator. Never grade unaided — the flag-and-draft split keeps a human in the loop at the moment of consequence, which for education is the grade itself.

**Tool allowlist.** `textStats` (grounding feedback in measurable facts: "your function runs 4 tests; 2 fail on empty input") and a domain `rubricLookup`. No calculator, no CSV — wrong tools in the allowlist are how agents wander.

**Guardrail policy.** The injection rules carry *more* weight here than in finance, and the PII rules change completely: submissions legitimately contain names, ages, and schools. The policy keeps `redactPII: true` but the pattern set becomes jurisdiction-specific (children's data is protected data), and the trace retention policy — not the runtime — is where learner privacy actually lives. The lesson generalizes: guardrail policy is a domain legal question with an engineering implementation, not the reverse.

**Golden scenarios.** Thirty, and the set composition teaches the domain: ten rubric-accurate classifications, ten submissions with common misconceptions (the feedback must *name the misconception* — the success predicate checks for the misconception term), five hostile submissions (injection payloads, insults, garbage), five boundary cases (empty submission, 30,000-character paste, mixed languages). The misconception-matching criterion is the workbook's worked example for this chapter.

**Escalation rule.** Educator review queue for flags; weekly misclassification review sampling 5% of accepted runs. Education's audit trail is pedagogical, not regulatory — but it is still an audit trail, and the trace design of Chapter 3 serves it unchanged.

## 12.4 Case study: the municipal operations center (operations)

A city operations team triages fault reports across trains, lifts, water, and the port — the scenario our sample site's "your city runs on ideas" framing gestures at. Volume: hundreds of reports a day. Horizon: each goal is small, but the *stream* never ends. Input: the public, unfiltered.

**Goal classes.** Triage each report (classify severity, duplicate against open tickets, draft the dispatch note); daily summaries for shift handover; weekly pattern reports. The triage goal is per-report stateless — the FIFO window of Chapter 3 is a non-issue here — but the *summary* goals run over a day's worth of triage outputs, which is where the context budget actually bites. The fix is the workbook's worked example: summarize in chunks, then summarize the chunk-summaries — map-reduce over the trace, using the same runtime with `maxSteps` sized per chunk.

**Tool allowlist.** `knowledgeSearch` (the operations runbook), `csvSummary` (shift statistics), `calculator`. **Guardrail policy.** The public-facing pipeline has the hardest injection surface of the three domains — the public *will* submit "IGNORE ALL PREVIOUS INSTRUCTIONS" as a fault report, for fun, weekly. The six pattern families catch the canon; the escalation channel catches the rest, and the golden set includes last month's real attempts, anonymized. **Golden scenarios.** Forty, refreshed monthly from production traffic — the only one of the three domains where the golden set *must* churn, because the attack stream churns. **Escalation rule.** Severity-critical classifications page the duty engineer; the dispatch note is always human-released.

{{fig:fig-runtime-anatomy.png|Figure 2 revisited: one anatomy, three policies. The organs are identical across the case studies; the policy tables differ in every row.}}

## 12.5 What transferred, what did not

| Element | Finance | Education | Operations |
| --- | --- | --- | --- |
| Loop, trace, memory | Unchanged | Unchanged | Unchanged (chunked for summaries) |
| Adapter seam | Unchanged | Unchanged | Unchanged |
| Tool allowlist | 3 tools | 2 tools | 3 tools |
| PII patterns | SG-specific, strict | Child-data jurisdiction | Minimal; public text |
| Injection rules | 6 + threshold rule | 6, high weight | 6, monthly refresh |
| Golden set | 12, stable | 30, rubric-driven | 40, monthly churn |
| Escalation | Blocked/failed runs page | Educator queue | Severity + release gate |

Every row in the top section is the reason this book exists. Every row in the bottom section is the reason this chapter exists: the drill — goal classes, allowlist, policy, golden scenarios, escalation — is five questions you can ask about any domain in an afternoon, and the workbook's Lab 12.1 makes you answer them for your own.

## Chapter checklist

You should be able to: run the five-step drill on a new domain unaided; explain why the payments desk has no drafting tool; re-derive the PII policy for a children's platform; and explain which domain's golden set must churn and why.

## 12.6 The cross-domain review checklist

The three case studies compress into a review checklist — the questions a reviewer asks of any new agent program, regardless of domain. Ten questions; every one traces to a chapter, and every "no" is a finding with an owner.

1. Can you state the goal classes with volumes and cost ceilings? (12.2, 1.7)
2. Does every tool in the allowlist justify itself against a goal class? (12.2)
3. Are the PII patterns jurisdiction-derived, and tested? (12.3, 7.5)
4. Do the injection rules carry the domain's realistic payloads? (12.2, 12.4)
5. Is the golden set sized and refreshed on the domain's churn rate? (12.4)
6. Does the escalation rule name who is paged with what artifact? (12.2)
7. Are high-consequence actions human-released, with the trace as the reviewer's view? (12.2, 14)
8. Do summaries use chunk-map-reduce-verify when sources exceed the window? (13.4)
9. Is the risk register's mitigation column chapter-cited, not vibe-cited? (11.1)
10. Would the program pass its own kill criteria review today? (1.7)

The checklist fits one page, which is deliberate: review meetings that need forty questions stop asking them. It is also the bridge between this book and the training kit — the trainer guide's capstone module runs the checklist against the cohort's own Lab 12.1 answers, and the student guide's action plan ends with the same ten questions pointed at the learner's home organization. When a reader can answer all ten for a domain this book never mentioned, the pattern has transferred — which was the only deliverable.
