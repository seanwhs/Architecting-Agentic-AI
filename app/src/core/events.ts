// AgentLab Console - trace/event plumbing.
// License: MIT. Part of the "Architecting Agentic AI" reference application.

import type { AgentPhase, Trace, TraceEvent } from "./types.js";

/** Observable trace of everything the agent did. The console renders it and
 *  tests assert on it, which is why every phase boundary appends an event. */
export class InMemoryTrace implements Trace {
  events: TraceEvent[] = [];
  private nextSeq = 0;

  append(phase: AgentPhase, label: string, detail: string): void {
    this.events.push({
      seq: this.nextSeq++,
      phase,
      label,
      detail,
      timestamp: Date.now(),
    });
  }

  byLabel(prefix: string): TraceEvent[] {
    return this.events.filter((e) => e.label.startsWith(prefix));
  }

  clear(): void {
    this.events = [];
    this.nextSeq = 0;
  }
}
