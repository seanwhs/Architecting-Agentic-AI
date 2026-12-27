# Chapter 4 Tools: The Hands and the Validation Gate

**In this chapter:** the tool registry and its duplicate-discipline; the `executeTool` gate that validates every call; four built-in tools including a knowledge base that refuses to invent facts; and the `ERROR:` protocol that turns failures into decisions.

> **Key Concept — The gate:** `executeTool` is the only sanctioned path from a decision to an execution. Unknown tool names and malformed parameters become clean `ERROR:` observations the agent can react to — never exceptions that kill the loop, and never silently coerced inputs that corrupt it.

## 4.1 Why a gate, not just a function call

**What.** The gate is a two-step guard around every tool invocation: resolve the name in the registry, validate the input against the tool's declared schema, and only then call `run`.

**Why.** Because the caller of a tool is not your colleague; it is a decision made by a probabilistic component (today a rule engine you can inspect, in production a language model you cannot). A model that "calls" the calculator can pass `values: ["five"]`, or `{}`, or an expression string it half-remembers from a tutorial. Each of those needs to become a *typed, actionable* failure — the adapter must be able to see "missing required parameter 'values'" and route around it. An unhandled exception instead ends the run; a silently coerced input (say, `Number("five")` → `NaN`) is worse: the tool *succeeds* and returns a poisoned number into memory, where it becomes the basis of a confident, wrong answer. The gate exists so that corruption and crash are both structurally impossible.

**When.** Every call, without exception. There is no fast path. The gate costs microseconds; the incidents it prevents are measured in incident-response hours.

**How.** Thirty lines for the gate, shown below; then the tools.

## 4.2 The registry and the gate

```typescript
export class ToolRegistry {
  private tools = new Map<string, Tool>();

  register(tool: Tool): void {
    if (this.tools.has(tool.name)) {
      throw new Error(`Tool already registered: ${tool.name}`);
    }
    this.tools.set(tool.name, tool);
  }

  get(name: string): Tool | undefined { return this.tools.get(name); }
  names(): string[] { return [...this.tools.keys()].sort(); }
  list(): Tool[] {
    return [...this.tools.values()].sort((a, b) => a.name.localeCompare(b.name));
  }
}

function validate(input: Record<string, unknown>, params: ToolParameters): string | null {
  for (const key of params.required) {
    if (input[key] === undefined || input[key] === null) {
      return `missing required parameter '${key}'`;
    }
  }
  for (const [key, spec] of Object.entries(params.properties)) {
    const value = input[key];
    if (value === undefined) continue;
    const actual = Array.isArray(value) ? "array" : typeof value;
    if (actual !== spec.type) {
      return `parameter '${key}' must be ${spec.type}, got ${actual}`;
    }
  }
  return null;
}

export function executeTool(
  registry: ToolRegistry, name: string,
  input: Record<string, unknown>, ctx: ToolContext,
): ToolResult {
  const tool = registry.get(name);
  if (!tool) return { ok: false, output: `ERROR: unknown tool '${name}'` };
  const problem = validate(input, tool.parameters);
  if (problem) return { ok: false, output: `ERROR: ${problem}` };
  return tool.run(input, ctx);
}
```

The registry's most important line is the *throw* on duplicate registration. Silent overwrite — `Map.set` without the check — is how an agent ends up calling a teammate's half-finished `search` implementation after a routine refactor, with no error anywhere. Registration-time failure turns that class of bug into a test failure instead of a production incident. `list()` is sorted alphabetically for a less obvious reason: the adapter's `availableTools` listing ends up in a prompt, and a stable order there is the cheapest form of prompt-caching friendliness and diff-ability.

## 4.3 The four built-in tools

The reference runtime ships four tools, each chosen to teach a distinct contract.

**The calculator** performs `sum` or `average` over a `number[]`, rejecting unknown operations, empty arrays, and non-finite values. It deliberately does *not* accept expression strings — no `eval`, no parser. Teaching runtimes that accept `"12*(3+4)"` inherit a code-injection surface for free, and the lesson of Chapter 8 is precisely that an agent must never have a capability whose inputs it cannot fully validate. Structured operations over typed arrays give the model no string to inject through.

**The text-stats tool** counts words, sentences, and characters — the grounding tool for "summarize this" intents. Its full content is unremarkable; its role is not: in Chapter 7 it demonstrates the *draft* decision path, and in the workbook it is the tool you will copy to write your first custom tool (Lab 4.1), because its schema exercises every validation branch.

**The knowledge search tool** implements the most important twenty lines in the book. It queries an offline four-entry knowledge base by term matching, and when nothing matches it returns:

```text
KNOWLEDGE RESULT: no matching entry for "quantum spaghetti".
Report the gap; do not invent facts.
```

{{fig:fig-tool-gate.png|Figure 4: The validation gate. The model proposes; the runtime disposes. Every failure speaks the ERROR protocol.}}

