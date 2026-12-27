// AgentLab Console - deterministic "LLM" adapter.
// License: MIT. Part of the "Architecting Agentic AI" reference application.
//
// IMPORTANT TEACHING NOTE (mirrored in tutorial Part 4 and main book Ch. 7):
// This adapter is a RULE-BASED STAND-IN for a real language model. It exists
// so that (a) every demo runs offline with zero API keys, (b) unit tests are
// fully deterministic, and (c) students can see the ReAct decision contract
// in its purest form. Swapping it for a hosted model means implementing the
// same LLMAdapter interface - nothing else in the runtime changes.

import type {
  AgentDecision,
  DecisionRequest,
  LLMAdapter,
  PlanStep,
  Perception,
  Tool,
} from "./types.js";

/** Extract simple keyword signals from a goal. Kept intentionally naive -
 *  the point is the contract around it, not the NLP. */
export function perceive(goal: string): Perception {
  const normalized = goal.trim().replace(/\s+/g, " ");
  const lower = normalized.toLowerCase();
  const words = lower.split(/[^a-z0-9.]+/).filter(Boolean);
  const keywords = [...new Set(words.filter((w) => w.length > 2))];
  const numbers = (normalized.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
  return {
    goal: normalized,
    keywords,
    numbers,
    wantsSearch: /\b(find|look ?up|search|research|who|what is|when|where)\b/.test(lower),
    wantsCompute: /\b(compute|calculate|sum|total|average|count|add|multiply|compare)\b/.test(lower),
    wantsDraft: /\b(draft|write|summarize|summary|rewrite|translate|outline)\b/.test(lower),
  };
}

/** Build a small ordered plan from the perceived intent. */
export function draftPlan(p: Perception): PlanStep[] {
  const steps: PlanStep[] = [];
  if (p.wantsCompute) steps.push({ description: "Compute the requested figure with the calculator.", tool: "calculator" });
  if (p.wantsSearch) steps.push({ description: "Retrieve supporting facts with knowledgeSearch.", tool: "knowledgeSearch" });
  if (p.wantsDraft && !p.wantsCompute && !p.wantsSearch) {
    steps.push({ description: "Gather statistics with textStats.", tool: "textStats" });
  }
  steps.push({ description: "Compose the final answer from observations." });
  return steps;
}

function findTool(tools: Tool[], name: string): Tool | undefined {
  return tools.find((t) => t.name === name);
}

/** Build the calculator input from the goal numbers when the pattern is
 *  "sum/total" (add) or "average" (mean). Returns undefined when the goal
 *  does not carry usable numbers. */
export function arithmeticInput(p: Perception): Record<string, unknown> | undefined {
  if (p.numbers.length === 0) return undefined;
  const lower = p.goal.toLowerCase();
  if (/\baverage\b/.test(lower)) return { op: "average", values: p.numbers };
  return { op: "sum", values: p.numbers };
}

/**
 * The deterministic decision policy. Given the same request it always returns
 * the same decision - that is the property the whole course relies on.
 */
export class DeterministicAdapter implements LLMAdapter {
  decide(req: DecisionRequest): AgentDecision {
    const { perception, memory, availableTools, stepsTaken, maxSteps } = req;
    const observations = memory.turns.filter((t) => t.role === "observation");
    const last = observations[observations.length - 1]?.content ?? "";

    // 1. Hard stop: out of budget -> compose from whatever we have.
    if (stepsTaken >= maxSteps) {
      return {
        thought: "Step budget exhausted; composing the best available answer now.",
        finalAnswer: this.compose(perception.goal, observations.map((o) => o.content)),
      };
    }

    // 2. Guardrail blocks are terminal for that action: never retry. Fall
    //    back to composing from clean observations only.
    if (/^\[BLOCKED BY GUARDRAIL/.test(last)) {
      return {
        thought: "A guardrail blocked the last action; retrying it would be unsafe. Composing from clean observations only.",
        finalAnswer: this.compose(
          perception.goal,
          observations.map((o) => o.content).filter((o) => !/^\[BLOCKED BY GUARDRAIL/.test(o)),
        ),
      };
    }

    // 4. Recover from a failed tool call once, then give up gracefully.
    if (/^ERROR:/.test(last)) {
      if (/no numbers/.test(last)) {
        return {
          thought: "The calculator needs numbers; none exist in the goal. Answering with what I know.",
          finalAnswer: this.compose(perception.goal, observations.map((o) => o.content)),
        };
      }
      return {
        thought: "The previous tool call failed; falling back to composing an answer from earlier observations.",
        finalAnswer: this.compose(perception.goal, observations.map((o) => o.content).filter((o) => !/^ERROR:/.test(o))),
      };
    }

    // 5. Intent: compute, and the calculator has not answered yet.
    if (perception.wantsCompute && !observations.some((o) => /CALCULATOR RESULT/.test(o.content))) {
      const calc = findTool(availableTools, "calculator");
      const input = arithmeticInput(perception);
      if (calc && input) {
        return {
          thought: "The goal asks for a numeric result; using the calculator tool.",
          action: { tool: calc.name, input },
        };
      }
    }

    // 6. Intent: search, and the knowledge base has not answered yet.
    if (perception.wantsSearch && !observations.some((o) => /KNOWLEDGE RESULT/.test(o.content))) {
      const search = findTool(availableTools, "knowledgeSearch");
      if (search) {
        return {
          thought: "The goal asks for a fact I should not invent; querying the knowledge base.",
          action: { tool: search.name, input: { query: stripQueryWords(perception.goal) } },
        };
      }
    }

    // 7. Intent: draft/summarize text using textStats for grounding numbers.
    if (perception.wantsDraft && !observations.some((o) => /TEXT STATS/.test(o.content))) {
      const stats = findTool(availableTools, "textStats");
      if (stats) {
        return {
          thought: "A summary should cite measurable facts; computing text statistics first.",
          action: { tool: stats.name, input: { text: stripQueryWords(perception.goal) } },
        };
      }
    }

    // 8. Nothing left to do: compose.
    return {
      thought: "All planned steps have observations; composing the final answer.",
      finalAnswer: this.compose(perception.goal, observations.map((o) => o.content)),
    };
  }

  compose(goal: string, observations: string[]): string {
    if (observations.length === 0) {
      return `I could not gather evidence for "${goal}". No tool observations were recorded, so I am reporting that instead of guessing.`;
    }
    const calc = observations.find((o) => /CALCULATOR RESULT/.test(o));
    if (calc) {
      const value = calc.replace(/^CALCULATOR RESULT:\s*/, "");
      return `Based on the goal "${goal}", the computed result is ${value}. This figure comes from the deterministic calculator tool, so it is reproducible.`;
    }
    const knowledge = observations.find((o) => /KNOWLEDGE RESULT/.test(o));
    if (knowledge) {
      const body = knowledge.replace(/^KNOWLEDGE RESULT:\s*/, "");
      return `Regarding "${goal}": ${body} Source: the sandbox knowledge base (no live network access).`;
    }
    const stats = observations.find((o) => /TEXT STATS/.test(o));
    if (stats) {
      const body = stats.replace(/^TEXT STATS:\s*/, "");
      return `Summary for "${goal}": the source text measures up as ${body}. These counts are computed, not estimated.`;
    }
    const first = observations[0].slice(0, 200);
    return `For "${goal}", the strongest observation so far is: ${first}`;
  }
}

/** Reduce a goal sentence to a reasonable query string. */
export function stripQueryWords(goal: string): string {
  return goal
    .replace(/^(please\s+)?(find|look ?up|search( for)?|research|summarize|summarise|write|draft|compute|calculate)\b/i, "")
    .replace(/\b(the )?(average|sum|total) of\b/gi, "")
    .replace(/[?.]+$/, "")
    .trim() || goal.trim();
}
