# Chapter 8 Multi-Agent Systems: Division of Labor with Quality Control

**In this chapter:** when one agent is genuinely not enough; the planner-worker-critic topology; critique criteria that judge artifacts, not intentions; and the zero-acceptance branch — escalation instead of fabrication.

> **Key Concept — Roles, not chat rooms:** a multi-agent system is not several chatbots in a group chat. It is a division of labor with quality control: decomposition, execution, review — each role a plain function or class, all sharing the same runtime primitives.

## 8.1 What, why, when, how

**What.** A **planner** turns one goal into ordered subtasks. **Workers** — ordinary `GoalDrivenAgent` instances — execute each subtask with the full tool registry and their own private memory. A **critic** reviews every work product against explicit criteria and accepts or rejects it with a stated reason. A **report** assembles only accepted subtasks.

**Why.** Two failure modes of single agents motivate the topology. Long tasks blow the context window and the step budget: a goal like "find the approval policy *and* compute the invoice total" makes the agent interleave evidence from two domains, and the FIFO window of Chapter 3 starts evicting evidence from the first while the second is still in flight. And an agent grading its own homework tends to pass it — a single process cannot both produce and honestly review its output, because the same context biases both acts. Separation of roles attacks both problems at once: each worker gets a *small* task that fits its budget, and the critic is a different function that never sees the worker's reasoning, only the work product.

**When — and when not.** Add a team when subtasks are decomposable and independently verifiable: research reports, multi-source reconciliation, batch triage. Do **not** add one when a single loop finishes under budget. Multi-agent multiplies traces, latency, and failure surfaces, and those costs must buy something. The honest checklist: if `planGoal` on your task returns one subtask, you do not have a multi-agent problem.

**How.** The team is ~150 lines in `app/src/agents/team.ts`, all deterministic. The planner and critic are rule-based here for the same reason the adapter was in Chapter 5: in production they become LLM calls behind the same function signatures, and nothing downstream changes.

## 8.2 The planner: decomposition as code

```typescript
export function planGoal(goal: string): string[] {
  const tasks: string[] = [];
  const hasNumbers = /\d/.test(goal);
  const lower = goal.toLowerCase();
  if (hasNumbers && /\b(sum|total|average|count|compare|calculate|compute)\b/.test(lower)) {
    tasks.push(`Compute the numeric figures in: ${goal}`);
  }
  if (/\b(find|look ?up|search|research|who|what|when|where|policy|rule)\b/.test(lower)) {
    tasks.push(`Find the relevant facts for: ${goal}`);
  }
  tasks.push(`Synthesize a final answer for: ${goal}`);
  return tasks;
}
```

Every plan ends with a synthesis task — the last worker's job is to assemble the accepted pieces into prose, grounded in the evidence workers gathered. The planner's rule-based nature is a feature of this chapter, not a limitation of the pattern: when the planner becomes a model call, its output should be *validated the same way* — subtask list, non-empty, each with a verifiable verb — because an LLM planner that emits subtasks like "think about the problem" has simply moved the vague-goal problem up a level.

## 8.3 The critic: criteria, not vibes

```typescript
export function critique(task: string, answer: string): { accepted: boolean; critique: string } {
  const problems: string[] = [];
  if (answer.trim().length < 20) problems.push("answer is too short to be useful");
  if (/I could not gather evidence/.test(answer)) problems.push("agent reported no evidence");
  if (/do not invent facts/.test(answer)) problems.push("knowledge lookup missed; answer would require invention");
  if (/GUARDRAIL BLOCKED|\[BLOCKED BY GUARDRAIL/.test(answer)) problems.push("answer leans on blocked actions");
  if (problems.length === 0) {
    return { accepted: true,
      critique: `Subtask "${task}" meets criteria: substantive, evidence-backed, no policy violations.` };
  }
  return { accepted: false,
    critique: `Subtask "${task}" fails criteria: ${problems.join("; ")}.` };
}
```

Four criteria, each *checkable by a test*: minimum substance; no "no evidence" confession; no "do not invent facts" confession; no guardrail-blocked content. The fourth turns a security property from Chapter 7 into a quality gate here — an answer that leans on a blocked action is rejected even if it reads beautifully. When the critic becomes a model call, these four remain as the *structural pre-check* the model's judgment runs behind: cheap, deterministic gates first; expensive judgment second; never judgment alone.

> **Key Concept — Critique the artifact:** the critic reads the work product, never the worker's reasoning. Reviews that read reasoning become rubber stamps — "the thinking looked thorough" — because reasoning is always narratable as thorough. Tests enforce the distinction by asserting on the critique text, which by construction mentions criteria, not thoughts.

{{fig:fig-multi-agent.png|Figure 8: Planner, workers, critic. Every arrow is a function call in team.ts; the report contains accepted subtasks only.}}

