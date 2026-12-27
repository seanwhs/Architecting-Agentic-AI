# Part 3 — Tools: The Agent's Hands and the Validation Gate

> **Status:** Completed: Parts 0–2 | **Active:** Part 3 — Tools & Registry | **Next:** Part 4 — The Deterministic Brain
>
> **Prerequisites badge:** Parts 1–2 files on disk · non-blocking

**The Target:** a `ToolRegistry` that refuses duplicates, four built-in tools (calculator, text stats, knowledge search, CSV summary), and an `executeTool` gate that validates every call against the tool's declared schema — all covered by 17 tests.

## The Concept

**What.** A **tool** is a typed function the agent may call, with a name, a one-line description, a parameter schema, and a `run` implementation. The **registry** is the name-keyed directory of tools. The **gate** (`executeTool`) is the only sanctioned path from a decision to an execution.

**Why.** Tools are where agents earn their keep — and where they detonate. An LLM that "calls" a calculator can pass `values: ["five"]`; a naive runtime stringifies the error and the agent confidently reports garbage. The gate exists because *the model is a suggestion machine, not an authority*: every parameter is validated against the schema, unknown tools are rejected with a message the agent can react to, and malformed input becomes a clean, typed `ERROR:` observation instead of an exception that kills the loop.

**When.** Any time the agent must affect anything — compute, fetch, write, send. If a capability does not exist as a tool, the agent must not have it; that is a feature of the architecture, not a limitation.

**How.** Validation is a pure function of `(input, parameters)`; execution is the tool's `run` under an injected `ToolContext`. Registry duplicates throw instead of overwriting — silent overwrite is how an agent ends up calling the wrong implementation of "search" after a teammate's refactor.

## The Implementation

From `app/src/tools/builtin.ts` (registry + gate):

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
  registry: ToolRegistry,
  name: string,
  input: Record<string, unknown>,
  ctx: ToolContext,
): ToolResult {
  const tool = registry.get(name);
  if (!tool) return { ok: false, output: `ERROR: unknown tool '${name}'` };
  const problem = validate(input, tool.parameters);
  if (problem) return { ok: false, output: `ERROR: ${problem}` };
  return tool.run(input, ctx);
}
```

Four built-in tools ship in the same file. The **calculator** does sum/average over a `number[]` with explicit rejection of non-finite values (no `eval`, ever — teaching runtimes that accept expression strings inherit a code-injection surface for free). The **text stats** tool counts words/sentences/characters. The **knowledge search** tool queries an offline four-entry knowledge base and, critically, *refuses to invent facts* when nothing matches — its no-match message is `"Report the gap; do not invent facts."`, which the adapter's composer honors. The **CSV summary** totals a named numeric column and reports the exact row of any non-numeric cell. Each tool's full listing is in `app/src/tools/builtin.ts`; the knowledge base is `KNOWLEDGE_BASE` at the top — replace its four records with your domain's runbooks and the whole security lab in Part 6 works unchanged.

Note the error-message discipline: every failure string starts with `ERROR:` and names the offending parameter or row. The adapter's decision rules (Part 4) branch on exactly that prefix — error handling as a *protocol*, not an afterthought.

## The Verification

```bash
cd app && npx vitest run tests/tools.test.ts
```

Expected: `Test Files 1 passed · Tests 17 passed`. Among them:

```typescript
executeTool(reg, "calculator", { op: 42, values: [1] }, ctx())
// -> { ok: false, output: "ERROR: parameter 'op' must be string, got number" }
```

**Pitfall trap (workbook Lab 3.3):** register a second tool named `calculator` using `Map.set` directly; run the invoice scenario; observe the silent swap. The registry's throw-on-duplicate is the guardrail you only miss once it is gone.

Concepts you now own: **tool schema**, **validation gate**, **error protocol**, **registry immutability discipline**. Next: the brain that decides which tool to call, and why it is deterministic on purpose.
