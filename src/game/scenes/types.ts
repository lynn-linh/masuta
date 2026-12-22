// What every step scene plugs into the shared step frame (app/screens/step.ts).
import type { Area } from "../geometry.ts";
import type { G } from "../draw.ts";
import type { Trace } from "../input.ts";
import type { Run, Score } from "../run.ts";
import type { ScoreOpts } from "../scoring.ts";
import type { Settings } from "../settings.ts";

export interface SceneEnv {
  run: Run;
  opts: ScoreOpts;
  area: Area;
  units: Settings["units"];
  debug: boolean;
  /** Records a scene moment in the trace (e.g. Water's "pour now"). */
  mark: (name: string) => void;
}

export interface SceneAction {
  label: string;
  visible: () => boolean;
  run: () => void;
}

export interface Scene {
  /** Called once per frame with ms since the step started and the trace so far. */
  update: (now: number, trace: Trace) => void;
  /** Draws in art px. */
  render: (g: G) => void;
  /** The one-line instruction for right now. */
  instruction: () => string;
  /** The canvas's accessible label: the step and its state. */
  label: () => string;
  finished: () => boolean;
  /** Final scores, from the whole trace. */
  score: (trace: Trace) => Score;
  /** Extra buttons beside Next, e.g. "Pour now", "Keep the layers". */
  actions?: SceneAction[];
  /** Live scores for the ?debug overlay. */
  debug: () => string;
}

export type SceneFactory = (env: SceneEnv) => Scene;

/** "rhythm 80 · aim 100" for the debug overlay. */
export const fmtScores = (s: Score["scores"]): string =>
  Object.entries(s).map(([k, v]) => `${k} ${v ?? "—"}`).join(" · ");

/** The last pointer position in a trace, and whether it's still down. */
export function lastPointer(trace: Trace): { x: number; y: number; down: boolean } | null {
  for (let i = trace.events.length - 1; i >= 0; i--) {
    const e = trace.events[i]!;
    if (e.k === "down" || e.k === "move") return { x: e.x, y: e.y, down: true };
    if (e.k === "up" || e.k === "cancel") return { x: e.x, y: e.y, down: false };
  }
  return null;
}