## 8.4 The zero-acceptance branch

```typescript
const report = accepted.length === 0
  ? `No subtask met the critic's criteria for "${goal}". ` +
    `Escalate to a human with the trace; do not fabricate a report.`
  : [`Report for: ${goal}`, "",
     ...accepted.map((r, i) => `${i + 1}. ${r.answer}`), "",
     rejectedCount > 0
       ? `${rejectedCount} subtask(s) were rejected by the critic and are excluded from this report.`
       : "All subtasks passed the critic's review."].join("\n");
```

The team's test suite pins the behavior with a *forbidden-substring* assertion: run with an empty tool allowlist, every subtask fails, and the report must **not** contain `"11"` — the number the compute subtask was tempted to invent. That assertion is the ethical core of the chapter in one line: a team whose every subtask failed must escalate, not improvise. In production this branch is where you page a human, and the trace you attach is the complete, label-namespaced story this book has been building since Chapter 3.

## 8.5 Isolation properties

Each worker is a full `GoalDrivenAgent` with private memory; the team shares only the trace, into which workers write namespaced events (`team:worker1`, `team:worker2`, `team:report`). The isolation buys two properties. **Failures stay contained**: a worker that hits an injection block degrades per Chapter 6 without contaminating its sibling. **Audits stay whole**: one trace tells the entire story — which worker did what, what the critic said, and why the report contains what it contains. Round-robin assignment across two workers is a teaching simplification; production teams add routing by capability, but the *isolation contract* — private memory, shared trace, namespaced labels — survives routing unchanged.

## Chapter checklist

You should be able to: state the one-agent failure modes the topology fixes; name the four critic criteria; explain why the critic must not see reasoning; and describe the zero-acceptance branch including what the forbidden-substring test asserts. Workbook Labs 8.1–8.3 have you add a fifth criterion, break the isolation, and run the empty-allowlist team end-to-end. Next: proving all of it stays true while the code changes — evaluation and golden traces.

## 8.6 The limits of the topology, and what sits beyond

The planner-worker-critic triangle covers a wide band of decomposable work, and an honest book names where the band ends. Three limits, each with the design that sits beyond it and the price of going there.

**Limit one: tasks that are not decomposable into verifiable subtasks.** Judgment-heavy goals — "is this vendor's security posture acceptable?" — decompose into subtasks whose outputs a critic cannot check without becoming the judge of the original question. Beyond the band sits *human-in-the-loop teams*: the worker's role narrows to evidence assembly (fetch, quote, cite), the critic checks only citation integrity, and the accept/reject decision moves to the named human. The topology survives; the *verdict* moves up. The price is throughput — you have built an evidence assistant, not a decider — and for genuinely judgment-shaped questions that is the correct product.

**Limit two: subtasks with hidden dependencies.** `planGoal`'s outputs are independent by construction; real goals sometimes hide dependencies ("find the policy" changes what the compute step should compute). Beyond the band sits *dynamic replanning*: a planner that re-decomposes after each subtask's result, which is how the reference planner works when it becomes a model call. The price is plan stability — dynamic replans are harder to audit, so the trace gains a `plan:v2` revision event and the golden scenarios grow cases where a replan is (and is not) allowed. Static plans audit cleanly; dynamic plans audit *thoroughly* or not at all.

**Limit three: shared state between workers.** The isolation contract (private memory, shared trace) exists because shared scratchpads create cross-contamination — one worker's blocked observation leaking into another's context. Beyond the band sits *blackboard architectures*, where workers exchange structured messages through a reviewed schema. The price is a new injection surface: messages are content, so they pass the scrubber like everything else, and the message schema joins the tool schema in the "validated at the gate" family. For most programs the correct order is: isolate first, blackboard only when a measured coordination failure demands it.

The meta-pattern across all three limits is the one this book keeps paying off: the *bounded* version of an ambitious design usually captures most of its value at a fraction of its risk. Evidence assistants over autonomous judges; static plans with reviewed revisions; isolated workers with reviewed channels. Ambition belongs in the goal classes; discipline belongs in the loop.

## 8.7 When the critic disagrees with the trace

One failure mode deserves its own paragraph because it is subtle and it *will* happen: a critic accepts an answer that the trace contradicts — the answer cites an observation, but the trace shows the observation was scrubbed before memory entry. In our runtime this is structurally impossible (the critic reads the answer, and the answer is composed only from memory content, which contains no scrubbed text); in a real-model team it is a live risk, because a model can *hallucinate a citation*. The defense is Chapter 9's pattern two extended to teams: the critic's pre-check includes a citation-integrity test — every claim marker in the answer must match an observation present in that worker's memory transcript. The check is cheap, deterministic, and it makes "the model cited something that never happened" a *rejected subtask* instead of a published report. Add it to the four criteria when you swap in a real brain; Chapter 11's checklist already reserves the slot.
