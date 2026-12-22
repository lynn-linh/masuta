// Scoring: pure functions, trace in, 0–100 out (PRD: Scoring rules).
// Each step has a simulation that replays its trace: the scene draws from it live, and scoring reads the
// same simulation at the end, so what the player saw and what they scored always agree.
// Pointer paths are always resampled to 60 Hz first. Every threshold comes from tuning.ts.
import { GOOD_TIP, TIPS } from "../content/tips.ts";
import { siftGeo, swirlGeo, whiskGeo } from "./geometry.ts";
import { resample, strokes, type KeySample, type Point, type Trace, type TraceEvent } from "./input.ts";
import { makeRng } from "./rng.ts";
import type { Drink, Score, StepId } from "./run.ts";
import { POUR, SIFT, STEP_MS, SWIRL, TIER, WATER, WHISK, tune } from "./tuning.ts";

export interface ScoreOpts {
  drink: Drink;
  relaxed: boolean;
  seed: number;
  /** Clumps dropped while sifting (whisk only). */
  clumps?: number;
}

type Range = readonly [number, number];

// ---------------------------------------------------------------------------
// Helpers

export const mean = (xs: readonly number[]): number => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

export function std(xs: readonly number[]): number {
  if (xs.length < 2) return 0;
  const m = mean(xs);
  return Math.sqrt(mean(xs.map((x) => (x - m) ** 2)));
}

/** Coefficient of variation: spread relative to the mean (0 = perfectly even). */
export function cv(xs: readonly number[]): number {
  const m = mean(xs);
  return m === 0 ? 0 : std(xs) / Math.abs(m);
}

