import { Component, lazy, Suspense, useState, type ReactNode } from "react";

// Lazy-loaded per route (performance budget: three.js must never be in the
// entry graph). The boundary below renders a non-crashing fallback card —
// never an infinite spinner — with a retry action.
const SimulatorScene = lazy(() => import("../components/SimulatorScene"));

class SceneBoundary extends Component<
  { children: ReactNode; onRetry?: () => void },
  { failed: boolean }
> {
  constructor(props: { children: ReactNode; onRetry?: () => void }) {
    super(props);
    this.state = { failed: false };
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed) {
      return (
        <div className="flex min-h-[480px] flex-col items-center justify-center gap-3 rounded-xl border border-slate-700 bg-slate-900/70 p-10 text-center" data-testid="scene-fallback">
          <p className="text-lg font-bold text-amber-300">3D scene unavailable</p>
          <p className="max-w-md text-sm text-slate-400">
            WebGL could not start on this device (or the context was lost). Everything else in the portal keeps
            working — the simulator is an extra, never a dependency.
          </p>
          <button
            className="rounded-full bg-sky-500 px-4 py-1.5 text-sm font-semibold text-white"
            data-testid="retry-3d"
            onClick={() => {
              this.setState({ failed: false });
              this.props.onRetry?.();
            }}
          >
            Retry 3D
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function SimulatorPage() {
  const [attempt, setAttempt] = useState(0);
  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <h1 className="text-2xl font-bold text-sky-300">Agent Control Tower — 3D Simulation</h1>
      <p className="mb-4 text-sm text-slate-400">
        The loop as a game: the orb walks perceive → plan → act → observe → reflect. Tool nodes glow by phase; drag to
        orbit. Context-loss recovery is built in — if WebGL dies, you get a retry card, not a crash.
      </p>
      <div className="h-[560px] overflow-hidden rounded-xl border border-slate-700" data-testid="simulator-mount">
        <SceneBoundary key={attempt} onRetry={() => setAttempt((a) => a + 1)}>
          <Suspense
            fallback={
              <div className="flex h-full items-center justify-center" data-testid="scene-loading">
                <p className="text-sm text-slate-400">Loading the control tower…</p>
              </div>
            }
          >
            <SimulatorScene />
          </Suspense>
        </SceneBoundary>
      </div>
      <p className="mt-3 text-xs text-slate-500">
        Tie-in: the phases here are the same five from Figure 1 of the main book — the 3D tour is a rehearsal for
        reading real traces in the reader.
      </p>
    </div>
  );
}
