export const PROGRESS_KEY = "apo-life-progress-v1";
export type LevelRecord = { experienced: boolean; passed: boolean; bestScore: number };
export type Progress = Record<string, LevelRecord>;
const normalizedScore = (value: number) => Number.isFinite(value) ? Math.round(Math.max(0, Math.min(100, value))) : 0;

export function totalScore(progress: Progress, levelIds: readonly string[]): number {
  return [...new Set(levelIds)].reduce((sum, id) => sum + (progress[id]?.experienced ? normalizedScore(progress[id].bestScore) : 0), 0);
}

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
  return { ...progress, [id]: { experienced: true, passed: Boolean(progress[id]?.passed) || !failed, bestScore: Math.max(normalizedScore(progress[id]?.bestScore ?? 0), normalizedScore(score)) } };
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

export function balanceVelocity(elapsed: number, tilt: number, touch: number): number {
  const sway = Math.sin(elapsed * 2.3) * 0.58 + Math.sin(elapsed * 4.9 + 1.2) * 0.26 + Math.sin(elapsed * 11.7) * 0.07;
  return sway + Math.max(-1, Math.min(1, tilt)) * 0.9 + touch * 1.15;
}

export type WalkingRhythm = { lastTap: number; interval: number };
export function registerWalkingTap(rhythm: WalkingRhythm, now: number): WalkingRhythm {
  const gap = now - rhythm.lastTap;
  // Reject repeated/simultaneous input; never bank movement for later.
  if (gap < 80) return rhythm;
  return { lastTap: now, interval: gap > 900 ? 500 : rhythm.interval * 0.4 + gap * 0.6 };
}

export function walkingSpeed(rhythm: WalkingRhythm, now: number, stamina: number): number {
  const age = now - rhythm.lastTap;
  if (age < 0 || age >= 650) return 0;
  const cadence = 1000 / Math.max(80, rhythm.interval);
  const multiplier = 0.9 + 0.25 * Math.max(0, Math.min(1, (cadence - 1.5) / 2.5));
  const release = age <= 500 ? 1 : (650 - age) / 150;
  return (stamina > 35 ? 6.3 : 4.6) * multiplier * release;
}
