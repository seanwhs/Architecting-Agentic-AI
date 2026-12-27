# Chapter 10 Shipping: Build, Embed, Deploy

**In this chapter:** turning the runtime into a static bundle with relative paths; embedding it in the React portal behind a sandboxed iframe; the three build guarantees that make GitHub Pages work; and CI as the only publisher.

> **Key Concept — Three build guarantees:** (1) the app bundle is *relative* (`./assets/...`) so it mounts at any path; (2) the website build is *environment-scoped* (`VITE_BASE`) so it works under a repository sub-path; (3) `dist/index.html` is copied to `dist/404.html` so the SPA router survives deep links on GitHub Pages.

## 10.1 What, why, when, how

**What.** The capstone is mechanical but unforgiving: the AgentLab Console compiles to a self-contained bundle in `website/public/app/`; the portal (React 19 + TypeScript + Three.js) imports it at a route and renders it in a sandboxed iframe; CI builds both and publishes to GitHub Pages under `/architecting-agentic-ai/`.

**Why this shape.** Three constraints dictate the architecture. Project pages live at `user.github.io/repo-name/`, so every absolute `/assets/...` URL breaks — the app must be built with `base: "./"` and the site with an environment-driven base. GitHub Pages has no SPA rewrite rule, so unknown routes 404 at the server — the fix is serving a copy of `index.html` at `404.html`, handing routing back to React Router. And the embedded agent runs untrusted-adjacent code in the same browser as the portal, so it goes in an iframe with `sandbox="allow-scripts"` — no same-origin privileges, no popups — which is the browser-level version of Chapter 7's containment philosophy: the guardrail you cannot patch, you configure.

**When.** The pipeline is set up once, before the first deploy, and then never bypassed: the workflow is the *only* publisher, which is what makes "it works on my machine" unable to become "it broke production".

**How.** Three builds and one workflow.

## 10.2 Build one: the app bundle

```typescript
// app/vite.config.ts
export default defineConfig({
  base: "./",
  build: {
    outDir: process.env.AGENTLAB_OUT_DIR ?? "dist",
    emptyOutDir: true, target: "es2022", assetsDir: "assets",
    rollupOptions: { output: {
      entryFileNames: "assets/[name].js",
      chunkFileNames: "assets/[name].js",
      assetFileNames: "assets/[name][extname]",
    } },
  },
});
```

`AGENTLAB_OUT_DIR` lets the pipeline emit the bundle *directly* into the portal's public directory — the app never ships a dist that the site forgets to copy. Deterministic asset names (`index.js`, not `index-Bx9fQ.js`) keep the embedded bundle predictable for the sandboxed iframe and for the artifact audits of Chapter 12. Verification is one grep: `./assets/index.js` in the emitted `index.html` proves relativity.

## 10.3 Build two: the website

```typescript
// website/vite.config.ts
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

The router takes the same base — `<BrowserRouter basename={import.meta.env.BASE_URL}>` — so route matching works under the repository prefix. Local verification mirrors production exactly: `VITE_BASE=/architecting-agentic-ai/ npm run build && npx serve dist -s`, then walk the deep links that would break on Pages: `/reader`, `/quiz`, `/live-demo`.

## 10.4 Build three: the workflow as publisher

```yaml
# .github/workflows/deploy-pages.yml (abridged)
jobs:
  build:
    steps:
      - run: cd app && npm ci && npm test && npm run typecheck
      - run: cd app && npm run build
        env: { AGENTLAB_OUT_DIR: ../website/public/app }
      - run: cd website && npm ci && npm run lint && npm test && npm run build
        env: { VITE_BASE: /${{ github.event.repository.name }}/ }
      - uses: actions/upload-pages-artifact@v3
        with: { path: website/dist }
```

Tests run *before* builds; builds run *before* upload; a red step blocks the deploy. The master gate list — FOSS and license audit, artifact hygiene, TypeScript and lint, tests, build and bundle budget, runtime smoke — is Chapter 12's subject; the workflow here is the chassis those gates bolt into.

## 10.5 The embed: sandbox, controls, honesty

The portal's live-demo page renders the bundle in an iframe (`src="/app/index.html"`, `sandbox="allow-scripts"`, `title` set for screen readers) wrapped in a toolbar with four controls, each tied to a book concept:

- **Reset / Sandbox State** — reloads the iframe; the runtime's fresh-instance constructor discipline (Chapter 6, invariant 5) makes every reload a pristine run.
- **View Source / Open Tutorial Step** — deep-links to the tutorial part that built the visible feature; the embed is a teaching artifact, not a black box.
- **Full-screen toggle** — for projector use in the training days.
- **Offline banner** — the app itself listens to `navigator.onLine` and shows *"Running in client-side sandbox mode"* when offline. The banner is honest advertising: the deterministic adapter needs no network, so every feature works in airplane mode.

{{fig:cartoon-agent-room.png|Cartoon A: An agent is a loop with hands, not a bigger prompt. The embed exists so that every reader can watch the loop run.}}

## 10.6 The smoke checklist

The E2E suite (`website/tests/e2e/smoke.spec.ts`) walks the deployed shape and asserts zero console errors: reader pages render; the quiz scores; mastery export downloads; the uploader round-trips a file through IndexedDB; the 3D scene mounts and its fallback card shows when WebGL is unavailable (never an infinite spinner); the embed boots and Reset restores pristine state. Run it locally against the built site before every release; let CI run it after every push. The same list, printed, is the trainer's pre-flight checklist on workshop mornings.

> **Key Concept — Local equals deployed:** if your local verification command differs from the CI command by more than a variable, you are testing a different product. `VITE_BASE=/RepoName/` locally is not pedantry; it is the difference that eats deep links.

## Chapter checklist

You should be able to: name the three build guarantees and the failure each prevents; explain why the iframe is sandboxed; list the four embed controls and the concept each embodies; and reproduce the local production-shaped verification. Workbook Lab 10.1 ships the whole pipeline; the trainer guide maps it to a 45-minute demo block.

## 10.7 Bundle budgets and the performance floor

The reference bundle ships in 23 KB of JavaScript and 2.7 KB of CSS (measured on the reference build; yours will differ, which is the point of budgeting). The budget discipline is the same one `maxSteps` taught in Chapter 6: pick numbers, enforce them in CI, and let a red pipeline block a bloated release. The portal's audit script enforces three budgets: the embedded app bundle under 50 KB gzipped; the portal's initial route under 300 KB gzipped with the 3D scene lazy-loaded per route; and zero synchronous imports of Three.js outside the scene chunk. The third budget is the interesting one — a single eager `import * as THREE from "three"` anywhere in the portal's entry graph quietly doubles the initial payload, and no lint rule catches it, so the audit script walks the built chunk graph instead.

The runtime side has its own floor, enforced by its own tests: the full 79-test suite must complete in under five seconds on CI hardware, because a suite that takes minutes trains the team to skip it. The suite's speed is not an accident — deterministic adapters mean no sleeps, fresh instances mean no cleanup waits — and it is load-bearing for the *review* experience: a refactor that keeps the wall green in seconds gets verified in the pull request, not after the coffee.

Finally, the embed's honest banner earns its performance keep: the sandbox app makes zero network calls, so its first paint is not gated on any provider, and the offline case is not a degraded mode but the *normal* mode of the artifact. Performance work that begins from "what if the network dies?" tends to end at architectures that never needed the network — which is a design principle wearing a budget hat.
