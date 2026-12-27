// AgentLab Console - tool registry and built-in tools.
// License: MIT. Part of the "Architecting Agentic AI" reference application.

import type { Tool, ToolContext, ToolParameters, ToolResult } from "../core/types.js";

/** Name-keyed tool registry. Registering a tool with an existing name is an
 *  error: silent overwrite is how agents end up calling the wrong tool. */
export class ToolRegistry {
  private tools = new Map<string, Tool>();

  register(tool: Tool): void {
    if (this.tools.has(tool.name)) {
      throw new Error(`Tool already registered: ${tool.name}`);
    }
    this.tools.set(tool.name, tool);
  }

  get(name: string): Tool | undefined {
    return this.tools.get(name);
  }

  names(): string[] {
    return [...this.tools.keys()].sort();
  }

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

/** Generic arithmetic tool: sum or average over a values array. Uses only
 *  IEEE-754 doubles - no eval, no parser dependencies, fully deterministic. */
export interface CalculatorInput {
  op: "sum" | "average";
  values: number[];
}

export const calculatorTool: Tool = {
  name: "calculator",
  description: "Compute the sum or arithmetic mean of an array of numbers.",
  parameters: {
    type: "object",
    properties: {
      op: { type: "string", description: "Operation: 'sum' or 'average'." },
      values: { type: "array", description: "Numbers to operate on." },
    },
    required: ["op", "values"],
  },
  run(input: Record<string, unknown>): ToolResult {
    const op = input.op as CalculatorInput["op"];
    const values = input.values as number[];
    if (op !== "sum" && op !== "average") {
      return { ok: false, output: "ERROR: op must be 'sum' or 'average'" };
    }
    if (!Array.isArray(values) || values.length === 0) {
      return { ok: false, output: "ERROR: no numbers provided" };
    }
    if (values.some((v) => typeof v !== "number" || !Number.isFinite(v))) {
      return { ok: false, output: "ERROR: values must be finite numbers" };
    }
    if (op === "sum") {
      const total = values.reduce((a, b) => a + b, 0);
      return { ok: true, output: `CALCULATOR RESULT: ${total}`, data: { total } };
    }
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    return { ok: true, output: `CALCULATOR RESULT: ${mean}`, data: { mean } };
  },
};

export const textStatsTool: Tool = {
  name: "textStats",
  description: "Count words, sentences and characters in a text passage.",
  parameters: {
    type: "object",
    properties: { text: { type: "string", description: "Text to measure." } },
    required: ["text"],
  },
  run(input: Record<string, unknown>): ToolResult {
    const text = String(input.text ?? "");
    if (text.trim().length === 0) {
      return { ok: false, output: "ERROR: empty text" };
    }
    const words = text.trim().split(/\s+/).length;
    const sentences = text.split(/[.!?]+(?:\s|$)/).filter((s) => s.trim().length > 0).length;
    return {
      ok: true,
      output: `TEXT STATS: ${words} words, ${sentences} sentences, ${text.length} characters`,
      data: { words, sentences, characters: text.length },
    };
  },
};

/** Tiny offline knowledge base. In the real world this is a vector database
 *  or internal wiki; the contract (query in, cited snippet out) is identical. */
export const KNOWLEDGE_BASE: { id: string; title: string; body: string; keywords: string[] }[] = [
  {
    id: "kb-001",
    title: "Agent runbooks at Merlion Bank",
    body: "Merlion Bank's operations team maintains 14 agent runbooks. Each runbook records the goal, the tools allowed, and the human approval gate required before any payment is released.",
    keywords: ["runbook", "bank", "approval", "merlion", "payment"],
  },
  {
    id: "kb-002",
    title: "Escalation policy",
    body: "Any agent action above SGD 500 requires a named human approver. The approver sees the full tool trace before approving or rejecting.",
    keywords: ["escalation", "approver", "sgd", "policy", "threshold"],
  },
  {
    id: "kb-003",
    title: "Guardrail review cadence",
    body: "Guardrail rules are reviewed monthly. Injection-pattern rules are updated within 48 hours after any new attack pattern is reported to the security team.",
    keywords: ["guardrail", "review", "monthly", "injection", "security"],
  },
  {
    id: "kb-004",
    title: "Evaluation golden set",
    body: "The evaluation suite replays 120 recorded goal traces every night. A deployment is blocked when any golden trace regresses.",
    keywords: ["evaluation", "golden", "regression", "deployment", "nightly"],
  },
];

export const knowledgeSearchTool: Tool = {
  name: "knowledgeSearch",
  description: "Search the offline knowledge base and return the best matching snippet.",
  parameters: {
    type: "object",
    properties: { query: { type: "string", description: "Search query." } },
    required: ["query"],
  },
  run(input: Record<string, unknown>): ToolResult {
    const query = String(input.query ?? "").toLowerCase();
    if (query.trim().length === 0) {
      return { ok: false, output: "ERROR: empty query" };
    }
    const terms = query.split(/[^a-z0-9]+/).filter((t) => t.length > 2);
    let best: { score: number; doc: (typeof KNOWLEDGE_BASE)[number] } | null = null;
    for (const doc of KNOWLEDGE_BASE) {
      const hay = `${doc.title} ${doc.body} ${doc.keywords.join(" ")}`.toLowerCase();
      const score = terms.reduce((acc, t) => acc + (hay.includes(t) ? 1 : 0), 0);
      if (score > 0 && (!best || score > best.score)) best = { score, doc };
    }
    if (!best) {
      return { ok: true, output: `KNOWLEDGE RESULT: no matching entry for "${query}". Report the gap; do not invent facts.` };
    }
    return {
      ok: true,
      output: `KNOWLEDGE RESULT: [${best.doc.id}] ${best.doc.body}`,
      data: { id: best.doc.id, score: best.score },
    };
  },
};

/** Deterministic CSV summarizer: totals a chosen column. Teaches structured
 *  data handling without any file-system or network dependency. */
export const csvSummaryTool: Tool = {
  name: "csvSummary",
  description: "Summarize a CSV string: total of a numeric column and row count.",
  parameters: {
    type: "object",
    properties: {
      csv: { type: "string", description: "CSV content with a header row." },
      column: { type: "string", description: "Numeric column name to total." },
    },
    required: ["csv", "column"],
  },
  run(input: Record<string, unknown>): ToolResult {
    const csv = String(input.csv ?? "");
    const column = String(input.column ?? "");
    const lines = csv.trim().split(/\r?\n/);
    if (lines.length < 2) return { ok: false, output: "ERROR: CSV needs a header and at least one row" };
    const header = lines[0].split(",").map((h) => h.trim());
    const colIndex = header.indexOf(column);
    if (colIndex === -1) {
      return { ok: false, output: `ERROR: column '${column}' not in header [${header.join(", ")}]` };
    }
    let total = 0;
    let rows = 0;
    for (let i = 1; i < lines.length; i++) {
      const cells = lines[i].split(",");
      const raw = cells[colIndex]?.trim();
      if (raw === undefined || raw === "") continue;
      const n = Number(raw);
      if (!Number.isFinite(n)) {
        return { ok: false, output: `ERROR: row ${i} has non-numeric value '${raw}' in column '${column}'` };
      }
      total += n;
      rows++;
    }
    return {
      ok: true,
      output: `CSV SUMMARY: ${rows} data rows, total ${column} = ${total}`,
      data: { rows, total },
    };
  },
};

/** Convenience: register the standard demo toolset. */
export function registerBuiltinTools(registry: ToolRegistry): void {
  registry.register(calculatorTool);
  registry.register(textStatsTool);
  registry.register(knowledgeSearchTool);
  registry.register(csvSummaryTool);
}

/** Run a tool with parameter validation - the only sanctioned path from the
 *  agent loop into a tool. */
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
