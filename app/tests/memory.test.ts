// Working memory tests. License: MIT.
import { describe, expect, it } from "vitest";
import { WorkingMemory } from "../src/core/memory.js";

describe("WorkingMemory", () => {
  it("appends turns in order", () => {
    const mem = new WorkingMemory();
    mem.append("goal", "Compute the total");
    mem.append("thought", "Use the calculator");
    expect(mem.turns.map((t) => t.role)).toEqual(["goal", "thought"]);
  });

  it("trims to the max window, dropping oldest turns first", () => {
    const mem = new WorkingMemory(3);
    for (let i = 0; i < 5; i++) mem.append("observation", `o${i}`);
    expect(mem.turns).toHaveLength(3);
    expect(mem.turns.map((t) => t.content)).toEqual(["o2", "o3", "o4"]);
  });

  it("renders a labelled transcript", () => {
    const mem = new WorkingMemory();
    mem.append("goal", "sum 1 and 2");
    mem.append("observation", "CALCULATOR RESULT: 3");
    expect(mem.transcript()).toBe("GOAL: sum 1 and 2\nOBSERVATION: CALCULATOR RESULT: 3");
  });

  it("clears completely", () => {
    const mem = new WorkingMemory();
    mem.append("thought", "x");
    mem.clear();
    expect(mem.turns).toHaveLength(0);
    expect(mem.transcript()).toBe("");
  });
});
