# Companion Workbook — How to Use It

This workbook is the hands-on half of **Architecting Agentic AI**. Every lab maps to a chapter of the main book, runs against the reference application in the repository's `app/` folder, and ends with a self-check you can grade before reading the worked solution. Labs are numbered `L.chapter.sequence`; a lab that ends with a number followed by an asterisk (`L7.2*`) is a **Pitfall Trap Lab** — it deliberately breaks something so you can watch the failure mode, then repair it. Every major phase of the course contains at least one Pitfall Trap Lab, because a guardrail you have never watched fail is a guardrail you cannot defend.

**Before Lab 1.1**, complete the environment check: clone the repository, `cd app`, `npm ci`, `npm test` — expect `Tests 79 passed (79)` and `npm run typecheck` to exit clean. If either fails, stop and fix the environment; every lab builds on that green baseline.

**The rigor paths.** Applied readers do every lab in sequence (about 45–60 minutes each). Deep-Dive readers do the labs and then read the named source files with the lab's questions in hand. Fast-path readers do the starred labs only (1.1, 4.1, 6.2, 8.2, 9.3, 14.2) and return later. All three paths end at the capstone, L15.1, which is assessed with the rubric in Part C.

**Recording your work.** Worksheet B (the golden-run record sheet) and the architecture canvas are reproduced as figures in the workbook; the portal also offers print-styled versions. A lab is *done* when its self-check passes on your machine — not when you have read its solution. Part B contains complete worked solutions; grade yourself first, honestly, then read.

**A note on the sandbox.** Every lab runs offline. The deterministic adapter needs no API keys, the knowledge base is local, and the poisoned document is a test fixture. Nothing in this workbook touches a real system, real money, or real personal data — that is by design, so the labs stay safe to fail.
