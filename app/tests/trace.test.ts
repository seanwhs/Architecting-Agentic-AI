// Trace tests. License: MIT.
import { describe, expect, it } from "vitest";
import { InMemoryTrace } from "../src/core/events.js";

describe("InMemoryTrace", () => {
  it("assigns monotonic sequence numbers", () => {
    const t = new InMemoryTrace();
    t.append("perceive", "perception", "a");
    t.append("plan", "plan", "b");
    expect(t.events.map((e) => e.seq)).toEqual([0, 1]);
    expect(t.events[0].phase).toBe("perceive");
  });

  it("filters by label prefix", () => {
    const t = new InMemoryTrace();
    t.append("act", "guardrail:blocked", "x");
    t.append("act", "tool:calculator", "y");
    expect(t.byLabel("guardrail")).toHaveLength(1);
    expect(t.byLabel("tool")).toHaveLength(1);
  });

  it("clears and restarts sequence numbers", () => {
    const t = new InMemoryTrace();
    t.append("act", "tool", "x");
    t.clear();
    t.append("reflect", "summary", "y");
    expect(t.events[0].seq).toBe(0);
  });
});
