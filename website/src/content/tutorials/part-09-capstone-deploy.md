# Part 9 — Capstone: Build, Embed, and Ship to GitHub Pages

> **Status:** Completed: Parts 0–8 | **Active:** Part 9 — Capstone | **Next:** ship it — then revisit the book's Chapter 11 for the production hardening checklist
>
> **Prerequisites badge:** a GitHub account and git push rights · non-blocking (everything builds locally without them)

**The Target:** the AgentLab Console compiled to a hashed static bundle at `website/public/app/` with relative asset paths, embedded in the React portal behind a sandboxed iframe with Reset / Source / Full-screen controls, and the whole repository deployed to GitHub Pages under `/architecting-agentic-ai/` by CI that runs every audit gate first.

## The Concept

**What.** Three build moves. (1) The **app build** emits a self-contained bundle whose `index.html` references `./assets/...` — relative, so it works at *any* mount path. (2) The **website build** is a Vite React build whose base path comes from the environment: `const base = process.env.VITE_BASE ?? "/"`, and whose `dist/index.html` is copied to `dist/404.html` so GitHub Pages serves the SPA router on deep links. (3) The **deploy workflow** chains them: audits → tests → app build → website build with `VITE_BASE: /${{ github.event.repository.name }}/` → Pages upload.

**Why.** Project pages live at `user.github.io/repo-name/`, so every absolute `/assets/...` URL breaks — the base-path discipline is not optional. The 404 copy is the SPA-router trick: GitHub Pages 404s unknown routes, and serving `index.html` there hands routing back to React Router. The iframe sandbox is the security story: the embedded agent runs with `sandbox="allow-scripts"` (no same-origin, no popups), so even a hypothetical runtime escape stays contained — the browser-level version of the guardrail philosophy from Part 6.

**When.** Once per feature branch, automatically; the workflow is the only publisher, so "it works on my machine" cannot become "it broke production".

**How.** The portal loads the embed at `/app/index.html` (copied verbatim from `website/public/app/`), wraps it in a toolbar with four controls — **Reset** (reloads the iframe, restoring pristine sandbox state), **View Source** (opens the tutorial part that built the visible feature), **Full-screen** (toggle), and a **sandbox banner** the app itself shows when `navigator.onLine` is false: *"Running in client-side sandbox mode."*

## The Implementation

`app/vite.config.ts` — relative base, deterministic asset names:

```typescript
export default defineConfig({
  base: "./",
  build: { outDir: process.env.AGENTLAB_OUT_DIR ?? "dist", emptyOutDir: true },
});
```

`website/vite.config.ts` — env-driven base plus the 404 copy:

```typescript
const base = process.env.VITE_BASE ?? "/";
export default defineConfig({
  base,
  plugins: [react(), tailwindcss(), {
    closeBundle() {
      const dist = resolve(__dirname, "dist");
      copyFileSync(resolve(dist, "index.html"), resolve(dist, "404.html"));
    },
  }],
});
```

`website/.github/workflows/deploy-pages.yml` (root `.github/workflows/`) — the chain, abridged:

```yaml
- run: npm ci && npm test                      # app: tests
- run: npm run build --workspaces=false --prefix app
      env: { AGENTLAB_OUT_DIR: ../website/public/app }
- run: npm ci && npm run lint && npm test && npm run build --prefix website
      env: { VITE_BASE: /${{ github.event.repository.name }}/ }
- uses: actions/upload-pages-artifact@v3
    with: { path: website/dist }
```

The embed component uses React Router v7's `basename={import.meta.env.BASE_URL}` at the router root, and the iframe is lazy-loaded per route with a non-crashing fallback (a "3D unavailable" card with a retry button — never an infinite spinner). Full component listings are in `website/src/pages/LiveDemoPage.tsx` and `website/src/components/SandboxFrame.tsx`.

## The Verification

```bash
# 1. app bundle lands in the portal with relative paths
cd app && AGENTLAB_OUT_DIR=../website/public/app npm run build
grep -o './assets/[a-z.]*' ../website/public/app/index.html   # ./assets/index.js, ./assets/index.css

# 2. website builds with a repo-scoped base and emits 404.html
cd ../website && VITE_BASE=/architecting-agentic-ai/ npm run build
grep -o 'architecting-agentic-ai/assets/[^"]*' dist/index.html | head -2
ls dist/404.html

# 3. local preview matches production layout
npx serve dist -s    # open http://localhost:3000/architecting-agentic-ai/ — wait: serve serves dist at root; verify routes render and /app embed boots
```

In the browser, walk the E2E checklist (automated in `website/tests/e2e/smoke.spec.ts`): reader pages render, quizzes score, mastery export downloads, uploader round-trips a file through IndexedDB, the 3D scene mounts and its fallback card shows when WebGL is unavailable, the embed boots and Reset restores pristine state — with zero console errors throughout.

**Pitfall trap (workbook Lab 9.1):** hard-code one `/assets/main.js` reference and open the deployed site — every deep link 404s its assets while the home page looks fine. Relative paths are only "obviously right" after they have bitten you once.

Concepts you now own: **relative-base embedding**, **SPA-on-Pages routing**, **sandboxed iframe containment**, **CI-as-publisher**. You have shipped the full stack: runtime, portal, books, and the discipline around them. The book's final chapter is yours: pick a domain, swap the knowledge base, and put a real adapter behind the seam — with the tests watching.
