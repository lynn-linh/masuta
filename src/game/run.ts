// One run: the drink, its steps in order, each step's result, and the badges they add up to (PRD: Results).
// The functions here are pure; the app keeps the current run with startRun() / getRun().
import type { Trace } from "./input.ts";
import { TIER } from "./tuning.ts";

export type Drink = "matcha-iced" | "hojicha-hot" | "usucha";
export type StepId = "sift" | "water" | "whisk" | "pour" | "swirl";
export type BadgeId = "rhythm" | "timing" | "precision" | "steadiness" | "flow";
export type Tier = "sprout" | "leaf" | "canopy";

export const DRINKS: Record<Drink, { name: string; short: string }> = {
  "matcha-iced": { name: "Matcha iced latte", short: "Matcha" },
  "hojicha-hot": { name: "Hojicha hot latte", short: "Hojicha" },
  usucha: { name: "Usucha", short: "Usucha" },
};

export const STEPS: Record<Drink, readonly StepId[]> = {
  "matcha-iced": ["sift", "water", "whisk", "pour", "swirl"],
  "hojicha-hot": ["sift", "water", "whisk", "pour", "swirl"],
  usucha: ["sift", "water", "whisk"],
};

export const STEP_NAMES: Record<StepId, string> = {
  sift: "Sift",
  water: "Heat water",
  whisk: "Whisk",
  pour: "Pour",
  swirl: "Swirl",
};

/** Placeholder guides until the M2 art: the player picks one on the choose screen. */
export const BARISTAS = ["Barista 1", "Barista 2", "Barista 3"] as const;

/** What a scorer returns. A score is null when the input couldn't measure it (e.g. stroke width from keys). */
export interface Score {
  scores: Record<string, number | null>;
  /** The numbers behind the scores, for the "See the numbers" drawer. */
  raw: Record<string, number | string>;
  tip: string;
}

export interface StepResult extends Score {
  trace?: Trace;
  /** Swirl only: "Keep the layers". */
  skipped?: boolean;
}

export interface Run {
  drink: Drink;
  seed: number;
  relaxed: boolean;
  barista: number;
  results: Partial<Record<StepId, StepResult>>;
  /** Steps retried from the results card (once each). */
  retried: StepId[];
  /** Set while a retry is in progress: finishing it goes back to results. */
  retrying?: StepId;
}

export function newRun(drink: Drink, seed: number, opts: { relaxed?: boolean; barista?: number } = {}): Run {
  return { drink, seed, relaxed: opts.relaxed ?? false, barista: opts.barista ?? 0, results: {}, retried: [] };
}

export function stepsOf(run: Pick<Run, "drink">): readonly StepId[] {
  return STEPS[run.drink];
}

/** Where to go after `step`: the next step, or results (always results after a retry). */
export function nextAfter(run: Run, step: StepId): StepId | "results" {
  if (run.retrying) return "results";
  const steps = stepsOf(run);
  return steps[steps.indexOf(step) + 1] ?? "results";
}

/** Stores a step's result and returns the screen that comes next. */
export function recordResult(run: Run, step: StepId, result: StepResult): StepId | "results" {
  const next = nextAfter(run, step);
  run.results[step] = result;
  run.retrying = undefined;
  return next;
}

export function canRetry(run: Run, step: StepId): boolean {
  return run.results[step] !== undefined && !run.retried.includes(step);
}

export function startRetry(run: Run, step: StepId): void {
  if (!canRetry(run, step)) return;
  run.retried.push(step);
  run.retrying = step;
}

/** Clumps dropped while sifting, which the whisk has to break up. */
export function clumpsOf(run: Run): number {
  const c = run.results.sift?.raw.clumps;
  return typeof c === "number" ? c : 0;
}

export function tierOf(score: number): Tier {
  return score >= TIER.canopy ? "canopy" : score >= TIER.leaf ? "leaf" : "sprout";
}

export const TIER_NAMES: Record<Tier, string> = { sprout: "Sprout", leaf: "Leaf", canopy: "Canopy" };

export interface Badge {
  id: BadgeId;
  label: string;
  /** null when none of its steps were played (e.g. a run started with ?step=pour). */
  score: number | null;
  tier: Tier | null;
  /** Swirl was skipped with "Keep the layers". */
  kept?: boolean;
}

type Source = readonly [StepId, string];
const BADGE_SOURCES: Record<BadgeId, { label: string; from: (d: Drink) => readonly Source[] }> = {
  rhythm: { label: "Rhythm", from: () => [["sift", "rhythm"], ["whisk", "rhythm"]] },
  timing: { label: "Timing", from: () => [["water", "timing"]] },
  precision: { label: "Precision", from: () => [["sift", "aim"], ["water", "fill"], ["whisk", "control"]] },
  steadiness: {
    label: "Steadiness",
    from: (d) => (d === "usucha" ? [["whisk", "steadiness"]] : [["pour", "steadiness"]]),
  },
  flow: { label: "Flow", from: () => [["swirl", "flow"]] },
};

/** Five badges for a latte, four for usucha (no Flow). Each is the mean of the scores it draws on. */
export function badges(run: Run): Badge[] {
  const ids: BadgeId[] = run.drink === "usucha"
    ? ["rhythm", "timing", "precision", "steadiness"]
    : ["rhythm", "timing", "precision", "steadiness", "flow"];
  return ids.map((id) => {
    const { label, from } = BADGE_SOURCES[id];
    if (id === "flow" && run.results.swirl?.skipped) return { id, label, score: null, tier: null, kept: true };
    const vals = from(run.drink)
      .map(([step, key]) => run.results[step]?.scores[key])
      .filter((v): v is number => typeof v === "number");
    if (!vals.length) return { id, label, score: null, tier: null };
    const score = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
    return { id, label, score, tier: tierOf(score) };
  });
}

// ---------------------------------------------------------------------------
// The app's current run

let current: Run | null = null;

export function startRun(drink: Drink, seed: number, opts: { relaxed?: boolean; barista?: number } = {}): Run {
  current = newRun(drink, seed, opts);
  return current;
}

export function getRun(): Run | null {
  return current;
}

/** The current run, or a default one (matcha, seeded) when a step is opened directly with ?step=. */
export function ensureRun(seed: number, opts: { drink?: Drink; relaxed?: boolean } = {}): Run {
  if (!current || (opts.drink && current.drink !== opts.drink)) current = newRun(opts.drink ?? "matcha-iced", seed, opts);
  return current;
}
