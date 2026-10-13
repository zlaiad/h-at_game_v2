export const PROGRESS_KEY = "apo-life-progress-v1";
export type LevelRecord = { experienced: boolean; passed: boolean; bestScore: number };
export type Progress = Record<string, LevelRecord>;

export function readProgress(raw: string | null, levelIds: readonly string[]): Progress {
  try {
    const parsed = JSON.parse(raw ?? "null");
    if (parsed?.version !== 1 || !parsed.levels || typeof parsed.levels !== "object") return {};
    const result: Progress = {};
    for (const id of levelIds) {
      const item = parsed.levels[id];
      if (item?.experienced === true && typeof item.passed === "boolean" && Number.isFinite(item.bestScore)) {
        result[id] = { experienced: true, passed: item.passed, bestScore: Math.round(Math.max(0, Math.min(100, item.bestScore))) };
      }
    }
    return result;
  } catch { return {}; }
}

export function recordResult(progress: Progress, id: string, score: number, failed: boolean): Progress {
  return { ...progress, [id]: { experienced: true, passed: Boolean(progress[id]?.passed) || !failed, bestScore: Math.max(progress[id]?.bestScore ?? 0, Math.round(score)) } };
}

export function nextEyeStamina(value: number, focusing: boolean): number {
  return focusing ? Math.max(0, value - 2.2) : Math.min(100, value + 0.75);
}

// Only a downward crossing of the cup rim can count as a catch.
export function crossesCupRim(previous: { x: number; y: number }, next: { x: number; y: number }, cup: { x: number; y: number; halfWidth: number }): boolean {
  if (previous.y >= cup.y || next.y < cup.y || next.y <= previous.y) return false;
  const fraction = (cup.y - previous.y) / (next.y - previous.y);
  const crossingX = previous.x + (next.x - previous.x) * fraction;
  return Math.abs(crossingX - cup.x) <= cup.halfWidth;
}
