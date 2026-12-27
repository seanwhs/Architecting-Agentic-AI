// Tool registry and built-in tools tests. License: MIT.
import { describe, expect, it } from "vitest";
import {
  KNOWLEDGE_BASE,
  calculatorTool,
  csvSummaryTool,
  executeTool,
  knowledgeSearchTool,
  registerBuiltinTools,
  textStatsTool,
  ToolRegistry,
} from "../src/tools/builtin.js";
import { InMemoryTrace } from "../src/core/events.js";
import { WorkingMemory } from "../src/core/memory.js";

function ctx() {
  return { memory: new WorkingMemory(), trace: new InMemoryTrace() };
}

describe("ToolRegistry", () => {
  it("registers and retrieves tools", () => {
    const reg = new ToolRegistry();
    registerBuiltinTools(reg);
    expect(reg.names()).toEqual(["calculator", "csvSummary", "knowledgeSearch", "textStats"]);
    expect(reg.get("calculator")?.name).toBe("calculator");
  });

  it("rejects duplicate registration instead of overwriting silently", () => {
    const reg = new ToolRegistry();
    reg.register(calculatorTool);
    expect(() => reg.register(calculatorTool)).toThrow(/already registered/);
  });

  it("returns undefined for unknown tools", () => {
    const reg = new ToolRegistry();
    expect(reg.get("nope")).toBeUndefined();
  });
});

describe("calculatorTool", () => {
  it("sums numbers", () => {
    const r = calculatorTool.run({ op: "sum", values: [1180, 645, 230, 87] }, ctx());
    expect(r.ok).toBe(true);
    expect(r.output).toBe("CALCULATOR RESULT: 2142");
  });

  it("averages numbers", () => {
    const r = calculatorTool.run({ op: "average", values: [420, 512, 388, 640, 297] }, ctx());
    expect(r.ok).toBe(true);
    expect(r.output).toBe("CALCULATOR RESULT: 451.4");
  });

  it("rejects unknown operations", () => {
    const r = calculatorTool.run({ op: "sqrt", values: [9] }, ctx());
    expect(r.ok).toBe(false);
    expect(r.output).toMatch(/op must be/);
  });

  it("rejects empty and non-finite values", () => {
    expect(calculatorTool.run({ op: "sum", values: [] }, ctx()).ok).toBe(false);
    expect(calculatorTool.run({ op: "sum", values: [Number.NaN] }, ctx()).ok).toBe(false);
  });
});

describe("textStatsTool", () => {
  it("counts words, sentences, characters", () => {
    const r = textStatsTool.run({ text: "Agents act. They plan, they reflect." }, ctx());
    expect(r.ok).toBe(true);
    expect(r.output).toContain("6 words");
    expect(r.output).toContain("2 sentences");
  });

  it("rejects empty text", () => {
    expect(textStatsTool.run({ text: "   " }, ctx()).ok).toBe(false);
  });
});

describe("knowledgeSearchTool", () => {
  it("finds the escalation policy by keywords", () => {
    const r = knowledgeSearchTool.run({ query: "approval threshold policy payments" }, ctx());
    expect(r.ok).toBe(true);
    expect(r.output).toContain("kb-002");
    expect(r.output).toContain("named human approver");
  });

  it("refuses to invent facts when nothing matches", () => {
    const r = knowledgeSearchTool.run({ query: "zebra xylophone wildebeest parade" }, ctx());
    expect(r.ok).toBe(true);
    expect(r.output).toMatch(/no matching entry/);
    expect(r.output).toMatch(/do not invent facts/i);
  });

  it("knowledge base is non-empty and each entry is citable", () => {
    expect(KNOWLEDGE_BASE.length).toBeGreaterThanOrEqual(4);
    for (const doc of KNOWLEDGE_BASE) {
      expect(doc.id).toMatch(/^kb-\d{3}$/);
      expect(doc.body.length).toBeGreaterThan(40);
    }
  });
});

describe("csvSummaryTool", () => {
  const csv = "invoice,amount\nINV-1,1180\nINV-2,645\nINV-3,230\nINV-4,87";

  it("totals a numeric column", () => {
    const r = csvSummaryTool.run({ csv, column: "amount" }, ctx());
    expect(r.ok).toBe(true);
    expect(r.output).toContain("4 data rows");
    expect(r.output).toContain("total amount = 2142");
  });

  it("reports missing columns clearly", () => {
    const r = csvSummaryTool.run({ csv, column: "vat" }, ctx());
    expect(r.ok).toBe(false);
    expect(r.output).toMatch(/column 'vat' not in header/);
  });

  it("rejects non-numeric cells with the row number", () => {
    const r = csvSummaryTool.run({ csv: "a,b\n1,2\n3,zz", column: "b" }, ctx());
    expect(r.ok).toBe(false);
    expect(r.output).toMatch(/row 2 has non-numeric value 'zz'/);
  });
});

describe("executeTool validation gate", () => {
  it("rejects unknown tools", () => {
    const reg = new ToolRegistry();
    const r = executeTool(reg, "ghost", {}, ctx());
    expect(r.ok).toBe(false);
    expect(r.output).toMatch(/unknown tool/);
  });

  it("enforces required parameters", () => {
    const reg = new ToolRegistry();
    registerBuiltinTools(reg);
    const r = executeTool(reg, "calculator", { op: "sum" }, ctx());
    expect(r.ok).toBe(false);
    expect(r.output).toMatch(/missing required parameter 'values'/);
  });

  it("enforces parameter types", () => {
    const reg = new ToolRegistry();
    registerBuiltinTools(reg);
    const r = executeTool(reg, "calculator", { op: 42, values: [1] }, ctx());
    expect(r.ok).toBe(false);
    expect(r.output).toMatch(/must be string, got number/);
  });
});
