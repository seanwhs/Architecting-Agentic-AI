// Minimal promise-based IndexedDB wrapper for the content library.
// Object store "library" keyed by item id; metadata exported/imported as a
// JSON manifest. No dependencies.

export interface LibraryItem {
  id: string;
  name: string;
  type: string; // MIME type
  size: number;
  kind: "book" | "doc" | "comic" | "video" | "slide" | "guide" | "story" | "other";
  addedAt: string; // ISO
  /** Text content for text-like files (md, txt, json) so they can render. */
  text?: string;
  /** Binary payloads are stored as data URLs (images/comics). */
  dataUrl?: string;
}

export interface UploadValidation {
  ok: boolean;
  reason?: string;
}

/** MIME/size validation gate. Hard caps: 50 MB total per file; known kinds. */
export const MAX_FILE_BYTES = 50 * 1024 * 1024;

const ALLOWED_PREFIXES = ["text/", "image/", "video/", "application/pdf", "application/json"];
const KIND_BY_MIME: { prefix: string; kind: LibraryItem["kind"] }[] = [
  { prefix: "application/pdf", kind: "book" },
  { prefix: "video/", kind: "video" },
  { prefix: "image/", kind: "comic" },
  { prefix: "application/json", kind: "other" },
];

export function classify(type: string): LibraryItem["kind"] {
  const lower = type.toLowerCase();
  for (const k of KIND_BY_MIME) {
    if (lower.startsWith(k.prefix)) return k.kind;
  }
  if (lower.startsWith("text/")) {
    if (lower.includes("markdown") || lower.includes("plain")) return "doc";
    return "doc";
  }
  return "other";
}

export function validateFile(file: { type: string; size: number; name: string }): UploadValidation {
  if (file.size <= 0) return { ok: false, reason: `${file.name}: empty file` };
  if (file.size > MAX_FILE_BYTES) {
    return { ok: false, reason: `${file.name}: exceeds the 50 MB limit (${(file.size / 1048576).toFixed(1)} MB)` };
  }
  const lower = file.type.toLowerCase();
  const allowed = ALLOWED_PREFIXES.some((p) => lower.startsWith(p));
  if (!allowed) {
    return { ok: false, reason: `${file.name}: unsupported type '${file.type || "unknown"}'` };
  }
  return { ok: true };
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("agentic-library", 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("library")) {
        db.createObjectStore("library", { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("IndexedDB open failed"));
  });
}

async function tx<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  return new Promise<T>((resolve, reject) => {
    const t = db.transaction("library", mode);
    const req = fn(t.objectStore("library"));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("IndexedDB request failed"));
    t.oncomplete = () => db.close();
  });
}

export async function putItem(item: LibraryItem): Promise<void> {
  await tx("readwrite", (s) => s.put(item));
}

export async function getItem(id: string): Promise<LibraryItem | undefined> {
  return tx<LibraryItem | undefined>("readonly", (s) => s.get(id) as IDBRequest<LibraryItem | undefined>);
}

export async function listItems(): Promise<LibraryItem[]> {
  const all = await tx<LibraryItem[]>("readonly", (s) => s.getAll() as IDBRequest<LibraryItem[]>);
  return all.sort((a, b) => b.addedAt.localeCompare(a.addedAt));
}

export async function removeItem(id: string): Promise<void> {
  await tx("readwrite", (s) => s.delete(id) as unknown as IDBRequest<undefined>);
}

export async function clearLibrary(): Promise<void> {
  await tx("readwrite", (s) => s.clear() as unknown as IDBRequest<undefined>);
}

/** Manifest = metadata only (no payloads). Import restores metadata entries. */
export function exportManifest(items: LibraryItem[]): string {
  return JSON.stringify(
    {
      manifestVersion: 1,
      exportedAt: new Date().toISOString(),
      items: items.map(({ id, name, type, size, kind, addedAt }) => ({ id, name, type, size, kind, addedAt })),
    },
    null,
    2,
  );
}

export function parseManifest(json: string): { id: string; name: string; type: string; size: number; kind: LibraryItem["kind"]; addedAt: string }[] {
  const parsed: unknown = JSON.parse(json);
  if (typeof parsed !== "object" || parsed === null) throw new Error("Invalid manifest: not an object");
  const o = parsed as Record<string, unknown>;
  if (o.manifestVersion !== 1 || !Array.isArray(o.items)) {
    throw new Error("Invalid manifest: expected manifestVersion 1 and items array");
  }
  return (o.items as Record<string, unknown>[]).map((it) => {
    if (typeof it.id !== "string" || typeof it.name !== "string") {
      throw new Error("Invalid manifest: items need id and name");
    }
    return {
      id: it.id,
      name: it.name,
      type: typeof it.type === "string" ? it.type : "application/octet-stream",
      size: typeof it.size === "number" ? it.size : 0,
      kind: (typeof it.kind === "string" ? it.kind : "other") as LibraryItem["kind"],
      addedAt: typeof it.addedAt === "string" ? it.addedAt : new Date().toISOString(),
    };
  });
}

export async function importManifest(json: string): Promise<number> {
  const entries = parseManifest(json);
  for (const e of entries) {
    const existing = await getItem(e.id);
    if (!existing) {
      await putItem({ ...e, text: undefined, dataUrl: undefined });
    }
  }
  return entries.length;
}

function fileToDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error ?? new Error("read failed"));
    r.readAsDataURL(file);
  });
}

function fileToText(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error ?? new Error("read failed"));
    r.readAsText(file);
  });
}

/** Read + validate + persist one File. Throws on validation failure. */
export async function addFile(file: File): Promise<LibraryItem> {
  const v = validateFile(file);
  if (!v.ok) throw new Error(v.reason ?? "validation failed");
  const item: LibraryItem = {
    id: `lib-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: file.name,
    type: file.type,
    size: file.size,
    kind: classify(file.type),
    addedAt: new Date().toISOString(),
  };
  const lower = file.type.toLowerCase();
  if (lower.startsWith("text/") || lower.startsWith("application/json")) {
    item.text = await fileToText(file);
  } else if (lower.startsWith("image/")) {
    item.dataUrl = await fileToDataUrl(file);
  }
  await putItem(item);
  return item;
}
