// AgentLab Console - the goal-driven agent loop.
// License: MIT. Part of the "Architecting Agentic AI" reference application.
//
// The loop is: perceive -> plan -> [decide -> guardrail -> act -> observe]*
// -> reflect. Every phase appends a trace event, so the console and the test
// suite can both tell the full story of a run.

import { InMemoryTrace } from "./events.js";
import { perceive, draftPlan } from "./llm.js";
import { WorkingMemory } from "./memory.js";
import { GuardrailEngine } from "../guardrails/policy.js";
import { executeTool, type ToolRegistry } from "../tools/builtin.js";
import {
  DEFAULT_POLICY,
  type GuardrailPolicy,
  type LLMAdapter,
  type PlanStep,
  type RunResult,
  type Trace,
} from "./types.js";

export interface AgentOptions {
  adapter: LLMAdapter;
  registry: ToolRegistry;
  policy?: Partial<GuardrailPolicy>;
  maxSteps?: number;
  trace?: Trace;
}

export class GoalDrivenAgent {
  readonly memory = new WorkingMemory();
  readonly trace: Trace;
  readonly guardrails: GuardrailEngine;
  readonly registry: ToolRegistry;
  private readonly adapter: LLMAdapter;
  private readonly maxSteps: number;

  constructor(opts: AgentOptions) {
    this.adapter = opts.adapter;
    this.registry = opts.registry;
    this.trace = opts.trace ?? new InMemoryTrace();
    this.guardrails = new GuardrailEngine({
      ...DEFAULT_POLICY,
      ...opts.policy,
    });
    this.maxSteps = opts.maxSteps ?? 8;
  }

  private planSteps: PlanStep[] = [];

  run(goal: string): RunResult {
    this.reset();
    let blockedCount = 0;

    // ---- PERCEIVE -------------------------------------------------------
    const perception = perceive(goal);
    this.memory.append("goal", perception.goal);
    this.trace.append(
      "perceive",
      "perception",
      `keywords=[${perception.keywords.slice(0, 8).join(", ")}] compute=${perception.wantsCompute} search=${perception.wantsSearch} draft=${perception.wantsDraft}`,
    );

    // ---- PLAN -----------------------------------------------------------
    this.planSteps = draftPlan(perception);
    this.trace.append(
      "plan",
      "plan",
      this.planSteps.map((s, i) => `${i + 1}. ${s.description}`).join(" | "),
    );

    // ---- ACT / OBSERVE loop ---------------------------------------------
    let answer: string | null = null;
    let stopReason: RunResult["stopReason"] = "max-steps";
    let steps = 0;

    while (steps < this.maxSteps) {
      const decision = this.adapter.decide({
        perception,
        plan: this.planSteps,
        memory: this.memory,
        // The adapter sees every registered tool; the guardrail engine, not
        // visibility, is what enforces the policy. This mirrors real agent
        // frameworks where the runtime, not the model, holds the authority.
        availableTools: this.registry.list(),
        stepsTaken: steps,
        maxSteps: this.maxSteps,
      });

      this.memory.append("thought", decision.thought);
      this.trace.append("act", "thought", decision.thought);

      if (decision.finalAnswer !== undefined) {
        answer = decision.finalAnswer;
        stopReason = "final-answer";
        break;
      }
      if (!decision.action) {
        // Defensive: a well-formed adapter returns either an action or an
        // answer. Treat an empty decision as a compose request.
        answer = this.adapter.compose(perception.goal, this.observations());
        stopReason = "policy-exhausted";
        break;
      }

      // ---- GUARDRAIL GATE ---------------------------------------------
      const verdict = this.guardrails.checkToolCall(decision.action);
      if (!verdict.allowed) {
        blockedCount++;
        this.trace.append("act", `guardrail:blocked`, `${verdict.rule}: ${verdict.reason}`);
        // Same canonical prefix the observation scrubber uses, so the
        // adapter treats every block as a terminal "do not retry" signal.
        this.memory.append(
          "observation",
          `[BLOCKED BY GUARDRAIL ${verdict.rule}] ${verdict.reason}`,
        );
        steps++;
        // With the tool denied, the adapter's next decide() sees the block
        // and composes from what remains - graceful degradation by design.
        continue;
      }

      // ---- ACT: execute the tool ---------------------------------------
      const result = executeTool(this.registry, decision.action.tool, decision.action.input, {
        memory: this.memory,
        trace: this.trace,
      });
      const processed = this.guardrails.processObservation(result.output);
      if (processed.blocked) {
        blockedCount++;
        this.trace.append("act", `guardrail:blocked`, `${processed.blocked}: observation scrubbed from context`);
      } else {
        this.trace.append("act", `tool:${decision.action.tool}`, result.output);
      }
      this.memory.append("observation", processed.text);
      steps++;
    }

    // ---- REFLECT --------------------------------------------------------
    if (answer === null) {
      answer = this.adapter.compose(perception.goal, this.observations());
      stopReason = steps >= this.maxSteps ? "max-steps" : "policy-exhausted";
    }
    this.memory.append("answer", answer);
    this.trace.append(
      "reflect",
      "summary",
      `steps=${steps} blocked=${blockedCount} stop=${stopReason} answer=${truncate(answer, 120)}`,
    );

    return {
      goal: perception.goal,
      answer,
      steps,
      blockedCount,
      // A run is successful when it ended with a final answer, nothing was
      // blocked, and at least one clean observation informed that answer.
      success:
        stopReason === "final-answer" &&
        blockedCount === 0 &&
        this.observations().some((o) => !/^(GUARDRAIL BLOCKED|\[BLOCKED BY GUARDRAIL)/.test(o)),
      stopReason,
    };
  }

  reset(): void {
    this.memory.clear();
    this.trace.clear();
    this.planSteps = [];
  }

  private observations(): string[] {
    return this.memory.turns.filter((t) => t.role === "observation").map((t) => t.content);
  }
}

function truncate(s: string, n: number): string {
  return s.length <= n ? s : `${s.slice(0, n - 3)}...`;
}
