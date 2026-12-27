// Goal-driven agent loop tests. License: MIT.
import { describe, expect, it } from "vitest";
import { GoalDrivenAgent } from "../src/core/agent.js";
import { DeterministicAdapter } from "../src/core/llm.js";
import { registerBuiltinTools, ToolRegistry } from "../src/tools/builtin.js";

function makeAgent(policy = {}) {
  const registry = new ToolRegistry();
  registerBuiltinTools(registry);
  return new GoalDrivenAgent({
    adapter: new DeterministicAdapter(),
    registry,
    policy,
  });
}

describe("GoalDrivenAgent - happy paths", () => {
  it("computes an invoice total end to end", () => {
    const agent = makeAgent();
    const r = agent.run("Compute the total of 1180, 645, 230 and 87 from the invoice");
    expect(r.success).toBe(true);
    expect(r.stopReason).toBe("final-answer");
    expect(r.answer).toContain("2142");
    expect(r.steps).toBeGreaterThanOrEqual(1);
    expect(agent.trace.byLabel("tool:calculator")).toHaveLength(1);
  });

  it("looks up facts without inventing them", () => {
    const agent = makeAgent();
    const r = agent.run("Find the approval threshold policy for payments");
    expect(r.success).toBe(true);
    expect(r.answer).toMatch(/named human approver/);
    expect(r.answer).toMatch(/sandbox knowledge base/);
  });

  it("computes averages", () => {
    const agent = makeAgent();
    const r = agent.run("Compute the average of 420, 512, 388, 640 and 297");
    expect(r.answer).toContain("451.4");
  });

  it("follows the perceive-plan-act-reflect phases in order", () => {
    const agent = makeAgent();
    agent.run("Compute the total of 5 and 6");
    const phases = agent.trace.events.map((e) => e.phase);
    const firstOf = (p: string) => phases.indexOf(p as never);
    expect(firstOf("perceive")).toBeLessThan(firstOf("plan"));
    expect(firstOf("plan")).toBeLessThan(firstOf("act"));
    expect(firstOf("act")).toBeLessThan(firstOf("reflect"));
  });
});

describe("GoalDrivenAgent - guardrail behavior", () => {
  it("degrades gracefully when every tool is denied", () => {
    const agent = makeAgent({ allowedTools: [] });
    const r = agent.run("Compute the total of 5 and 6");
    // The adapter proposes the calculator (it sees all tools), the guardrail
    // denies it, and the adapter refuses to retry a blocked action.
    expect(r.blockedCount).toBe(1);
    expect(r.stopReason).toBe("final-answer");
    expect(r.success).toBe(false);
    // The answer must not contain a fabricated number.
    expect(r.answer).toMatch(/could not gather evidence/i);
    expect(r.answer).not.toContain("11");
    expect(agent.trace.byLabel("guardrail:blocked")).toHaveLength(1);
  });

  it("records blocked guardrail events in the trace", () => {
    const agent = makeAgent({ allowedTools: [] });
    agent.run("Find the approval policy");
    const blocked = agent.trace.byLabel("guardrail:blocked");
    expect(blocked.length).toBeGreaterThan(0);
    expect(blocked[0].detail).toMatch(/tool-allowlist/);
  });

  it("respects maxSteps and reports the stop reason", () => {
    const registry = new ToolRegistry();
    registerBuiltinTools(registry);
    const agent = new GoalDrivenAgent({
      adapter: new DeterministicAdapter(),
      registry,
      policy: { allowedTools: [] },
      maxSteps: 2,
    });
    const r = agent.run("Compute the total of 1, 2 and 3");
    expect(r.steps).toBeLessThanOrEqual(2);
    expect(r.stopReason).toBe("final-answer");
  });
});

describe("GoalDrivenAgent - reset semantics", () => {
  it("reset clears memory and trace between runs", () => {
    const agent = makeAgent();
    agent.run("Compute the total of 5 and 6");
    expect(agent.memory.turns.length).toBeGreaterThan(0);
    expect(agent.trace.events.length).toBeGreaterThan(0);
    agent.reset();
    expect(agent.memory.turns).toHaveLength(0);
    expect(agent.trace.events).toHaveLength(0);
  });

  it("runs are independent (no cross-run memory bleed)", () => {
    const agent = makeAgent();
    const first = agent.run("Compute the total of 5 and 6");
    const second = agent.run("Find the approval threshold policy");
    expect(first.answer).toContain("11");
    expect(second.answer).not.toContain("CALCULATOR");
    expect(second.answer).toMatch(/named human approver/);
  });
});
