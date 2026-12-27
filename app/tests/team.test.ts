// Multi-agent team tests. License: MIT.
import { describe, expect, it } from "vitest";
import { AgentTeam, critique, planGoal } from "../src/agents/team.js";
import { registerBuiltinTools, ToolRegistry } from "../src/tools/builtin.js";

function makeTeam(policy = {}) {
  const registry = new ToolRegistry();
  registerBuiltinTools(registry);
  return new AgentTeam(registry, policy);
}

describe("planGoal", () => {
  it("splits numeric + factual goals into compute, lookup and synthesis tasks", () => {
    const plan = planGoal("Find the approval policy and compute the total of 10 and 20");
    expect(plan).toHaveLength(3);
    expect(plan[0]).toMatch(/Compute/);
    expect(plan[1]).toMatch(/Find/);
    expect(plan[2]).toMatch(/Synthesize/);
  });

  it("always ends with a synthesis task", () => {
    const plan = planGoal("Summarize the quarter");
    expect(plan[plan.length - 1]).toMatch(/Synthesize/);
  });
});

describe("critique", () => {
  it("accepts substantive answers", () => {
    const v = critique("task", "The computed total is 2142, derived from four invoice lines via the calculator tool.");
    expect(v.accepted).toBe(true);
    expect(v.critique).toMatch(/meets criteria/);
  });

  it("rejects empty-evidence answers", () => {
    const v = critique("task", "I could not gather evidence for this goal. No tool observations were recorded.");
    expect(v.accepted).toBe(false);
    expect(v.critique).toMatch(/no evidence/);
  });

  it("rejects answers that lean on blocked actions", () => {
    const v = critique("task", "GUARDRAIL BLOCKED (tool-allowlist) and then some more padding text to pass the length gate.");
    expect(v.accepted).toBe(false);
    expect(v.critique).toMatch(/blocked actions/);
  });
});

describe("AgentTeam", () => {
  it("produces a consolidated report from accepted subtasks", () => {
    const team = makeTeam();
    const r = team.run("Compute the total of 1180, 645, 230 and 87");
    expect(r.report).toMatch(/2142/);
    expect(r.rejectedCount).toBe(0);
    expect(team.trace.byLabel("team:report")).toHaveLength(1);
  });

  it("reports factual goals via the knowledge base", () => {
    const team = makeTeam();
    const r = team.run("Find the approval threshold policy");
    expect(r.report).toMatch(/named human approver/);
  });

  it("excludes rejected subtasks instead of fabricating a report", () => {
    const team = makeTeam({ allowedTools: [] });
    const r = team.run("Compute the total of 5 and 6");
    expect(r.rejectedCount).toBeGreaterThan(0);
    expect(r.report).toMatch(/No subtask met the critic's criteria/);
    expect(r.report).not.toContain("11");
  });
});
