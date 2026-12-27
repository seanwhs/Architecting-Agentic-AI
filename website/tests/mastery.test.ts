import { describe, it, expect, beforeEach } from "vitest";
import {
  emptyState, loadMastery, saveMastery, markVisited, markLab, recordSelfCheck,
  resetMastery, exportMastery, importMastery, masteryScore,
} from "../src/lib/mastery";

describe("Mastery tracker store", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("marks first visit only", () => {
    let s = loadMastery();
    s = markVisited(s, "/reader");
    const firstTs = s.visited["/reader"];
    expect(firstTs).toBeDefined();
    s = markVisited(s, "/reader");
    expect(s.visited["/reader"]).toBe(firstTs); // unchanged
  });

  it("records labs and self-checks with attempts", () => {
    let s = emptyState();
    s = markLab(s, "L4.1");
    s = recordSelfCheck(s, "q01", true);
    s = recordSelfCheck(s, "q01", false);
    expect(s.labsCompleted["L4.1"]).toBeDefined();
    expect(s.selfCheck["q01"].attempt).toBe(2);
    expect(s.selfCheck["q01"].correct).toBe(false);
    const score = masteryScore(s);
    expect(score.total).toBe(1);
    expect(score.correct).toBe(0);
    expect(score.pct).toBe(0);
  });

  it("round-trips through export/import as a union merge", () => {
    let a = emptyState();
    a = markVisited(a, "/reader");
    a = recordSelfCheck(a, "q02", true);
    let b = emptyState();
    b = markLab(b, "L9.3");
    const merged = importMastery(b, exportMastery(a));
    expect(merged.visited["/reader"]).toBeDefined();
    expect(merged.labsCompleted["L9.3"]).toBeDefined();
    expect(merged.selfCheck["q02"].correct).toBe(true);
  });

  it("rejects invalid import payloads with a clear error", () => {
    const s = emptyState();
    expect(() => importMastery(s, "not json")).toThrow();
    expect(() => importMastery(s, JSON.stringify({ version: 9 }))).toThrow(/Invalid mastery file/);
  });

  it("reset clears storage and returns an empty state", () => {
    let s = emptyState();
    s = markVisited(s, "/simulator");
    saveMastery(s);
    expect(localStorage.getItem("agentic-mastery-v1")).not.toBeNull();
    const fresh = resetMastery();
    expect(Object.keys(fresh.visited)).toHaveLength(0);
    expect(localStorage.getItem("agentic-mastery-v1")).toBeNull();
  });

  it("survives corrupted localStorage gracefully", () => {
    localStorage.setItem("agentic-mastery-v1", "{oops");
    expect(loadMastery()).toEqual(emptyState());
  });
});
