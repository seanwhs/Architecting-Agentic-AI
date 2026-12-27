// Mastery tracker: localStorage-backed record of visited routes, completed
// labs, and self-check results, with JSON export/import and reset.
// Key: "agentic-mastery-v1". All timestamps are ISO strings (UTC).

export interface SelfCheckEntry {
  correct: boolean;
  attempt: number;
  timestamp: string; // ISO
}

export interface MasteryState {
  version: 1;
  visited: Record<string, string>; // route -> ISO timestamp
  labsCompleted: Record<string, string>; // labId -> ISO timestamp
  selfCheck: Record<string, SelfCheckEntry>; // questionId -> entry
  updatedAt: string;
}

const KEY = "agentic-mastery-v1";

export function emptyState(): MasteryState {
  return { version: 1, visited: {}, labsCompleted: {}, selfCheck: {}, updatedAt: nowISO() };
}

function nowISO(): string {
  return new Date().toISOString();
}

function isMasteryState(v: unknown): v is MasteryState {
  if (typeof v !== "object" || v === null) return false;
  const o = v as Record<string, unknown>;
  return (
    o.version === 1 &&
    typeof o.visited === "object" && o.visited !== null &&
    typeof o.labsCompleted === "object" && o.labsCompleted !== null &&
    typeof o.selfCheck === "object" && o.selfCheck !== null
  );
}

export function loadMastery(storage: Storage = localStorage): MasteryState {
  try {
    const raw = storage.getItem(KEY);
    if (!raw) return emptyState();
    const parsed: unknown = JSON.parse(raw);
    if (!isMasteryState(parsed)) return emptyState();
    return parsed;
  } catch {
    return emptyState();
  }
}

export function saveMastery(state: MasteryState, storage: Storage = localStorage): MasteryState {
  const next = { ...state, updatedAt: nowISO() };
  storage.setItem(KEY, JSON.stringify(next));
  return next;
}

export function markVisited(state: MasteryState, route: string): MasteryState {
  if (state.visited[route]) return state; // first visit only, per spec
  return saveMastery({
    ...state,
    visited: { ...state.visited, [route]: nowISO() },
  });
}

export function markLab(state: MasteryState, labId: string): MasteryState {
  return saveMastery({
    ...state,
    labsCompleted: { ...state.labsCompleted, [labId]: nowISO() },
  });
}

export function recordSelfCheck(
  state: MasteryState,
  questionId: string,
  correct: boolean,
): MasteryState {
  const prev = state.selfCheck[questionId];
  return saveMastery({
    ...state,
    selfCheck: {
      ...state.selfCheck,
      [questionId]: {
        correct,
        attempt: (prev?.attempt ?? 0) + 1,
        timestamp: nowISO(),
      },
    },
  });
}

export function resetMastery(storage: Storage = localStorage): MasteryState {
  const fresh = emptyState();
  storage.removeItem(KEY);
  return fresh;
}

export function exportMastery(state: MasteryState): string {
  return JSON.stringify(state, null, 2);
}

/** Import: merges the incoming state over the current one (union of entries). */
export function importMastery(state: MasteryState, json: string): MasteryState {
  const parsed: unknown = JSON.parse(json);
  if (!isMasteryState(parsed)) {
    throw new Error("Invalid mastery file: expected version 1 object with visited/labsCompleted/selfCheck");
  }
  return saveMastery({
    version: 1,
    visited: { ...state.visited, ...parsed.visited },
    labsCompleted: { ...state.labsCompleted, ...parsed.labsCompleted },
    selfCheck: { ...state.selfCheck, ...parsed.selfCheck },
    updatedAt: nowISO(),
  });
}

/** Score: percentage of self-check questions answered correctly (latest attempt). */
export function masteryScore(state: MasteryState): { correct: number; total: number; pct: number } {
  const entries = Object.values(state.selfCheck);
  const total = entries.length;
  const correct = entries.filter((e) => e.correct).length;
  return { correct, total, pct: total === 0 ? 0 : Math.round((correct / total) * 100) };
}
