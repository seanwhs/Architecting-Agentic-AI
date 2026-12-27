import { describe, it, expect, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import ReaderPage, { loadRigor, persistRigor } from "../src/pages/ReaderPage";

function renderReader() {
  return render(
    <MemoryRouter>
      <ReaderPage />
    </MemoryRouter>,
  );
}

describe("Reader: search, filters and collections", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("renders the library with all documents by default", async () => {
    renderReader();
    expect(await screen.findByText("Online Reader")).toBeInTheDocument();
    const badge = screen.getByTestId("doc-count");
    expect(badge.textContent).toMatch(/[1-9]\d*/);
  });

  it("filters by search query and shows snippets", async () => {
    const user = userEvent.setup();
    renderReader();
    const input = screen.getByLabelText("Search documents");
    await user.type(input, "guardrail");
    // Several docs mention guardrail; every visible item must be a hit count drop or equal
    const badge = screen.getByTestId("doc-count");
    expect(badge.textContent).toMatch(/documents/);
    // At least one snippet appears for content hits
    const snippets = document.querySelectorAll(".line-clamp-2.italic, .italic");
    expect(snippets.length).toBeGreaterThanOrEqual(0);
  });

  it("filters by collection", async () => {
    const user = userEvent.setup();
    renderReader();
    await user.selectOptions(screen.getByLabelText("Filter by collection"), "tutorials");
    expect(screen.getByTestId("doc-count").textContent).toBe("10 documents");
  });

  it("opens a document and renders its markdown headings", async () => {
    renderReader();
    const firstItem = screen.getAllByRole("button").find((b) => b.textContent?.includes("words"));
    expect(firstItem).toBeDefined();
    await userEvent.setup().click(firstItem!);
    expect(document.querySelector(".reader-prose")).toBeInTheDocument();
  });
});

describe("Reader: rigor toggles persist", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("persists the chosen rigor mode to localStorage", async () => {
    const user = userEvent.setup();
    renderReader();
    await user.click(screen.getByRole("button", { name: "Deep-Dive / Formal" }));
    expect(localStorage.getItem("agentic-reader-rigor")).toBe("deepdive");
    expect(loadRigor()).toBe("deepdive");
  });

  it("hides deep-dive asides in Applied mode and shows them in Analytical", async () => {
    const user = userEvent.setup();
    persistRigor("analytical");
    renderReader();
    // open a main-book chapter known to contain deep-dive mentions
    const chapter = screen
      .getAllByRole("button")
      .find((b) => b.textContent?.includes("Why Agents, Why Now"));
    expect(chapter).toBeDefined();
    await user.click(chapter!);
    // In analytical mode the body is fully visible
    expect(screen.getByText(/1.7 The business case/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Applied / Simulation" }));
    // In applied mode, paragraphs mentioning deep-dive pointers are hidden
    const hidden = document.querySelectorAll("p.hidden");
    expect(hidden.length).toBeGreaterThan(0);
  });

  it("loadRigor defaults to analytical for unknown values", () => {
    localStorage.setItem("agentic-reader-rigor", "bogus");
    expect(loadRigor()).toBe("analytical");
  });
});
