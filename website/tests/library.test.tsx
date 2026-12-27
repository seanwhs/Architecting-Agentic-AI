import { describe, it, expect, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import LibraryPage from "../src/pages/LibraryPage";
import {
  validateFile, classify, addFile, getItem, listItems, removeItem,
  exportManifest, importManifest, clearLibrary, MAX_FILE_BYTES,
} from "../src/lib/library";

function makeFile(name: string, type: string, content: string): File {
  return new File([content], name, { type });
}

describe("Upload validation gate", () => {
  it("accepts supported types under the size cap", () => {
    expect(validateFile({ type: "text/markdown", size: 100, name: "a.md" }).ok).toBe(true);
    expect(validateFile({ type: "application/pdf", size: 1024, name: "b.pdf" }).ok).toBe(true);
    expect(validateFile({ type: "image/png", size: 2048, name: "c.png" }).ok).toBe(true);
  });

  it("rejects empty files, oversized files and unknown types", () => {
    expect(validateFile({ type: "text/plain", size: 0, name: "empty.txt" }).ok).toBe(false);
    const big = validateFile({ type: "video/mp4", size: MAX_FILE_BYTES + 1, name: "huge.mp4" });
    expect(big.ok).toBe(false);
    expect(big.reason).toMatch(/exceeds the 50 MB limit/);
    const unknown = validateFile({ type: "application/x-msdownload", size: 10, name: "evil.exe" });
    expect(unknown.ok).toBe(false);
    expect(unknown.reason).toMatch(/unsupported type/);
  });

  it("classifies MIME into library kinds", () => {
    expect(classify("application/pdf")).toBe("book");
    expect(classify("video/mp4")).toBe("video");
    expect(classify("image/png")).toBe("comic");
    expect(classify("text/markdown")).toBe("doc");
    expect(classify("application/octet-stream")).toBe("other");
  });
});

describe("IndexedDB round-trip", () => {
  beforeEach(async () => {
    await clearLibrary();
  });

  it("stores, lists and removes an item", async () => {
    const item = await addFile(makeFile("notes.md", "text/markdown", "# Hello\nAgent body"));
    expect(item.kind).toBe("doc");
    expect(item.text).toContain("# Hello");
    const fetched = await getItem(item.id);
    expect(fetched?.name).toBe("notes.md");
    const all = await listItems();
    expect(all).toHaveLength(1);
    await removeItem(item.id);
    expect(await listItems()).toHaveLength(0);
  });

  it("addFile throws on invalid files and stores nothing", async () => {
    await expect(addFile(makeFile("evil.exe", "application/x-msdownload", "MZ"))).rejects.toThrow(/unsupported type/);
    expect(await listItems()).toHaveLength(0);
  });

  it("export/import manifest round-trips metadata without payloads", async () => {
    const item = await addFile(makeFile("story.txt", "text/plain", "Once upon a trace..."));
    const manifest = exportManifest([item]);
    expect(manifest).toContain("manifestVersion");
    await removeItem(item.id);
    expect(await listItems()).toHaveLength(0);
    const n = await importManifest(manifest);
    expect(n).toBe(1);
    const restored = await listItems();
    expect(restored).toHaveLength(1);
    expect(restored[0].name).toBe("story.txt");
    expect(restored[0].text).toBeUndefined(); // metadata-only manifest
  });

  it("rejects malformed manifests", async () => {
    await expect(importManifest("nope")).rejects.toThrow();
    await expect(importManifest(JSON.stringify({ manifestVersion: 2, items: [] }))).rejects.toThrow(/manifestVersion 1/);
  });
});

describe("Uploader UI", () => {
  beforeEach(async () => {
    await clearLibrary();
  });

  it("uploads via the file picker and shows the item", async () => {
    const user = userEvent.setup();
    render(<LibraryPage />);
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    expect(input).toBeDefined();
    await user.upload(input, makeFile("lab.md", "text/markdown", "## Lab notes"));
    expect(await screen.findByTestId("library-item")).toBeInTheDocument();
    expect(screen.getByText(/Lab notes/)).toBeInTheDocument();
  });

  it("shows a rejection message for unsupported files", async () => {
    const user = userEvent.setup();
    render(<LibraryPage />);
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    await user.upload(input, makeFile("virus.exe", "application/x-msdownload", "MZ"));
    expect(await screen.findByTestId("upload-errors")).toBeInTheDocument();
    expect(screen.getByTestId("upload-errors").textContent).toMatch(/unsupported type/);
    expect(screen.getByTestId("empty-library")).toBeInTheDocument();
  });

  it("removes an item from the grid", async () => {
    const user = userEvent.setup();
    render(<LibraryPage />);
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    await user.upload(input, makeFile("temp.txt", "text/plain", "bye"));
    await screen.findByTestId("library-item");
    await user.click(screen.getByRole("button", { name: "Remove" }));
    expect(await screen.findByTestId("empty-library")).toBeInTheDocument();
  });
});
