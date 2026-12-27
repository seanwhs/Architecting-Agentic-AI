# AgentLab Console — the reference application

A deterministic, client-side **goal-driven agent runtime** in dependency-free TypeScript: perceive → plan → decide → guardrail → act → observe → reflect, with a swappable `LLMAdapter` (rule-based brain by design), a validated tool registry, a two-gate guardrail engine (allowlist + truncate/redact/scan), bounded working memory, an append-only trace, and a planner/worker/critic team.

**Zero API keys. Zero network calls. 79 tests. ~1.5 s suite.**

```bash
npm ci && npm test          # 79 passed
npm run typecheck           # zero errors
npm run dev                 # console UI at http://localhost:5173
npm run build               # bundle (IIFE, classic script) → dist/ or $AGENTLAB_OUT_DIR

AGENTLAB_OUT_DIR=../website/public/app npm run build   # embed into the portal
```

## Map (aligned 1:1 with the tutorial series)

| Module | File | Tutorial | Book chapter |
| --- | --- | --- | --- |
| Contracts | `src/core/types.ts` | Part 1 | Ch 2 |
| Trace | `src/core/events.ts` | Part 2 | Ch 3 |
| Memory | `src/core/memory.ts` | Part 2 | Ch 3 |
| Tools + gate | `src/tools/builtin.ts` | Part 3 | Ch 4 |
| Adapter (brain) | `src/core/llm.ts` | Part 4 | Ch 5 |
| Loop | `src/core/agent.ts` | Part 5 | Ch 6 |
| Guardrails | `src/guardrails/policy.ts` | Part 6 | Ch 7 |
| Team | `src/agents/team.ts` | Part 7 | Ch 8 |
| Tests | `tests/` (8 files) | Part 8 | Ch 9 |
| Embed/deploy | `vite.config.ts`, `index.html` | Part 9 | Ch 10 |

## Why the brain is deterministic

A rule-based `DeterministicAdapter` implements the exact contract a hosted model would satisfy. That makes every run reproducible: tests assert exact answers and exact trace events, and the browser sandbox runs fully offline. Swap in a real model by implementing `LLMAdapter` (`decide` + `compose`) — nothing downstream changes. See tutorial Part 4 and main-book Chapter 5 for the swap procedure (serialize → call → coerce → cache-as-cassettes).

## Test suite (deterministic teardown)

Fresh instances per test via factory helpers — no shared state, no ordering effects. Layers: organs (memory/trace/adapter/tools/guardrails), loop (agent), orchestration (team), integration (poisoned knowledge base, both guardrail fates). Error strings are asserted exactly — errors are API.

MIT licensed. Part of the *Architecting Agentic AI* learning ecosystem.
