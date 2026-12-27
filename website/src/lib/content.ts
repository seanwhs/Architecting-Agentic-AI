// Content loader: bundles every book/tutorial markdown file as a string at
// build time (single source of truth with the docx/pdf pipeline).
export interface DocMeta {
  id: string;
  collection: "main-book" | "companion-workbook" | "tutorials" | "guides";
  title: string;
  file: string;
  content: string;
  /** Sort key within the collection. */
  order: number;
  words: number;
}

export interface DocSearchResult extends DocMeta {
  /** A short excerpt around the first query hit, or "" when no query. */
  snippet: string;
}

const mainBook = import.meta.glob("../content/books/main-book/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;
const workbook = import.meta.glob("../content/books/companion-workbook/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;
const tutorials = import.meta.glob("../content/tutorials/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;
const guides = import.meta.glob("../content/books/training-guides/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

function firstHeading(md: string, fallback: string): string {
  const m = md.match(/^#\s+(.+)$/m);
  return (m ? m[1] : fallback).trim();
}

function countWords(md: string): number {
  return md.split(/\s+/).filter(Boolean).length;
}

function build(files: Record<string, string>, collection: DocMeta["collection"]): DocMeta[] {
  return Object.entries(files)
    .map(([p, content]) => {
      const file = p.split("/").pop() ?? p;
      const stem = file.replace(/\.md$/, "");
      const numMatch = stem.match(/(\d+)/);
      return {
        id: `${collection}/${stem}`,
        collection,
        title: firstHeading(content, stem),
        file,
        content,
        order: numMatch ? parseInt(numMatch[1], 10) : 999,
        words: countWords(content),
      };
    })
    .sort((a, b) => a.order - b.order || a.file.localeCompare(b.file));
}

export const allDocs: DocMeta[] = [
  ...build(mainBook, "main-book"),
  ...build(workbook, "companion-workbook"),
  ...build(tutorials, "tutorials"),
  ...build(guides, "guides"),
];

export const COLLECTION_LABELS: Record<DocMeta["collection"], string> = {
  "main-book": "Main Book",
  "companion-workbook": "Companion Workbook",
  tutorials: "Tutorial Series",
  guides: "Trainer & Student Guides",
};

/** Search across the library; snippet carries a short excerpt on hits. */
export function searchDocs(query: string, collection: DocMeta["collection"] | "all"): DocSearchResult[] {
  const q = query.trim().toLowerCase();
  const base = allDocs.filter((d) => collection === "all" || d.collection === collection);
  if (!q) return base.map((d) => ({ ...d, snippet: "" }));
  return base
    .filter((d) => d.title.toLowerCase().includes(q) || d.content.toLowerCase().includes(q))
    .map((d) => {
      const idx = d.content.toLowerCase().indexOf(q);
      const snippet =
        idx >= 0
          ? d.content.slice(Math.max(0, idx - 60), idx + 140).replace(/\s+/g, " ").trim()
          : "";
      return { ...d, snippet };
    });
}
