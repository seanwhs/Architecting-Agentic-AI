# Part 0 — Introduction: What You Are Building and Why

> **Status:** Completed | **Active:** Part 0 — Introduction & Setup | **Next:** Part 1 — The Agentic Leap
>
> **Prerequisites badge:** `git` and `node` installed · non-blocking (you can read every part without them)

Welcome to the **Architecting Agentic AI** tutorial series. Over ten parts you will design, build, test, harden, and ship a complete agentic AI system: the **AgentLab Console**, a goal-driven agent runtime written in TypeScript that runs entirely in the browser with **zero API keys and zero network calls**. By Part 9 you will have embedded it into a React 19 + Three.js learning portal and deployed the whole thing to GitHub Pages.

This series is the practical spine of a larger learning ecosystem: a full-length main book, a companion workbook with labs and answer keys, a trainer and student guide, and an interactive portal. Every code listing in this series exists verbatim in the `app/` folder of the repository — there are no snippets that "should work"; they all work, because automated tests execute them on every commit.

## Who this is for

Working engineers and technical leaders who have used AI tools (chat assistants, copilots, prompt libraries) and now need to turn that experience into **systems that act**: agents that take a goal, make a plan, call tools, reflect on results, and stop safely. If you can read TypeScript at a basic level — functions, interfaces, classes, `async` — you are ready. If you cannot yet, Part 1 explains every type as it appears.

## The series contract

Every part follows the same four-beat structure. Watch for these headings; they are your anchors when you get lost:

1. **The Target** — the concrete artifact you will have by the end of the part. Not "you will learn about X" but "you will hold a working X."
2. **The Concept** — the *Four-Question Framework*: **What** is it, **Why** does it exist (what breaks without it), **When** do you reach for it, and **How** does it work under the hood.
3. **The Implementation** — complete, runnable code. If a file was built in an earlier part, we reference it; we never re-print unchanged code.
4. **The Verification** — commands to run and their exact expected output, so you can prove to yourself that the target is met.

Each part also carries a **status banner** at the top (like the one above this paragraph) and a **non-blocking prerequisite badge**: a checklist of what is nice to have ready, marked explicitly as *non-blocking* because every part remains readable without it.

## What makes this series unusual: determinism on purpose

Most agent tutorials hand you a key to a hosted language model and cross their fingers. That teaches you nothing about the *engineering* of agents, because you cannot test what you cannot reproduce. We invert the approach: the "brain" of our agent is a **`DeterministicAdapter`** — a rule-based implementation of the exact same contract a real LLM client would satisfy. The result:

- Every demo runs offline, in any browser, forever.
- Every test passes today, tomorrow, and in CI, with no flaky network calls.
- When you swap in a real model (Part 4 shows the seam), the *rest of the system does not change* — which is the entire point of the architecture.

The trade-off is honest and stated once here: a rule-based brain is not intelligent in the way a language model is. It cannot paraphrase or improvise. It is a scaffold that teaches you where intelligence must be *contained* by engineering: planning boundaries, tool validation, guardrails, and evaluation. Those disciplines transfer unchanged when you plug in a real model.

## Repository layout

```text
architecting-agentic-ai/
├── app/           # the AgentLab Console (this series builds it, tests it, ships it)
├── website/       # React 19 + TypeScript + Three.js portal (Part 9)
├── books/         # main book + companion workbook (Draft Edition)
├── training/      # slide deck, trainer guide, student guide
├── tutorials/     # this series
└── scripts/       # audit tooling (FOSS, artifacts, schemas)
```

## Setup

**The Target:** a cloned repository with dependencies installed and a green test run.

**Verification — run these three commands from the repo root:**

```bash
cd app
npm ci
npm test
```

Expected output ends with:

```text
Test Files  8 passed (8)
     Tests  79 passed (79)
```

If you see those two lines, every piece of the system works on your machine right now — planner, tools, guardrails, memory, multi-agent team, and the poisoned-document integration lab. That green wall of tests is the baseline we protect for the next nine parts: no code change is "done" until the wall stays green.

**Also useful, not blocking:**

```bash
npm run typecheck   # tsc --noEmit: zero errors
npm run dev         # opens the console UI at http://localhost:5173
```

## How to work through the series

Read Parts 1–2 on a commute; they are pure concept plus small modules. Type Parts 3–6 yourself, even though the repository has the finished files — the fingers remember what the eyes skim. Run the labs in Part 6 twice, once with guardrails on and once off, and notice how differently you *feel* about the same agent. Then Part 7 (multi-agent), Part 8 (testing strategy), and Part 9 (deploy) are integration work. Budget roughly two focused evenings per part; the companion workbook maps them to a six-week schedule.

Start Part 1 when ready. The agent is waiting.
