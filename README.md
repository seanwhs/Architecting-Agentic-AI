# Architecting Agentic AI — Learning Ecosystem

**From Pilot to Production.** A complete, FOSS educational ecosystem for engineering goal-driven AI systems: a full-length main book (15 chapters, 25,000+ words), a companion workbook (labs + complete worked solutions), a ten-part tutorial series, a full training kit (slide deck, trainer guide, student guide), a tested reference agent runtime, and a React 19 + Three.js learning portal — all original content, all runnable offline, labeled **Draft Edition** (complete content under review).

> **Author:** Sean Wong — Enterprise Architect, AI-Native Full-Stack Developer, ACTA-certified Technical Trainer (Singapore). He works at the intersection of agentic AI engineering and cybersecurity operations, designing secure, AI-augmented systems for high-stakes environments.

## Quick start

```bash
# Reference app (AgentLab Console): 79 tests, zero API keys
cd app && npm ci && npm test && npm run typecheck && npm run dev

# Portal (React 19 + TS + Tailwind + R3F)
cd website && npm ci && npm run lint && npm test && npm run build

# Production-shaped local verification (GitHub Pages layout)
cd website && VITE_BASE=/architecting-agentic-ai/ npm run build
VITE_BASE=/architecting-agentic-ai/ npx vite preview --port 3000
# → http://localhost:3000/architecting-agentic-ai/

# Repo audits (FOSS licenses, artifacts, hygiene, schemas, build guarantees)
npm run audit        # from repo root (Node 22+)
```

## Repository layout

```text
architecting-agentic-ai/
├── app/                  # AgentLab Console — the reference runtime (TS, no runtime deps)
│   ├── src/core/         # types, trace, memory, deterministic adapter, agent loop
│   ├── src/tools/        # registry + calculator / textStats / knowledgeSearch / csvSummary
│   ├── src/guardrails/   # two-gate policy engine (allowlist, PII, injection)
│   ├── src/agents/       # planner / worker / critic team
│   ├── tests/            # 79 vitest tests (deterministic teardown)
│   └── vite.config.ts    # classic-script (sandbox-safe) embed build
├── books/                # main-book.{docx,pdf} · companion-workbook.{docx,pdf}
├── training/             # slide-deck.{pptx,pdf} · trainer-guide · student-guide
├── tutorials/            # part-00 … part-09 (Target → Concept → Implementation → Verification)
├── website/              # React portal: reader, embedded app, 3D tower, mastery, library, downloads
│   ├── public/app/       # the built AgentLab bundle (embedded, sandboxed iframe)
│   ├── public/content/   # downloadable artifacts + figures + attributions.json
│   └── src/              # pages, UI kit (shadcn-style), lib (mastery/library/highlighter)
├── scripts/audit/        # runnable repo audits (all CI gates, locally)
└── .github/workflows/deploy-pages.yml
```

## The five build guarantees (GitHub Pages)

1. **App bundle is relative** (`./assets/...`) → mounts at any path, in any sandbox.
2. **Website base is environment-scoped** — `vite.config.ts` uses `process.env.VITE_BASE ?? "/"`; the router uses `basename={import.meta.env.BASE_URL}`.
3. **`dist/index.html` → `dist/404.html`** — the SPA router survives deep links on Pages.
4. **Embedded app is sandbox-safe** — built as a classic (IIFE) script with `crossorigin` stripped: module scripts are CORS-blocked from the opaque origin of a `sandbox="allow-scripts"` iframe.
5. **CI is the only publisher** — audits → tests → app build → website build → Pages upload.

## Licensing

Code: **MIT**. Documentation, books, decks, guides, diagrams, cartoons, and other media: **CC BY-SA 4.0** (attributed to Sean Wong). Third-party notices: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Per-asset attribution manifest: [website/public/content/attributions.json](website/public/content/attributions.json).

## Assumptions & notes (explicit)

- The Section-0 configuration placeholders in the source brief were unfilled; the topic, repo name (`architecting-agentic-ai`), stack (TypeScript 5 / Node 22, React 19, deterministic client-side adapter), licenses (MIT + CC BY-SA 4.0), and format (6-week cohort mapped to a 2-day workshop) were chosen and are documented in the books' introductions.
- All case-study data (Merlion Bank figures, cost curves) is **synthetic illustrative sample data**, marked as such wherever it appears. The uploaded reference books were used as a topical baseline only; all prose is original.
- The slide deck was generated programmatically (python-pptx) with speaker notes and lab cues; the HTML-to-PPT pipeline of the ppt skill requires an interactive questionnaire this environment does not have.
