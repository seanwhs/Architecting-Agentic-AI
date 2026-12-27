// AgentLab Console - shared types for the agent runtime.
// License: MIT. Part of the "Architecting Agentic AI" reference application.

/** A JSON-Schema-like description of a tool's input. Deliberately minimal:
 *  this subset is expressive enough for teaching while staying easy to validate. */
export interface ToolParameters {
  type: "object";
  properties: Record<string, { type: string; description: string }>;
  required: string[];
}

/** Everything a tool needs from the runtime while executing. */
export interface ToolContext {
  memory: Memory;
  trace: Trace;
}

/** A tool is the agent's only way to affect the world outside its own head. */
export interface Tool {
  name: string;
  description: string;
  parameters: ToolParameters;
  /** Deterministic, side-effect-free except for memory/trace writes made
   *  deliberately through the context. */
  run(input: Record<string, unknown>, ctx: ToolContext): ToolResult;
}

export interface ToolResult {
  ok: boolean;
  /** Human-readable observation. This is what the "model" sees next turn. */
  output: string;
  /** Optional structured payload for callers that want machine-readable data. */
  data?: unknown;
}

/** The five phases of the perceive-decide-act-reflect loop. */
export type AgentPhase = "perceive" | "plan" | "act" | "reflect" | "done";

export interface TraceEvent {
  seq: number;
  phase: AgentPhase;
  /** Short label, e.g. "tool:calculator" or "guardrail:blocked". */
  label: string;
  /** Full detail shown in the console inspector. */
  detail: string;
  timestamp: number;
}

export interface Trace {
  events: TraceEvent[];
  append(phase: AgentPhase, label: string, detail: string): void;
  /** Filtered view, e.g. only guardrail events. */
  byLabel(prefix: string): TraceEvent[];
  clear(): void;
}

/** Working memory: the rolling context the "model" sees each turn. */
export interface MemoryTurn {
  role: "goal" | "thought" | "action" | "observation" | "answer";
  content: string;
}

export interface Memory {
  turns: MemoryTurn[];
  /** Append a turn, trimming to maxTurns (context window simulation). */
  append(role: MemoryTurn["role"], content: string): void;
  /** Rendered transcript used to build the decision request. */
  transcript(): string;
  clear(): void;
}

export interface Perception {
  /** Normalized goal text. */
  goal: string;
  /** Keywords extracted from the goal, used by the deterministic adapter. */
  keywords: string[];
  /** Numbers found in the goal, used by arithmetic intents. */
  numbers: number[];
  /** True when the goal asks to find, look up, or research something. */
  wantsSearch: boolean;
  /** True when the goal asks to compute, sum, count, or compare. */
  wantsCompute: boolean;
  /** True when the goal asks to draft, write, summarize, or transform text. */
  wantsDraft: boolean;
}

export interface PlanStep {
  description: string;
  /** Tool the step intends to use, if any. */
  tool?: string;
}

export interface ToolCall {
  tool: string;
  input: Record<string, unknown>;
}

/** What the "model" decides on each turn. Exactly one of action/finalAnswer
 *  must be present - mirroring the ReAct contract used with real LLMs. */
export interface AgentDecision {
  thought: string;
  action?: ToolCall;
  finalAnswer?: string;
}

export interface DecisionRequest {
  perception: Perception;
  plan: PlanStep[];
  memory: Memory;
  availableTools: Tool[];
  stepsTaken: number;
  maxSteps: number;
}

/** The swappable "brain". The deterministic adapter implements this; in
 *  production you would implement it against a real LLM API behind the same
 *  contract (see tutorial Part 4 and main book Chapter 7). */
export interface LLMAdapter {
  decide(req: DecisionRequest): AgentDecision;
  /** Draft the final answer from collected observations. */
  compose(goal: string, observations: string[]): string;
}

/** Outcome of a guardrail check on a proposed tool call. */
export type GuardrailVerdict =
  | { allowed: true }
  | { allowed: false; reason: string; rule: string };

/** Declarative policy applied before every tool call and observation. */
export interface GuardrailPolicy {
  /** Tools the agent may call. Empty means "no tools allowed". */
  allowedTools: string[];
  /** Maximum characters an observation may contribute to memory. */
  maxObservationChars: number;
  /** Redact emails, phones and Singapore NRIC numbers. */
  redactPII: boolean;
  /** Block prompt-injection style directives in tool observations. */
  blockInjectionPatterns: boolean;
}

export const DEFAULT_POLICY: GuardrailPolicy = {
  allowedTools: [
    "calculator",
    "textStats",
    "knowledgeSearch",
    "csvSummary",
  ],
  maxObservationChars: 4000,
  redactPII: true,
  blockInjectionPatterns: true,
};

/** Final result of an agent run. */
export interface RunResult {
  goal: string;
  answer: string;
  steps: number;
  blockedCount: number;
  success: boolean;
  /** Why the run ended the way it did (used by tests and the console). */
  stopReason: "final-answer" | "max-steps" | "policy-exhausted";
}
