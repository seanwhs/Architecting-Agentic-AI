# Website — Architecting Agentic AI Portal

React 19 + TypeScript + Vite + Tailwind CSS v4 + shadcn-style UI (Radix primitives + cva) + React Router DOM v7 + React Three Fiber (`@react-three/drei`).

## Features

- **Reader** — the full main book, workbook, tutorial series and guides bundled as strings (`import.meta.glob`, `?raw`), with full-text search + snippets, collection filters, **persisted rigor toggles** (Applied / Analytical / Deep-Dive), and a zero-dependency syntax highlighter.
- **Live demo** — the AgentLab Console embedded from `public/app/` in a `sandbox="allow-scripts"` iframe with **Reset / Sandbox State**, **View Source** (dialog with tutorial links), and **Full-screen** toggle.
- **3D control tower** — R3F scene lazy-loaded per route (never in the entry graph); error boundary renders a non-crashing fallback card with retry (never an infinite spinner).
- **Mastery tracker & quizzes** — 20 scored questions with rationales; visited routes, lab completion, self-check results in `localStorage`; JSON export/import (union merge), reset; problem bank JSON/CSV export.
- **Content library** — drag-and-drop uploader with MIME/size validation, IndexedDB persistence, manifest export/import (metadata only), safe removal.
- **Downloads** — every book/training artifact served from `public/content/`.

## Commands

```bash
npm ci                 # locked install (package-lock.json committed)
npm run dev            # dev server
npm run typecheck      # tsc --noEmit (zero errors required)
npm run lint           # eslint (zero warnings required)
npm test               # vitest: 39 unit/component tests
npm run build          # production build (copies index.html → 404.html)
npm run test:e2e       # Playwright smoke suite (6 tests)

# Production-shaped verification (matches GitHub Pages):
VITE_BASE=/architecting-agentic-ai/ npm run build
VITE_BASE=/architecting-agentic-ai/ npx vite preview --port 3000
# → http://localhost:3000/architecting-agentic-ai/

# E2E against the preview:
BASE_URL=http://localhost:3000/architecting-agentic-ai npx playwright test

# Root-base preview (the classic `serve` flow works when base is "/"):
npm run build && npx serve dist -s
```

## Notes

- `prebuild`/`pretest` sync the canonical `../tutorials/*.md` into `src/content/tutorials/` (Vite globs only inside the website root).
- Three.js is lazy-loaded; the audit script enforces that it never enters the entry chunk.
- The embedded app bundle is built with `app/`'s config (classic script + no crossorigin) so it works inside the sandboxed iframe on Pages.
