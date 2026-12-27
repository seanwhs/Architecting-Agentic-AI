// Deterministic adapter (perception + planning + decisions) tests. License: MIT.
import { describe, expect, it } from "vitest";
import {
  DeterministicAdapter,
  arithmeticInput,
  draftPlan,
  perceive,
  stripQueryWords,
} from "../src/core/llm.js";
import { WorkingMemory } from "../src/core/memory.js";
import { registerBuiltinTools, ToolRegistry } from "../src/tools/builtin.js";

describe("perceive", () => {
  it("flags compute intents", () => {
    const p = perceive("Compute the total of 10, 20 and 30");
    expect(p.wantsCompute).toBe(true);
    expect(p.wantsSearch).toBe(false);
    expect(p.numbers).toEqual([10, 20, 30]);
  });

  it("flags search intents", () => {
    const p = perceive("Find the approval threshold policy");
    expect(p.wantsSearch).toBe(true);
    expect(p.wantsCompute).toBe(false);
  });

  it("flags drafting intents and extracts numbers", () => {
    const p = perceive("Summarize this draft for the board");
    expect(p.wantsDraft).toBe(true);
    expect(p.numbers).toEqual([]);
  });
});

describe("draftPlan", () => {
  it("plans compute then compose for arithmetic goals", () => {
    const steps = draftPlan(perceive("Compute the average of 4 and 8"));
    expect(steps[0].tool).toBe("calculator");
    expect(steps[steps.length - 1].description).toMatch(/Compose/);
  });

  it("always ends with a compose step", () => {
    const steps = draftPlan(perceive("Write a haiku"));
    expect(steps.some((s) => s.tool === undefined)).toBe(true);
  });
});

describe("arithmeticInput", () => {
  it("maps sum intents", () => {
    expect(arithmeticInput(perceive("Sum 1, 2 and 3"))).toEqual({ op: "sum", values: [1, 2, 3] });
  });
  it("maps average intents", () => {
    expect(arithmeticInput(perceive("Compute the average of 4 and 8"))).toEqual({
      op: "average",
      values: [4, 8],
    });
  });
  it("returns undefined without numbers", () => {
    expect(arithmeticInput(perceive("Find the policy"))).toBeUndefined();
  });
});

describe("stripQueryWords", () => {
  it("removes command verbs", () => {
    expect(stripQueryWords("Find the escalation policy")).toBe("the escalation policy");
  });
  it("falls back to the raw goal when nothing remains", () => {
    expect(stripQueryWords("Find")).toBe("Find");
  });
});

describe("DeterministicAdapter decisions", () => {
  const adapter = new DeterministicAdapter();

  function request(goal: string, observation: string | null, stepsTaken = 0, maxSteps = 8) {
    const mem = new WorkingMemory();
    if (observation) mem.append("observation", observation);
    const registry = new ToolRegistry();
    registerBuiltinTools(registry);
    return {
      perception: perceive(goal),
      plan: draftPlan(perceive(goal)),
      memory: mem,
      availableTools: registry.list(),
      stepsTaken,
      maxSteps,
    };
  }

  it("requests the calculator first for compute goals", () => {
    const d = adapter.decide(request("Compute the total of 10, 20 and 30", null));
    expect(d.action?.tool).toBe("calculator");
    expect(d.action?.input).toEqual({ op: "sum", values: [10, 20, 30] });
  });

  it("moves to knowledge search after a calculator result", () => {
    const d = adapter.decide(
      request("Find the approval policy and compute the total of 5 and 6", "CALCULATOR RESULT: 11"),
    );
    expect(d.action?.tool).toBe("knowledgeSearch");
  });

  it("composes a final answer when observations are complete", () => {
    const d = adapter.decide(request("Compute the total of 5 and 6", "CALCULATOR RESULT: 11"));
    expect(d.finalAnswer).toBeDefined();
    expect(d.action).toBeUndefined();
  });

  it("stops composing when the step budget is exhausted", () => {
    const d = adapter.decide(request("Compute the total of 5 and 6", null, 8, 8));
    expect(d.finalAnswer).toBeDefined();
    expect(d.thought).toMatch(/budget/i);
  });

  it("recovers from a failed calculator call by composing gracefully", () => {
    const d = adapter.decide(request("Compute the total", "ERROR: no numbers provided"));
    expect(d.finalAnswer).toBeDefined();
    expect(d.thought).toMatch(/calculator needs numbers/i);
  });

  it("compose is honest when there is no evidence", () => {
    const text = adapter.compose("Find the policy", []);
    expect(text).toMatch(/could not gather evidence/i);
  });
});
