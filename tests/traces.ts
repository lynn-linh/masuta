// Builds synthetic traces for scoring tests, through the real TraceRecorder.
import { TraceRecorder, type Point, type Trace, type TraceContext } from "../src/game/input.ts";

export const W = 390;
export const H = 844;

export class TB {
  rec: TraceRecorder;
  private id = 1;
  constructor(step: string, opts: { seed?: number; ctx?: TraceContext; height?: number } = {}) {
    this.rec = new TraceRecorder({ step, width: W, height: opts.height ?? H, now: 0, seed: opts.seed ?? 42, startedAt: "2026-12-21T00:00:00Z", ctx: opts.ctx });
  }
  /** One stroke: down at the first point, moves, up at the last (unless `open`). */
  stroke(points: readonly Point[], opts: { open?: boolean } = {}): this {
    const id = this.id++;
    points.forEach((p, i) => {
      const k = i === 0 ? "down" : i === points.length - 1 && !opts.open ? "up" : "move";
      this.rec.pointer(k, id, p.x, p.y, "touch", p.t);
    });
    return this;
  }
  tap(x: number, y: number, t: number, ms = 60): this {
    return this.stroke([{ t, x, y }, { t: t + ms, x, y }]);
  }
  key(key: string, t: number, holdMs = 80): this {
    this.rec.key("keydown", key, t);
    this.rec.key("keyup", key, t + holdMs);
    return this;
  }
  mark(name: string, t: number): this {
    this.rec.mark(name, t);
    return this;
  }
  get trace(): Trace {
    const t = this.rec.finish();
    // Keys and strokes may be added out of order in tests; the recorder sees them in time order in the game.
    t.events.sort((a, b) => a.t - b.t);
    return t;
  }
}

/** Samples a path function at `hz` from t0 to t1. */
export function path(t0: number, t1: number, f: (t: number) => { x: number; y: number }, hz = 120): Point[] {
  const out: Point[] = [];
  for (let t = t0; t <= t1 + 1e-9; t += 1000 / hz) out.push({ t: Math.round(t * 10) / 10, ...f(t) });
  return out;
}

/** A zigzag: side to side across `cx` at `turnsPerS` turns a second, `width` px wide, drifting down a little. */
export const zigzag = (cx: number, cy: number, width: number, turnsPerS: number) => (t: number) => {
  // A triangle wave, so the strokes are straight.
  const period = 2000 / turnsPerS;
  const u = ((t % period) + period) % period / period;
  const tri = u < 0.5 ? u * 4 - 1 : 3 - u * 4;
  return { x: cx + (width / 2) * tri, y: cy + 20 * Math.sin(t / 700) };
};

/** Circles of radius r around (cx, cy), at `turnsPerS`. */
export const circle = (cx: number, cy: number, r: number, turnsPerS: number) => (t: number) => {
  const a = (t / 1000) * turnsPerS * Math.PI * 2;
  return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
};
