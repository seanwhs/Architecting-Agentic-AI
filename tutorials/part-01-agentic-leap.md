# Part 1 — The Agentic Leap: From Prompts to Goal-Driven Systems

> **Status:** Completed: Part 0 | **Active:** Part 1 — The Agentic Leap | **Next:** Part 2 — Trace & Memory
>
> **Prerequisites badge:** read Part 0 · non-blocking (no code required to follow this part)

**The Target:** you can explain, in one breath, what makes a system *agentic* rather than merely *AI-assisted*, and you have the four TypeScript interfaces on disk that the rest of the series hangs everything on: `Tool`, `Memory`, `LLMAdapter`, and `GuardrailPolicy`.

## The Concept

**What.** A prompt is a request for text. An agent is a *loop*: it takes a **goal**, breaks it into steps, **acts** by calling tools, **observes** what happened, and **reflects** until the goal is satisfied or its budget is spent. The word *agentic* describes any system with that loop at its core, regardless of how clever its language model is.

**Why.** Without the loop, an AI system is a one-shot oracle: it answers once, cannot check itself, cannot use your systems, and cannot recover from its own mistakes. The recurring failure of early AI pilots is exactly this — impressive demos, then production systems that hallucinate a number into a report with no mechanism to catch it. The loop is what lets us insert *engineering* between the model's guess and the business's consequence: validation before action, observation after action, and a trace that makes every decision auditable after the fact.

**When.** Reach for an agent when the task has *any* of these: multiple steps that depend on each other's results, access to tools (databases, calculators, APIs), a need to verify its own work, or unbounded input variety. Do **not** reach for an agent when a fixed pipeline with an LLM step would do — the loop adds cost, latency, and failure modes, and paying those for a problem a `for` loop could solve is malpractice.

**How.** Our runtime collapses the published patterns (ReAct, plan-and-execute, reflection) into one disciplined cycle:

```text
perceive -> plan -> [ decide -> guardrail -> act -> observe ]* -> reflect
```

Every phase is a function boundary with types. The four interfaces below are the entire contract surface; hold them in your head and the rest of the series is detail.

## The Implementation

Create `app/src/core/types.ts`. This is the constitution of the runtime — later parts amend it, never contradict it.

```typescript
/** A JSON-Schema-like description of a tool's input. */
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
  run(input: Record<string, unknown>, ctx: ToolContext): ToolResult;
}

export interface ToolResult {
  ok: boolean;
  output: string;   // what the "model" sees next turn
  data?: unknown;   // machine-readable payload for callers
}
```

Three decisions here deserve their why. First, `ToolResult.output` is a *string* because the next decision is made by a language-model-shaped consumer; `data` exists so deterministic code does not have to parse the string back. Second, tools receive a `ToolContext` (memory + trace) rather than reaching for globals — context injection is what makes tests trivial and concurrency safe. Third, `parameters` is a deliberately tiny schema subset: expressive enough to validate inputs, small enough to teach in one slide.

Now the brain and the policy:

```typescript
/** What the "model" decides on each turn. Exactly one of action/finalAnswer. */
export interface AgentDecision {
  thought: string;
  action?: ToolCall;        // { tool: string; input: Record<string, unknown> }
  finalAnswer?: string;
}

/** The swappable brain. Implement this against a real LLM in production. */
export interface LLMAdapter {
  decide(req: DecisionRequest): AgentDecision;
  compose(goal: string, observations: string[]): string;
}

/** Declarative policy applied before every tool call and observation. */
export interface GuardrailPolicy {
  allowedTools: string[];
  maxObservationChars: number;
  redactPII: boolean;
  blockInjectionPatterns: boolean;
}
```

The `AgentDecision` rule — *exactly one of `action` or `finalAnswer`* — is the ReAct contract in miniature. Real LLMs violate this constantly (they emit both, or neither, or a tool call for a tool that does not exist); your runtime must treat every violation as a bug to surface, not silently patch. We will enforce it in the loop in Part 5.

The full file also defines `Perception`, `PlanStep`, `TraceEvent`, `MemoryTurn`, `RunResult`, and `DEFAULT_POLICY` — see `app/src/core/types.ts` for the complete, commented source (112 lines, all typed, zero placeholders).

## The Verification

Run the perception smoke test against a compiled brain in Part 4; for now, verify the types compile:

```bash
cd app && npm run typecheck
```

Expected: no output, exit code 0.

**Pitfall trap (workbook Lab 1.2):** try returning *both* `action` and `finalAnswer` from a hand-rolled decision and watch the loop in Part 5 prefer neither — the agent stalls until its budget dies. The lesson: contract violations must be *loud*. We make them loud by construction in Part 5.

Concepts you now own: **goal-driven loop**, **ReAct contract**, **tool**, **adapter seam**, **guardrail policy**. Next: the two organs the loop needs before it can beat — a trace that remembers everything, and memory that forgets the right things.