/** Maps a value onto 0–100: `best` or better is 100, `worst` or worse is 0, linear between. */
export function rangeScore(v: number, [best, worst]: Range): number {
  const u = (v - worst) / (best - worst);
  return Math.round(100 * Math.min(1, Math.max(0, u)));
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const r1 = (n: number) => Math.round(n * 10) / 10;
const r2 = (n: number) => Math.round(n * 100) / 100;
const pct = (n: number) => Math.round(n * 100);
const fToC = (f: number) => Math.round(((f - 32) * 5) / 9);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** Advice from the weakest measure, or a kind word when everything reached Canopy. */
export function pickTip(step: StepId, scores: Record<string, number | null>, force?: string): string {
  if (force && TIPS[step][force]) return TIPS[step][force]!;
  let worst: [string, number] | null = null;
  for (const [k, v] of Object.entries(scores)) if (v !== null && (!worst || v < worst[1])) worst = [k, v];
  if (!worst || worst[1] >= TIER.canopy) return GOOD_TIP[step];
  return TIPS[step][worst[0]] ?? GOOD_TIP[step];
}

/** The key pressed (or released) by this event, if it's one of `keys`. */
const keyDown = (e: TraceEvent, ...keys: string[]): string | null => (e.k === "keydown" && keys.includes(e.key) ? e.key : null);
const isKeyDown = (e: TraceEvent, ...keys: string[]): boolean => keyDown(e, ...keys) !== null;
const isKeyUp = (e: TraceEvent, ...keys: string[]): boolean => e.k === "keyup" && keys.includes(e.key);
const lastT = (trace: Pick<Trace, "events">) => trace.events[trace.events.length - 1]?.t ?? 0;

export interface Turn { t: number; x: number; i: number }

/**
 * Where a path turns back along x: each local extreme, once the path has come back `hyst` px from it.
 * `i` is the extreme's index in `pts`.
 */
export function turnsX(pts: readonly Point[], hyst: number): Turn[] {
  const out: Turn[] = [];
  const p0 = pts[0];
  if (!p0) return out;
  let dir = 0;
  let ext = 0;
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i]!;
    const e = pts[ext]!;
    if (dir === 0) {
      if (Math.abs(p.x - p0.x) >= hyst) { dir = Math.sign(p.x - p0.x); ext = i; }
      else if (Math.abs(p.x - p0.x) > Math.abs(e.x - p0.x)) ext = i;
      continue;
    }
    if ((p.x - e.x) * dir > 0) { ext = i; continue; }
    if ((e.x - p.x) * dir >= hyst) {
      out.push({ t: e.t, x: e.x, i: ext });
      dir = -dir;
      ext = i;
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Step 1 · Sift

export interface Puff { t: number; x: number; inBowl: boolean; clump: boolean }

export interface SiftState extends Score {
  puffs: Puff[];
  grams: number;
  target: number;
  finished: boolean;
  clumps: number;
  /** The sifter's x (logical px) at time t. */
  sifterX: (t: number) => number;
  bowlHalf: number;
}

export function siftSim(trace: Trace, o: ScoreOpts): SiftState {
  const T = tune(SIFT, o.relaxed);
  const g = siftGeo(trace);
  const target = o.drink === "usucha" ? T.targetG.usucha : T.targetG.latte;
  const rng = makeRng((o.seed ^ 0x5f1f7) >>> 0);
  const ph1 = rng() * Math.PI * 2;
  const ph2 = rng() * Math.PI * 2;
  const drift = (t: number) =>
    T.driftAmpPx * (0.75 * Math.sin((2 * Math.PI * t) / T.driftPeriodMs + ph1) + 0.25 * Math.sin((2 * Math.PI * t) / (T.driftPeriodMs * 0.43) + ph2));

  // The player moves the sifter by dragging (it follows the finger) or with ← / →.
  const moves: { t: number; dx: number }[] = [];
  const puffTimes: number[] = [];
  for (const s of strokes(trace)) {
    const pts = resample(s.points);
    const p0 = pts[0];
    if (!p0) continue;
    puffTimes.push(p0.t); // a tap
    for (let i = 1; i < pts.length; i++) moves.push({ t: pts[i]!.t, dx: pts[i]!.x - pts[i - 1]!.x });
    // A short back-and-forth shake releases a puff at each turn.
    let anchor = p0.x;
    for (const turn of turnsX(pts, 6)) {
      if (Math.abs(turn.x - anchor) >= T.shakeMinPx) puffTimes.push(turn.t);
      anchor = turn.x;
    }
  }
  for (const e of trace.events) {
    if (isKeyDown(e, " ")) puffTimes.push(e.t);
    else if (isKeyDown(e, "ArrowLeft")) moves.push({ t: e.t, dx: -T.nudgePx });
    else if (isKeyDown(e, "ArrowRight")) moves.push({ t: e.t, dx: T.nudgePx });
  }
  puffTimes.sort((a, b) => a - b);
  moves.sort((a, b) => a.t - b.t);

  const span = trace.width / 2;
  const sifterX = (t: number) => {
    let off = 0;
    for (const m of moves) {
      if (m.t > t) break;
      off = clamp(off + m.dx, -span, span);
    }
    return clamp(g.bowlX + drift(t) + off, 24, trace.width - 24);
  };

  const puffs: Puff[] = [];
  let grams = 0;
  let finished = false;
  for (const t of puffTimes) {
    const x = sifterX(t);
    const prev = puffs[puffs.length - 1];
    const inBowl = Math.abs(x - g.bowlX) <= T.bowlHalfPx;
    puffs.push({ t, x, inBowl, clump: prev !== undefined && t - prev.t < T.clumpGapMs });
    if (inBowl) grams += T.gPerPuff;
    if (grams >= target - 1e-9 || puffs.length >= T.maxPuffs) { finished = true; break; }
  }

  const gaps = puffs.slice(1).map((p, i) => p.t - puffs[i]!.t);
  const inShare = puffs.length ? puffs.filter((p) => p.inBowl).length / puffs.length : 0;
  const clumps = puffs.filter((p) => p.clump).length;
  const scores = {
    rhythm: gaps.length >= 2 ? rangeScore(cv(gaps), T.rhythmCv) : null,
    aim: puffs.length ? rangeScore(inShare, T.aimShare) : null,
  };
  return {
    puffs, grams, target, finished, clumps, sifterX, bowlHalf: T.bowlHalfPx,
    scores,
    raw: {
      puffs: puffs.length,
      grams: r1(grams),
      "gap between puffs (ms)": Math.round(mean(gaps)),
      "gap spread (CV)": r2(cv(gaps)),
      "in the bowl (%)": pct(inShare),
      clumps,
    },
    tip: pickTip("sift", scores, clumps >= 3 ? "clumps" : undefined),
  };
}

// ---------------------------------------------------------------------------
// Step 2 · Heat water (2a catch the temperature, 2b pour to the line)

export interface Needle {
  /** °F at time t. */
  at: (t: number) => number;
  /** Signed ms from the nearest moment the needle crossed `centerF` (negative = early). */
  errorAt: (t: number, centerF: number) => number;
}

export function needle(relaxed: boolean): Needle {
  const T = tune(WATER, relaxed);
  const [lo, hi] = T.scaleF;
  const dur = (i: number) => Math.max(T.minCycleMs, T.firstCycleMs * (1 - T.speedUp) ** i);
  /** The cycle holding t: its index, start and length. */
  const cycleAt = (t: number) => {
    let i = 0;
    let s = 0;
    while (t >= s + dur(i)) { s += dur(i); i++; }
    return { i, s, d: dur(i) };
  };
  return {
    at(t) {
      if (t <= 0) return lo;
      const { s, d } = cycleAt(t);
      const u = (t - s) / d;
      return lo + (hi - lo) * (u < 0.5 ? u * 2 : 2 - u * 2);
    },
    errorAt(t, centerF) {
      const f = (centerF - lo) / (hi - lo);
      const { i, s, d } = cycleAt(Math.max(0, t));
      // Crossings in this cycle and its neighbors: going up at f/2 of a cycle, coming down at 1 − f/2.
      const cycles = [{ s, d }, { s: s + d, d: dur(i + 1) }];
      if (i > 0) cycles.push({ s: s - dur(i - 1), d: dur(i - 1) });
      let best = Infinity;
      for (const c of cycles) {
        for (const x of [c.s + (c.d * f) / 2, c.s + c.d * (1 - f / 2)]) if (Math.abs(t - x) < Math.abs(best)) best = t - x;
      }
      return best;
    },
  };
}

export interface Catch { t: number; f: number; err: number; inBand: boolean }
export interface WaterState extends Score {
  phase: "catch" | "pour" | "done";
  catches: Catch[];
  band: readonly [number, number, number];
  bandPad: number;
  ml: number;
  line: number;
  pouring: boolean;
  finished: boolean;
  needle: Needle;
}

export function waterSim(trace: Trace, o: ScoreOpts, now = lastT(trace)): WaterState {
  const T = tune(WATER, o.relaxed);
  const band = T.bands[o.drink];
  const pad = "bandPadF" in T ? (T.bandPadF as number) : 0;
  const line = o.drink === "usucha" ? T.fillMl.usucha : T.fillMl.latte;
  const n = needle(o.relaxed);

  const catches: Catch[] = [];
  const holds: { a: number; b: number; open: boolean }[] = [];
  let phase: WaterState["phase"] = "catch";
  let holdStart: number | null = null;
  for (const e of trace.events) {
    const press = e.k === "down" || isKeyDown(e, " ");
    const release = e.k === "up" || e.k === "cancel" || isKeyUp(e, " ");
    if (phase === "catch") {
      if (press) {
        const f = n.at(e.t);
        catches.push({ t: e.t, f, err: n.errorAt(e.t, band[2]), inBand: f >= band[0] - pad && f <= band[1] + pad });
        if (catches.length >= T.catches) phase = "pour";
      } else if (e.k === "mark" && e.name === "pour" && catches.length) phase = "pour";
    } else if (press && holdStart === null) holdStart = e.t;
    else if (release && holdStart !== null) { holds.push({ a: holdStart, b: e.t, open: false }); holdStart = null; }
  }
  if (holdStart !== null) holds.push({ a: holdStart, b: Math.max(holdStart, now), open: true });

  // Fill: the stream thins as the bowl nears the line, like a real kettle.
  let ml = 0;
  let finished = false;
  let pouring = false;
  for (const { a, b, open } of holds) {
    for (let t = a; t < b && ml < line * 2; t += STEP_MS) {
      const thin = ml < line ? clamp((line - ml) / T.thinWithinMl, T.thinMin, 1) : T.thinMin;
      ml += (T.pourMlPerS * thin * Math.min(STEP_MS, b - t)) / 1000;
    }
    // Let go once the bowl is about half full (an early tap just pauses), or it overflows.
    if ((!open && ml >= line * T.doneAtShare) || ml >= line * 2) { finished = true; break; }
    pouring = open;
  }
  if (finished) phase = "done";

  const best = catches.length ? Math.min(...catches.map((c) => Math.abs(c.err))) : null;
  const scores = {
    timing: best === null ? null : rangeScore(best, T.timingMs),
    fill: ml > 0 ? rangeScore(Math.abs(ml - line) / line, T.fillErr) : null,
  };
  const raw: Record<string, number | string> = {};
  catches.forEach((c, i) => {
    const f = Math.round(c.f);
    raw[`catch ${i + 1}`] = `${f} °F / ${fToC(f)} °C, ${Math.abs(Math.round(c.err))} ms ${c.err < 0 ? "early" : "late"}`;
  });
  if (best !== null) raw["best catch (ms off center)"] = Math.round(best);
  raw["water (ml)"] = r1(ml);
  raw["fill line (ml)"] = line;
  return { phase, catches, band, bandPad: pad, ml, line, pouring, finished, needle: n, scores, raw, tip: pickTip("water", scores) };
}

// ---------------------------------------------------------------------------
// Step 3 · Whisk (and the usucha foam swirl)

export interface WhiskState extends Score {
  /** 0..1 */
  foam: number;
  phase: "whisk" | "swirl" | "lift" | "done";
  finished: boolean;
  /** Usucha: foam circles drawn so far, in turns. */
  swirlTurns: number;
  /** When the current hold near the center (or of Space) began, if one is going on. */
  holdSince: number | null;
  swings: number;
}

interface Swing { t: number; dur: number; amp: number }

/**
 * Steps of motion around a center: signed angle, radius and time. Only motion that goes around the center
 * counts, not toward or away from it, and jumps are ignored, so a zigzag through the middle adds nothing.
 */
function circleSteps(pts: readonly Point[], cx: number, cy: number, minR: number, maxR = Infinity) {
  const steps: { t: number; r: number; da: number; dt: number }[] = [];
  let prev: { a: number; r: number; t: number } | null = null;
  for (const p of pts) {
    const r = Math.hypot(p.x - cx, p.y - cy);
    if (r < minR || r > maxR) { prev = null; continue; }
    const a = Math.atan2(p.y - cy, p.x - cx);
    if (prev) {
      const da = wrap(a - prev.a);
      const around = Math.abs(da) * r;
      if (Math.abs(da) <= 0.35 && around >= 1.5 * Math.abs(r - prev.r)) steps.push({ t: p.t, r, da, dt: p.t - prev.t });
    }
    prev = { a, r, t: p.t };
  }
  return steps;
}

/** Roundness and steadiness of circles: radius spread and angular-speed spread. */
function circleScores(steps: { r: number; da: number; dt: number }[], ranges: { radiusCv: Range; speedCv: Range }) {
  const speeds = steps.filter((s) => s.dt > 0).map((s) => Math.abs(s.da) / s.dt);
  const rCv = cv(steps.map((s) => s.r));
  const sCv = cv(speeds);
  return { rCv, sCv, round: rangeScore(rCv, ranges.radiusCv), steady: rangeScore(sCv, ranges.speedCv) };
}

const KEY_CIRCLE = ["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft"];

export function whiskSim(trace: Trace, o: ScoreOpts, now = lastT(trace)): WhiskState {
  const T = tune(WHISK, o.relaxed);
  const S = tune(SWIRL, o.relaxed);
  const g = whiskGeo(trace);
  const usucha = o.drink === "usucha";
  const needed = T.foamNeeded + T.perClump * (o.clumps ?? 0);
  const [, slowGap] = T.paceGapMs;
  const pace = (dur: number) => (dur <= slowGap ? 1 : (slowGap / dur) ** 2);
  const inBowl = (p: Point) => Math.hypot(p.x - g.cx, p.y - g.cy) <= g.r;
  const nearCenter = (p: Point) => Math.hypot(p.x - g.cx, p.y - g.cy) <= T.centerR;

  let foam = 0;
  // Changed inside fill() too, so TypeScript mustn't narrow it.
  let phase = "whisk" as WhiskState["phase"];
  let finished = false;
  const swings: Swing[] = [];
  const keySwings: number[] = [];
  let pointsIn = 0;
  let pointsAll = 0;
  let whiskStart: number | null = null;
  let whiskEnd = 0;
  let swirlAngle = 0;
  const swirlSteps: { t: number; r: number; da: number; dt: number }[] = [];
  const swirlKeyGaps: number[] = [];
  let swirlKeyGood = 0;
  let swirlKeyAll = 0;
  let holdSince: number | null = null;

  let units = 0;
  const fill = (gain: number, t: number) => {
    units += gain;
    foam = Math.min(1, units / needed);
    whiskEnd = t;
    if (units >= needed - 1e-6) { foam = 1; phase = usucha ? "swirl" : "lift"; }
  };

  // One timeline: strokes (as resampled paths) and keys, by start time.
  type Item = { t: number; pts?: Point[]; open?: boolean; e?: KeySample };
  const items: Item[] = [
    ...strokes(trace).map((s) => ({ t: s.points[0]!.t, pts: resample(s.points), open: s.open })),
    ...trace.events.filter((e): e is KeySample => e.k === "keydown" || e.k === "keyup").map((e) => ({ t: e.t, e })),
  ].sort((a, b) => a.t - b.t);

  let lastArrow: { key: string; t: number } | null = null;
  let lastCircleKey: { idx: number; t: number } | null = null;
  let spaceDown: number | null = null;

  for (const it of items) {
    if (finished) break;
    if (it.e) {
      const e = it.e;
      if (e.k === "keydown" && (e.key === "ArrowLeft" || e.key === "ArrowRight") && phase === "whisk") {
        whiskStart ??= e.t;
        if (lastArrow && lastArrow.key !== e.key) {
          const dur = e.t - lastArrow.t;
          keySwings.push(dur);
          fill(pace(dur), e.t);
        }
        lastArrow = { key: e.key, t: e.t };
      } else if (e.k === "keydown" && phase === "swirl" && KEY_CIRCLE.includes(e.key)) {
        const idx = KEY_CIRCLE.indexOf(e.key);
        if (lastCircleKey) {
          const step = (idx - lastCircleKey.idx + 4) % 4;
          swirlKeyAll++;
          if (step === 1 || step === 3) {
            const da = step === 1 ? Math.PI / 2 : -Math.PI / 2;
            if (swirlAngle === 0 || Math.sign(da) === Math.sign(swirlAngle)) swirlKeyGood++;
            swirlAngle += da;
            swirlKeyGaps.push(e.t - lastCircleKey.t);
          }
        }
        lastCircleKey = { idx, t: e.t };
        if (Math.abs(swirlAngle) >= T.swirlTurns * Math.PI * 2 - 1e-9) phase = "lift";
      } else if (e.key === " " && phase === "lift") {
        if (e.k === "keydown") spaceDown = e.t;
        else if (spaceDown !== null) {
          if (e.t - spaceDown >= T.liftHoldMs) { finished = true; phase = "done"; }
          spaceDown = null;
        }
      }
      continue;
    }

    const pts = it.pts!;
    // Whisking: each swing between turns adds foam if it's brisk, straight (a zigzag, not a circle) and in the bowl.
    let startIdx = 0;
    if (phase === "whisk") {
      whiskStart ??= pts[0]!.t;
      const turns = turnsX(pts, T.turnPx);
      let anchor = 0;
      for (const turn of turns) {
        const seg = pts.slice(anchor, turn.i + 1);
        const a = pts[anchor]!;
        const amp = Math.abs(turn.x - a.x);
        if (amp >= T.minSwingPx) {
          let path = 0;
          for (let k = 1; k < seg.length; k++) path += Math.hypot(seg[k]!.x - seg[k - 1]!.x, seg[k]!.y - seg[k - 1]!.y);
          const straight = path > 0 ? Math.hypot(turn.x - a.x, pts[turn.i]!.y - a.y) / path : 1;
          const [sBest, sWorst] = T.straight;
          const shape = T.circleGain + (1 - T.circleGain) * clamp((straight - sWorst) / (sBest - sWorst), 0, 1);
          const inside = seg.filter(inBowl).length / seg.length;
          const dur = turn.t - a.t;
          swings.push({ t: turn.t, dur, amp });
          fill(pace(dur) * shape * inside, turn.t);
        }
        anchor = turn.i;
        if (phase !== "whisk") break;
      }
      startIdx = phase === "whisk" ? pts.length : anchor;
      const counted = pts.slice(0, phase === "whisk" ? pts.length : anchor + 1);
      pointsAll += counted.length;
      pointsIn += counted.filter(inBowl).length;
    }

    let rest = pts.slice(startIdx);
    if (phase === "swirl" && rest.length) {
      const steps = circleSteps(rest, g.cx, g.cy, T.swirlMinR, g.r);
      let k = 0;
      for (; k < steps.length; k++) {
        swirlSteps.push(steps[k]!);
        swirlAngle += steps[k]!.da;
        if (Math.abs(swirlAngle) >= T.swirlTurns * Math.PI * 2) break;
      }
      if (k < steps.length) {
        phase = "lift";
        const tDone = steps[k]!.t;
        rest = rest.filter((p) => p.t >= tDone);
      } else rest = [];
    }

    if (phase === "lift" && rest.length) {
      // Slow down, hold near the center, then lift.
      holdSince = null;
      for (const p of rest) {
        if (nearCenter(p)) holdSince ??= p.t;
        else holdSince = null;
      }
      const end = rest[rest.length - 1]!;
      if (!it.open && holdSince !== null && end.t - holdSince >= T.liftHoldMs) { finished = true; phase = "done"; }
      if (!it.open) holdSince = null;
    }
  }
  if (spaceDown !== null && phase === "lift") holdSince = spaceDown;
  if (holdSince !== null && now < holdSince) holdSince = now;

  // Measures, from the whisking part only.
  const durs = [...swings.map((s) => s.dur), ...keySwings];
  const usedPointer = swings.length > 0;
  const scores: Record<string, number | null> = {
    rhythm: durs.length >= 3 ? rangeScore(cv(durs), T.rhythmCv) : null,
    range: usedPointer && swings.length >= 3 ? rangeScore(cv(swings.map((s) => s.amp)), T.rangeCv) : null,
    control: usedPointer && pointsAll ? rangeScore(pointsIn / pointsAll, T.control) : null,
  };
  const raw: Record<string, number | string> = {
    "foam (%)": pct(foam),
    "turns counted": durs.length,
    "turns per second": whiskStart !== null && whiskEnd > whiskStart ? r1((durs.length * 1000) / (whiskEnd - whiskStart)) : 0,
    "turn gap spread (CV)": r2(cv(durs)),
  };
  if (usedPointer) {
    raw["stroke width (px)"] = Math.round(mean(swings.map((s) => s.amp)));
    raw["width spread (CV)"] = r1(cv(swings.map((s) => s.amp)) * 100) / 100;
    raw["inside the bowl (%)"] = pointsAll ? pct(pointsIn / pointsAll) : 0;
  }
  if (o.clumps) raw["clumps to break up"] = o.clumps;
  if (usucha) {
    if (swirlSteps.length) {
      // Measure the circling itself: walk back from the end until the circles add up (leftover zigzag
      // strokes from just after the foam filled don't count).
      const dir = Math.sign(swirlAngle) || 1;
      const goal = T.swirlTurns * Math.PI * 2 * 0.9;
      const used: typeof swirlSteps = [];
      let acc = 0;
      for (let k = swirlSteps.length - 1; k >= 0 && acc < goal; k--) {
        const st = swirlSteps[k]!;
        if (Math.sign(st.da) === dir) { used.push(st); acc += Math.abs(st.da); }
      }
      const c = circleScores(used, S);
      scores.steadiness = Math.round((c.round + c.steady) / 2);
      raw["foam circle radius spread (CV)"] = r2(c.rCv);
      raw["foam circle speed spread (CV)"] = r2(c.sCv);
    } else if (swirlKeyGaps.length >= 2) {
      const order = swirlKeyAll ? swirlKeyGood / swirlKeyAll : 0;
      scores.steadiness = Math.round((rangeScore(cv(swirlKeyGaps), S.speedCv) + rangeScore(order, [1, 0.5])) / 2);
      raw["foam circle key gap spread (CV)"] = r2(cv(swirlKeyGaps));
    } else scores.steadiness = null;
  }
  return {
    foam, phase, finished, holdSince, swings: durs.length,
    swirlTurns: Math.abs(swirlAngle) / (Math.PI * 2),
    scores, raw, tip: pickTip("whisk", scores),
  };
}

// ---------------------------------------------------------------------------
// Step 4 · Pour

export interface PourState extends Score {
  /** 0..1 of the drink poured. */
  poured: number;
  /** Current pour speed, 0..1 (0 when not pouring). */
  speed: number;
  /** Keyboard speed setting, 0..1. */
  keySpeed: number;
  pouring: boolean;
  finished: boolean;
  slow: Range;
}

export function pourSim(trace: Trace, o: ScoreOpts, now = lastT(trace)): PourState {
  const T = tune(POUR, o.relaxed);
  const samples: { t: number; v: number; inRamp: boolean }[] = [];

  // Pointer: drag distance from the press sets the speed.
  let pointerDown = false;
  for (const s of strokes(trace)) {
    // A finger held still sends no events: carry a live stroke on to now.
    const last = s.points[s.points.length - 1]!;
    const pts = resample(s.open && now > last.t ? [...s.points, { ...last, t: now }] : s.points);
    if (s.open) pointerDown = true;
    const p0 = pts[0]!;
    for (const p of pts) samples.push({ t: p.t, v: clamp(Math.hypot(p.x - p0.x, p.y - p0.y) / T.maxDragPx, 0, 1), inRamp: p.t - p0.t < T.rampMs });
  }
  // Keyboard: hold Space to pour, ↑ / ↓ set the speed.
  let keySpeed = T.keyStart;
  const speedAt: { t: number; v: number }[] = [{ t: -Infinity, v: keySpeed }];
  let spaceDown: number | null = null;
  const keyHolds: [number, number][] = [];
  for (const e of trace.events) {
    const arrow = keyDown(e, "ArrowUp", "ArrowDown");
    if (arrow) {
      keySpeed = clamp(Math.round((keySpeed + (arrow === "ArrowUp" ? T.keyStep : -T.keyStep)) * 100) / 100, 0, 1);
      speedAt.push({ t: e.t, v: keySpeed });
    } else if (isKeyDown(e, " ")) spaceDown ??= e.t;
    else if (isKeyUp(e, " ") && spaceDown !== null) { keyHolds.push([spaceDown, e.t]); spaceDown = null; }
  }
  const keyOpen = spaceDown !== null;
  if (spaceDown !== null) keyHolds.push([spaceDown, Math.max(spaceDown, now)]);
  for (const [a, b] of keyHolds) {
    for (let t = a; t <= b; t += STEP_MS) {
      let v = 0;
      for (const s of speedAt) if (s.t <= t) v = s.v;
      samples.push({ t, v, inRamp: t - a < T.rampMs });
    }
  }
  samples.sort((a, b) => a.t - b.t);

  let poured = 0;
  let finished = false;
  const measured: number[] = [];
  for (const s of samples) {
    poured += (s.v * T.fillPerS * STEP_MS) / 1000;
    if (!s.inRamp && s.v > 0.02) measured.push(s.v);
    if (poured >= 1) { poured = 1; finished = true; break; }
  }

  const pouring = !finished && (keyOpen || pointerDown);
  const last = samples[samples.length - 1];
  const wob = std(measured);
  const inSlow = measured.length ? measured.filter((v) => v >= T.slow[0] && v <= T.slow[1]).length / measured.length : 0;
  const scores = {
    steadiness: measured.length >= 10 ? Math.round((rangeScore(wob, T.wobble) + rangeScore(inSlow, T.inSlow)) / 2) : null,
  };
  return {
    poured, finished, pouring, keySpeed, slow: T.slow,
    speed: pouring && last ? last.v : 0,
    scores,
    raw: {
      "poured (%)": pct(poured),
      "pour time (s)": r1((measured.length * STEP_MS) / 1000),
      "speed wobble (std)": r2(wob),
      "time in the slow band (%)": pct(inSlow),
      "average speed (%)": pct(mean(measured)),
    },
    tip: pickTip("pour", scores),
  };
}

// ---------------------------------------------------------------------------
// Step 5 · Swirl

export interface SwirlState extends Score {
  /** Turns drawn so far. */
  turns: number;
  finished: boolean;
}

export function swirlSim(trace: Trace, o: ScoreOpts): SwirlState {
  const T = tune(SWIRL, o.relaxed);
  const g = swirlGeo(trace);
  const goal = T.turns * Math.PI * 2;
  let angle = 0;
  let finished = false;
  const steps: { t: number; r: number; da: number; dt: number }[] = [];
  const keyGaps: number[] = [];
  let keyGood = 0;
  let keyAll = 0;

  type Item = { t: number; pts?: Point[]; e?: KeySample };
  const items: Item[] = [
    ...strokes(trace).map((s) => ({ t: s.points[0]!.t, pts: resample(s.points) })),
    ...trace.events.filter((e): e is KeySample => e.k === "keydown" && KEY_CIRCLE.includes(e.key)).map((e) => ({ t: e.t, e })),
  ].sort((a, b) => a.t - b.t);
  let lastKey: { idx: number; t: number } | null = null;

  for (const it of items) {
    if (finished) break;
    if (it.e) {
      const idx = KEY_CIRCLE.indexOf(it.e.key);
      if (lastKey) {
        const step = (idx - lastKey.idx + 4) % 4;
        keyAll++;
        if (step === 1 || step === 3) {
          const da = step === 1 ? Math.PI / 2 : -Math.PI / 2;
          if (angle === 0 || Math.sign(da) === Math.sign(angle)) keyGood++;
          angle += da;
          keyGaps.push(it.e.t - lastKey.t);
        }
      }
      lastKey = { idx, t: it.e.t };
    } else {
      for (const s of circleSteps(it.pts!, g.cx, g.cy, T.minR, g.r * 1.4)) {
        steps.push(s);
        angle += s.da;
        if (Math.abs(angle) >= goal) break;
      }
    }
    if (Math.abs(angle) >= goal - 1e-9) finished = true;
  }

  const scores: Record<string, number | null> = { flow: null };
  const raw: Record<string, number | string> = { "turns drawn": r1(Math.abs(angle) / (Math.PI * 2)) };
  if (steps.length >= 10) {
    const c = circleScores(steps, T);
    scores.flow = Math.round((c.round + c.steady) / 2);
    raw["radius (px)"] = Math.round(mean(steps.map((s) => s.r)));
    raw["radius spread (CV)"] = r2(c.rCv);
    raw["speed spread (CV)"] = r2(c.sCv);
  } else if (keyGaps.length >= 2) {
    const order = keyAll ? keyGood / keyAll : 0;
    scores.flow = Math.round((rangeScore(cv(keyGaps), T.speedCv) + rangeScore(order, [1, 0.5])) / 2);
    raw["key gap spread (CV)"] = r2(cv(keyGaps));
    raw["keys in circle order (%)"] = pct(order);
  }
  return { turns: Math.abs(angle) / (Math.PI * 2), finished, scores, raw, tip: pickTip("swirl", scores) };
}

// ---------------------------------------------------------------------------
// Registry: score any step's trace (used at the end of a step and by ?replay).

export const SCORERS: Record<StepId, (trace: Trace, o: ScoreOpts) => Score & { finished: boolean }> = {
  sift: siftSim,
  water: (t, o) => waterSim(t, o),
  whisk: (t, o) => whiskSim(t, o),
  pour: (t, o) => pourSim(t, o),
  swirl: swirlSim,
};

/** Score a saved trace with the context it was recorded in (drink, Relaxed, clumps). */
export function scoreTrace(step: StepId, trace: Trace, fallback: Partial<ScoreOpts> = {}): Score & { finished: boolean } {
  const c = trace.ctx ?? {};
  const drink = (c.drink as Drink | undefined) ?? fallback.drink ?? "matcha-iced";
  return SCORERS[step](trace, {
    drink,
    relaxed: c.relaxed ?? fallback.relaxed ?? false,
    seed: trace.seed ?? fallback.seed ?? 0,
    clumps: c.clumps ?? fallback.clumps ?? 0,
  });
}

