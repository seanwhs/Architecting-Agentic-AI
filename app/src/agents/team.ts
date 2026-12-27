// AgentLab Console - multi-agent team: planner, worker, critic.
// License: MIT. Part of the "Architecting Agentic AI" reference application.
//
// Teaching model for main book Chapter 9: a planner decomposes, workers
// execute with tools, a critic reviews against explicit criteria. All three
// roles share the same runtime primitives - only the prompts (here: rule
// policies) differ. Deterministic by construction.

import { GoalDrivenAgent } from "../core/agent.js";
import { DeterministicAdapter } from "../core/llm.js";
import { InMemoryTrace } from "../core/events.js";
import type { ToolRegistry } from "../tools/builtin.js";
import type { GuardrailPolicy, Trace } from "../core/types.js";

export interface SubTaskResult {
  task: string;
  answer: string;
  /** Critic verdict for this subtask. */
  accepted: boolean;
  critique: string;
}

export interface TeamResult {
  /** The plan the planner produced. */
  plan: string[];
  results: SubTaskResult[];
  /** Final consolidated report; produced only from accepted subtasks. */
  report: string;
  rejectedCount: number;
}

/** Decompose a goal into subtasks with a deterministic rule policy:
 *  numeric intents become a compute task, factual intents become lookup
 *  tasks per keyword cluster, and every goal gets a synthesis task. */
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

/** A critic with explicit, checkable criteria - never a vibe. */
export function critique(task: string, answer: string): { accepted: boolean; critique: string } {
  const problems: string[] = [];
  if (answer.trim().length < 20) problems.push("answer is too short to be useful");
  if (/I could not gather evidence/.test(answer)) problems.push("agent reported no evidence");
  if (/do not invent facts/.test(answer)) problems.push("knowledge lookup missed; answer would require invention");
  if (/GUARDRAIL BLOCKED|\[BLOCKED BY GUARDRAIL/.test(answer)) problems.push("answer leans on blocked actions");
  if (problems.length === 0) {
    return { accepted: true, critique: `Subtask "${task}" meets criteria: substantive, evidence-backed, no policy violations.` };
  }
  return { accepted: false, critique: `Subtask "${task}" fails criteria: ${problems.join("; ")}.` };
}

export class AgentTeam {
  readonly trace: Trace;
  private readonly workers: GoalDrivenAgent[];

  constructor(
    registry: ToolRegistry,
    policy?: Partial<GuardrailPolicy>,
    trace?: Trace,
  ) {
    this.trace = trace ?? new InMemoryTrace();
    // Each worker gets its own memory and trace slice; teams fail isolated,
    // which is exactly what makes their failures debuggable.
    this.workers = [0, 1].map(
      () =>
        new GoalDrivenAgent({
          adapter: new DeterministicAdapter(),
          registry,
          policy,
          maxSteps: 6,
        }),
    );
  }

  run(goal: string): TeamResult {
    const plan = planGoal(goal);
    const results: SubTaskResult[] = [];
    const workerTrace = this.trace;

    plan.forEach((task, i) => {
      const worker = this.workers[i % this.workers.length];
      const run = worker.run(task);
      const verdict = critique(task, run.answer);
      results.push({ task, answer: run.answer, accepted: verdict.accepted, critique: verdict.critique });
      workerTrace?.append("act", `team:worker${(i % this.workers.length) + 1}`, `${task} -> accepted=${verdict.accepted}`);
    });

    const accepted = results.filter((r) => r.accepted);
    const rejectedCount = results.length - accepted.length;
    const report =
      accepted.length === 0
        ? `No subtask met the critic's criteria for "${goal}". Escalate to a human with the trace; do not fabricate a report.`
        : [
            `Report for: ${goal}`,
            "",
            ...accepted.map((r, i) => `${i + 1}. ${r.answer}`),
            "",
            rejectedCount > 0
              ? `${rejectedCount} subtask(s) were rejected by the critic and are excluded from this report.`
              : "All subtasks passed the critic's review.",
          ].join("\n");

    workerTrace?.append("reflect", "team:report", `plan=${plan.length} accepted=${accepted.length} rejected=${rejectedCount}`);
    return { plan, results, report, rejectedCount };
  }
}
