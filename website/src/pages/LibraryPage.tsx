import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import {
  addFile, listItems, removeItem, exportManifest, importManifest, clearLibrary,
  MAX_FILE_BYTES, type LibraryItem,
} from "../lib/library";

export default function LibraryPage() {
  const [items, setItems] = useState<LibraryItem[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const refresh = useCallback(async () => {
    setItems(await listItems());
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const handleFiles = useCallback(
    async (files: FileList | File[]) => {
      const errs: string[] = [];
      for (const f of Array.from(files)) {
        try {
          await addFile(f);
        } catch (err) {
          errs.push(err instanceof Error ? err.message : String(err));
        }
      }
      setErrors(errs);
      await refresh();
    },
    [refresh],
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-sky-300">Content Library</h1>
          <p className="text-sm text-slate-400">
            Drag in books, docs, comics, videos, slides, guides or stories. Stored privately in your browser
            (IndexedDB). Manifests export/import metadata; nothing leaves your machine.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => {
              const blob = new Blob([exportManifest(items)], { type: "application/json" });
              const a = document.createElement("a");
              a.href = URL.createObjectURL(blob);
              a.download = "library-manifest.json";
              a.click();
            }}
          >
            ⬇ Export manifest
          </Button>
          <Button
            variant="outline"
            onClick={async () => {
              const input = document.createElement("input");
              input.type = "file";
              input.accept = "application/json,.json";
              input.onchange = async () => {
                const f = input.files?.[0];
                if (!f) return;
                try {
                  const n = await importManifest(await f.text());
                  setErrors([`Manifest imported: ${n} entr${n === 1 ? "y" : "ies"} restored.`]);
                  await refresh();
                } catch (err) {
                  setErrors([err instanceof Error ? err.message : "manifest import failed"]);
                }
              };
              input.click();
            }}
          >
            ⬆ Import manifest
          </Button>
          <Button
            variant="danger"
            onClick={async () => {
              await clearLibrary();
              await refresh();
            }}
          >
            Clear library
          </Button>
        </div>
      </div>

      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void handleFiles(e.dataTransfer.files);
        }}
        className={`rounded-xl border-2 border-dashed p-10 text-center transition-colors ${
          dragging ? "border-sky-400 bg-sky-500/10" : "border-slate-600 bg-slate-900/50"
        }`}
        data-testid="dropzone"
        aria-label="File upload dropzone"
      >
        <p className="text-lg font-semibold text-slate-200">Drop files here, or</p>
        <input
          ref={fileRef}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files) void handleFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <Button className="mt-3" onClick={() => fileRef.current?.click()}>
          Choose files
        </Button>
        <p className="mt-3 text-xs text-slate-500">
          Accepted: text, images, video, PDF, JSON. Max {MAX_FILE_BYTES / 1048576} MB per file. Validation happens
          before anything is stored.
        </p>
      </div>

      {errors.length > 0 && (
        <div className="mt-3 space-y-1" data-testid="upload-errors">
          {errors.map((e, i) => (
            <p key={i} className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-300">Rejected: {e}</p>
          ))}
        </div>
      )}

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((it) => (
          <Card key={it.id} data-testid="library-item">
            <CardHeader>
              <CardTitle className="line-clamp-2 text-sm">{it.name}</CardTitle>
              <div className="flex flex-wrap gap-1 pt-1">
                <Badge variant="teal">{it.kind}</Badge>
                <Badge variant="muted">{(it.size / 1024).toFixed(1)} KB</Badge>
              </div>
            </CardHeader>
            <CardContent>
              {it.dataUrl && (
                <img src={it.dataUrl} alt={it.name} className="mb-2 max-h-32 w-auto rounded-md" />
              )}
              {it.text && <p className="mb-2 line-clamp-3 text-xs text-slate-400">{it.text.slice(0, 160)}…</p>}
              <Button
                variant="ghost"
                size="sm"
                onClick={async () => {
                  await removeItem(it.id);
                  await refresh();
                }}
              >
                Remove
              </Button>
            </CardContent>
          </Card>
        ))}
        {items.length === 0 && (
          <p className="col-span-full text-sm text-slate-500" data-testid="empty-library">
            Library is empty — drop a file above to begin.
          </p>
        )}
      </div>
    </div>
  );
}
