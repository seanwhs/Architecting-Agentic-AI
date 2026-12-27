import { defineConfig, devices } from "@playwright/test";

// E2E smoke: run against the production-shaped build.
//   VITE_BASE=/architecting-agentic-ai/ npm run build && npx serve dist -s
// then: npx playwright test  (BASE_URL=http://localhost:3000/architecting-agentic-ai/)
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  fullyParallel: true,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? "line" : "list",
  use: {
    baseURL: process.env.BASE_URL ?? "http://localhost:3000/architecting-agentic-ai",
    trace: "on-first-retry",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
  ],
});