That last sentence is not decoration — the adapter's composer treats a no-match observation as a *citation obligation*: its final answer reports the gap instead of filling it from imagination. A knowledge tool that returns nothing teaches honesty; a knowledge tool that plausibly fills silence teaches hallucination. The knowledge base itself (`KNOWLEDGE_BASE`) holds the four Merlion Bank records introduced in Chapter 1 — runbooks, the SGD 500 approval threshold, the monthly guardrail review, the nightly golden-set suite. Replace those four records with your own domain's documents and every later chapter's scenario runs unchanged on your content.

**The CSV summary tool** totals a named numeric column over a CSV string, reporting row counts and the exact row number of any non-numeric cell (`ERROR: row 2 has non-numeric value 'zz' in column 'b'`). Row-precision in error messages is not pedantry: the agent's recovery — and the human's follow-up — both route on it.

## 4.4 The ERROR protocol

Every failure string the gate or a tool produces begins with `ERROR:` and names the offending parameter, row, or tool. That convention is a *protocol*: the adapter's decision rules branch on exactly that prefix (Chapter 7, rule 4), the tests assert on exact failure strings, and the console UI renders them distinctly. The alternative — bespoke error objects, exception hierarchies, or prose — forces every consumer to learn your error taxonomy. A prefix that every consumer already understands is the cheaper contract. The discipline to keep it uniform lives in the tests: `tools.test.ts` enumerates each failure mode with its exact expected string, so a refactor that rewords an error is a reviewed change, not a silent one.

> **Key Concept — Errors are API:** in an agent runtime, the text of an error message is part of the interface, because a non-deterministic consumer routes on it. Change it deliberately, and test it exactly.

## Chapter checklist

You should be able to: explain why the registry throws on duplicates; trace a malformed call through the gate to its exact `ERROR:` string; state why the calculator rejects expression strings; and explain the honesty contract of the knowledge tool. Workbook Lab 4.1 has you build a fifth tool end-to-end — schema, validation branches, tests — and Lab 4.2 breaks the gate to watch what dies. Next: the brain that decides which tool to call.

## 4.5 Writing your first tool: a worked example

The fastest way to internalize the tool contract is to build one end to end. Here is the worked example the workbook's Lab 4.1 assigns — a `dateMath` tool that answers "what date is N days from today?" — including every decision that is easy to get wrong.

**Schema first, code second.** The tool's constitution is its parameter declaration:

```typescript
export const dateMathTool: Tool = {
  name: "dateMath",
  description: "Return the date N days before or after a given ISO date.",
  parameters: {
    type: "object",
    properties: {
      date: { type: "string", description: "ISO date, YYYY-MM-DD." },
      days:  { type: "number", description: "Offset in days (may be negative)." },
    },
    required: ["date", "days"],
  },
  run(input, ctx) { /* the body below */ },
};
```

The description says what it returns — the adapter reads descriptions, not source. The `required` list is exhaustive; optional parameters are the first place silent defaults become silent surprises.

**Validate the semantic edges the schema cannot.** `typeof input.days === "number"` passes for `NaN` — the gate checks *type*, the tool checks *value*. The body rejects non-finite and non-integer offsets, and invalid calendar dates (`2026-02-30`) explicitly:

```typescript
run(input) {
  const date = String(input.date);
  const days = input.days as number;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return { ok: false, output: "ERROR: date must be YYYY-MM-DD" };
  }
  if (!Number.isFinite(days) || !Number.isInteger(days)) {
    return { ok: false, output: "ERROR: days must be a finite integer" };
  }
  const parsed = new Date(date + "T00:00:00Z");
  if (Number.isNaN(parsed.getTime())) {
    return { ok: false, output: "ERROR: date is not a valid calendar date" };
  }
  parsed.setUTCDate(parsed.getUTCDate() + days);
  return { ok: true,
    output: `DATE RESULT: ${parsed.toISOString().slice(0, 10)}`,
    data: { iso: parsed.toISOString() } };
}
```

**The output obeys the protocol.** Success speaks `DATE RESULT:` — a new namespaced prefix the adapter's composer can cite. Failure speaks `ERROR:` with the offending parameter named, joining the routing protocol of Section 4.4. Note also what the tool does *not* do: no filesystem access, no clock reads for "today" (a nondeterministic tool is a test breaker — the date to offset from is *always passed in*), no network. Purity is the tool's superpower: it is testable, replayable, and safe to expose to any brain.

**Register it, test it, then — and only then — allowlist it.** Three changes, three files, one discipline: `registerBuiltinTools` gains the registration; `tools.test.ts` gains the validation-gate enumeration (missing `date`, `days: "12"`, `days: NaN`, a valid call with its exact output string); the *policy* gains `dateMath` only after the tests pass, as a reviewed one-line diff. The registration-to-allowlist gap is where "I built it" becomes "the agent may use it" — a gap every reviewer should be able to see in a diff.

The workbook's answer key walks this tool line by line; its stretch goal asks you to make the tool's error messages bilingual and discover which test breaks first (the exact-string one — because errors are API).
