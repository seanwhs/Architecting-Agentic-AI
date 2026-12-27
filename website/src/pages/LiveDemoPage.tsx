import { useEffect, useRef, useState } from "react";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger, DialogClose } from "../components/ui/dialog";

const APP_BASE = (() => {
  const b = import.meta.env.BASE_URL;
  return b.endsWith("/") ? b : `${b}/`;
})();

const SOURCE_LINKS = [
  { step: "The runtime core", href: "/tutorials", part: "Tutorial Part 5 — The Agent Loop" },
  { step: "Guardrails", href: "/tutorials", part: "Tutorial Part 6 — Guardrails" },
  { step: "Multi-agent", href: "/tutorials", part: "Tutorial Part 7 — Multi-Agent Teams" },
  { step: "Embed & deploy", href: "/tutorials", part: "Tutorial Part 9 — Capstone" },
];

export default function LiveDemoPage() {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [online, setOnline] = useState(navigator.onLine);

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-sky-300">Embedded Live Application</h1>
          <p className="text-sm text-slate-400">
            The AgentLab Console — the deterministic agent runtime from the tutorials, running in a sandboxed frame.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={() => setReloadKey((k) => k + 1)} aria-label="Reset sandbox state">
            ⟳ Reset / Sandbox State
          </Button>
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline" aria-label="View source">{"</>"} View Source</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogTitle>Where does this app come from?</DialogTitle>
              <DialogDescription>
                Every feature in the console was built by a tutorial part, with tests. Jump to the step:
              </DialogDescription>
              <ul className="mt-3 space-y-2 text-sm">
                {SOURCE_LINKS.map((l) => (
                  <li key={l.part}>
                    <a className="text-sky-300 underline hover:text-sky-200" href={l.href}>{l.part}</a>
                    <span className="text-slate-500"> — builds {l.step}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-slate-500">
                Source: <code>app/src/</code> · 79 tests · MIT licensed. Built bundle: <code>website/public/app/</code>.
              </p>
              <DialogClose asChild>
                <Button className="mt-3">Close</Button>
              </DialogClose>
            </DialogContent>
          </Dialog>
          <Button variant="outline" onClick={() => setFullscreen((f) => !f)} aria-label="Toggle full screen">
            {fullscreen ? "⤢ Exit Full-Screen" : "⤢ Full-Screen"}
          </Button>
          {!online && <Badge variant="amber">Offline — client-side sandbox mode</Badge>}
        </div>
      </div>

      <div className={fullscreen ? "fixed inset-0 z-40 bg-slate-950 p-2" : ""}>
        <iframe
          key={reloadKey}
          ref={frameRef}
          title="AgentLab Console — embedded live application"
          src={`${APP_BASE}app/index.html`}
          sandbox="allow-scripts"
          className={`h-full w-full rounded-xl border border-slate-700 bg-slate-950 ${fullscreen ? "" : "min-h-[640px]"}`}
        />
      </div>

      <p className="mt-3 text-xs text-slate-500">
        The frame runs with <code>sandbox="allow-scripts"</code> — no same-origin access, no popups. The app makes zero
        network calls; when you are offline it shows its own "Running in client-side sandbox mode" banner and every
        feature keeps working. Reset reloads the frame, restoring pristine state (the runtime constructs fresh
        collaborators per run).
      </p>
    </div>
  );
}
