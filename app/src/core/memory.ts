// AgentLab Console - working memory (rolling context window simulation).
// License: MIT. Part of the "Architecting Agentic AI" reference application.

import type { Memory, MemoryTurn } from "./types.js";

/**
 * Bounded first-in-first-out transcript. Real agent runtimes trim context the
 * same way: when the window is full, the oldest turns fall out. Keeping this
 * tiny and deterministic makes context-engineering behavior testable without
 * a real model.
 */
export class WorkingMemory implements Memory {
  turns: MemoryTurn[] = [];
  constructor(private readonly maxTurns = 24) {}

  append(role: MemoryTurn["role"], content: string): void {
    this.turns.push({ role, content });
    if (this.turns.length > this.maxTurns) {
      // Keep the most recent window; the goal is re-pinned by the agent loop
      // each turn, so dropping the oldest observation is safe for demos.
      this.turns = this.turns.slice(this.turns.length - this.maxTurns);
    }
  }

  transcript(): string {
    return this.turns
      .map((t) => `${t.role.toUpperCase()}: ${t.content}`)
      .join("\n");
  }

  clear(): void {
    this.turns = [];
  }
}
