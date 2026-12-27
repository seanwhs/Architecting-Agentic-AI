import { describe, it, expect } from "vitest";
import { allDocs, searchDocs, COLLECTION_LABELS } from "../src/lib/content";
import { highlight } from "../src/lib/highlighter";

describe("Content loader", () => {
  it("bundles all four collections", () => {
    const collections = new Set(allDocs.map((d) => d.collection));
    expect(collections.has("main-book")).toBe(true);
    expect(collections.has("companion-workbook")).toBe(true);
    expect(collections.has("tutorials")).toBe(true);
    expect(collections.has("guides")).toBe(true);
  });

  it("ships 15 main-book chapters in order", () => {
    const chapters = allDocs.filter((d) => d.collection === "main-book");
    expect(chapters.length).toBeGreaterThanOrEqual(15);
    const orders = chapters.map((c) => c.order);
    expect([...orders].sort((a, b) => a - b)).toEqual(orders);
  });

  it("ships all 10 tutorial parts", () => {
    const parts = allDocs.filter((d) => d.collection === "tutorials");
    expect(parts).toHaveLength(10);
    expect(parts[0].file).toMatch(/^part-00/);
  });

  it("the main book crosses the 25,000-word floor", () => {
    const words = allDocs
      .filter((d) => d.collection === "main-book")
      .reduce((a, d) => a + d.words, 0);
    expect(words).toBeGreaterThanOrEqual(25000);
  });

  it("searchDocs matches titles and content, snippets on hits", () => {
    const hits = searchDocs("guardrail", "all");
    expect(hits.length).toBeGreaterThan(0);
    for (const h of hits) {
      expect(
        h.title.toLowerCase().includes("guardrail") || h.content.toLowerCase().includes("guardrail"),
      ).toBe(true);
    }
    const none = searchDocs("zebra xylophone wildebeest", "all");
    expect(none).toHaveLength(0);
  });

  it("searchDocs filters by collection", () => {
    const only = searchDocs("", "companion-workbook");
    expect(only.length).toBeGreaterThan(0);
    for (const d of only) expect(d.collection).toBe("companion-workbook");
  });

  it("every collection has a label", () => {
    for (const d of allDocs) {
      expect(COLLECTION_LABELS[d.collection]).toBeDefined();
    }
  });
});

describe("Syntax highlighter", () => {
  it("highlights TypeScript keywords, strings and comments safely", () => {
    const out = highlight(
      `// comment <script>\nconst x: string = "hello";\nexport class Agent {}`,
      "ts",
    );
    expect(out).toContain('class="hl-comment"');
    expect(out).toContain('class="hl-keyword"');
    expect(out).toContain('class="hl-string"');
    expect(out).toContain('class="hl-type"');
    // escaping: raw <script> must not survive
    expect(out).not.toContain("<script>");
    expect(out).toContain("&lt;script&gt;");
  });

  it("highlights python and json", () => {
    expect(highlight("def run(): # note", "python")).toContain("hl-keyword");
    expect(highlight('{"k": 42, "b": true}', "json")).toContain("hl-key");
  });

  it("escapes plain text langauges without spans", () => {
    const out = highlight("<b>plain</b>", "text");
    expect(out).toBe("&lt;b&gt;plain&lt;/b&gt;");
  });
});
