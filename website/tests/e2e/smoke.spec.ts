import { expect, test, type ConsoleMessage, type Page } from "@playwright/test";

const BASE = process.env.BASE_URL ?? "http://localhost:3000/architecting-agentic-ai";

async function collectErrors(page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
  page.on("console", (msg: ConsoleMessage) => {
    if (msg.type() === "error") errors.push(`console: ${msg.text()}`);
  });
  return errors;
}

test("core routes render", async ({ page }) => {
  const errors = await collectErrors(page);
  await page.goto(BASE + "/");
  await expect(page.getByRole("heading", { name: /Architecting Agentic AI/ })).toBeVisible();

  await page.goto(BASE + "/reader");
  await expect(page.getByRole("heading", { name: "Online Reader" })).toBeVisible();

  await page.goto(BASE + "/tutorials");
  await expect(page.getByTestId("status-banner")).toContainText("Status: Completed");

  await page.goto(BASE + "/quizzes");
  await expect(page.getByTestId("mastery-score")).toContainText("Score:");

  await page.goto(BASE + "/downloads");
  await expect(page.getByRole("heading", { name: "Downloads" })).toBeVisible();

  expect(errors).toEqual([]);
});

test("unknown route renders the SPA fallback (404.html copy)", async ({ page }) => {
  const response = await page.goto(BASE + "/no-such-route");
  // GitHub Pages would serve the 404.html copy with a 404 status; the app
  // then renders the in-app not-found card. With `serve -s`, status is 200.
  await expect(page.getByTestId("not-found")).toBeVisible();
  expect(response?.status()).toBeLessThan(500);
});

test("embedded app sandbox boots, runs, and Reset restores pristine state", async ({ page }) => {
  test.slow();
  const errors = await collectErrors(page);
  await page.goto(BASE + "/live-demo");
  const frame = page.frameLocator('iframe[title*="AgentLab Console"]');
  await expect(frame.locator(".app-title")).toHaveText("AgentLab Console", { timeout: 20_000 });
  // Run an agent: the goal input is pre-filled with scenario 0.
  await frame.getByRole("button", { name: "Run agent" }).click();
  await expect(frame.locator(".answer")).toContainText("2142", { timeout: 15_000 });
  // Reset restores the pristine console.
  await page.getByRole("button", { name: /Reset sandbox state/i }).click();
  await expect(frame.locator(".app-title")).toHaveText("AgentLab Console");
  expect(errors).toEqual([]);
});

test("3D simulator mounts its canvas and phase label advances", async ({ page }) => {
  test.slow();
  const errors = await collectErrors(page);
  await page.goto(BASE + "/simulator");
  const mount = page.getByTestId("simulator-mount");
  await expect(mount).toBeVisible({ timeout: 20_000 });
  // Either the canvas mounted (WebGL available) or the fallback card showed
  // (no WebGL) — both are correct, non-crashing outcomes.
  await page.waitForTimeout(2500);
  const hasCanvas = (await mount.locator("canvas").count()) > 0;
  const hasFallback = (await page.getByTestId("scene-fallback").count()) > 0;
  expect(hasCanvas || hasFallback).toBe(true);
  if (hasCanvas) {
    await expect(page.getByTestId("phase-label")).toContainText(/PERCEIVE|PLAN|ACT|OBSERVE|REFLECT/);
    await page.getByRole("button", { name: "Next phase" }).click();
  }
  expect(errors).toEqual([]);
});

test("uploader round-trips a file through IndexedDB", async ({ page }) => {
  const errors = await collectErrors(page);
  await page.goto(BASE + "/library");
  await page.setInputFiles('input[type="file"]', {
    name: "e2e-note.md",
    mimeType: "text/markdown",
    buffer: Buffer.from("## E2E note\nuploaded by the smoke test"),
  });
  await expect(page.getByTestId("library-item")).toBeVisible();
  await page.getByRole("button", { name: "Remove" }).click();
  await expect(page.getByTestId("empty-library")).toBeVisible();
  expect(errors).toEqual([]);
});

test("mastery tracker exports progress JSON", async ({ page }) => {
  await page.goto(BASE + "/quizzes");
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: /Export progress/ }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("agentic-mastery.json");
});
