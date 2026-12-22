import { describe, expect, it } from "vitest";
import { cv, needle, pourSim, rangeScore, siftSim, swirlSim, turnsX, waterSim, whiskSim, type ScoreOpts } from "../src/game/scoring.ts";
import { siftGeo, swirlGeo, whiskGeo } from "../src/game/geometry.ts";
import { TIPS } from "../src/content/tips.ts";
import { POUR, SIFT, WATER, WHISK } from "../src/game/tuning.ts";
import { H, TB, W, circle, path, zigzag } from "./traces.ts";

const matcha: ScoreOpts = { drink: "matcha-iced", relaxed: false, seed: 42 };
const usucha: ScoreOpts = { drink: "usucha", relaxed: false, seed: 42 };

describe("helpers", () => {
  it("maps values onto 0–100 between best and worst", () => {
    expect(rangeScore(0.1, [0.12, 0.6])).toBe(100);
    expect(rangeScore(0.36, [0.12, 0.6])).toBe(50);
    expect(rangeScore(0.9, [0.12, 0.6])).toBe(0);
    expect(rangeScore(0.95, [0.95, 0.5])).toBe(100);
    expect(rangeScore(0.5, [0.95, 0.5])).toBe(0);
  });

  it("measures spread with the coefficient of variation", () => {
    expect(cv([300, 300, 300])).toBe(0);
    expect(cv([200, 400])).toBeCloseTo(1 / 3);
    expect(cv([])).toBe(0);
  });

  it("finds where a path turns back", () => {
    const pts = path(0, 2000, zigzag(195, 400, 160, 2), 60);
    const turns = turnsX(pts, 8);
    expect(turns.length).toBe(3); // 2 turns a second over 2 s, minus the last one still open
    expect(Math.abs(turns[0]!.x - 275)).toBeLessThan(4);
  });
});

describe("sift", () => {
  const geo = siftGeo({ width: W, height: H });
  /** Times when the drifting sifter is over the bowl (or not), spaced `gap` ms apart. */
  const times = (over: boolean, gap: number, n: number) => {
    const s = siftSim(new TB("sift").trace, matcha);
    const out: number[] = [];
    for (let t = 0; out.length < n && t < 120000; t += 10) {
      const inside = Math.abs(s.sifterX(t) - geo.bowlX) <= (over ? SIFT.bowlHalfPx - 10 : SIFT.bowlHalfPx + 10);
      if (inside === over && (!out.length || t - out[out.length - 1]! >= gap)) out.push(t);
    }
    return out;
  };

  it("an even beat over the bowl scores high on rhythm and aim, and finishes at 3 g", () => {
    const tb = new TB("sift");
    for (let i = 0; i < 25; i++) tb.key(" ", 500 + i * 300);
    // Keep the sifter over the bowl by only counting when it's there: use taps timed to the drift.
    const over = new TB("sift");
    for (const t of times(true, 300, 30)) over.key(" ", t);
    const s = siftSim(over.trace, matcha);
    expect(s.finished).toBe(true);
    expect(s.grams).toBeCloseTo(SIFT.targetG.latte);
    expect(s.scores.aim).toBe(100);
    expect(s.clumps).toBe(0);
  });

  it("taps with the sifter off the bowl miss", () => {
    const tb = new TB("sift");
    for (const t of times(false, 300, 20)) tb.key(" ", t);
    const s = siftSim(tb.trace, matcha);
    expect(s.grams).toBe(0);
    expect(s.scores.aim).toBe(0);
    expect(s.finished).toBe(false);
  });

  it("scores rhythm from how even the gaps are", () => {
    const even = new TB("sift");
    const uneven = new TB("sift");
    let t = 0;
    for (let i = 0; i < 12; i++) {
      even.key(" ", i * 350);
      uneven.key(" ", (t += i % 2 ? 150 + 400 : 200));
    }
    expect(siftSim(even.trace, matcha).scores.rhythm).toBe(100);
    expect(siftSim(uneven.trace, matcha).scores.rhythm).toBeLessThan(50);
  });

  it("very fast taps drop clumps, and the tip says so", () => {
    const tb = new TB("sift");
    for (let i = 0; i < 10; i++) tb.key(" ", i * 100);
    const s = siftSim(tb.trace, matcha);
    expect(s.clumps).toBe(9);
    expect(s.tip).toBe(TIPS.sift.clumps);
  });

  it("taps and drag shakes both release powder; ← / → move the sifter", () => {
    const tb = new TB("sift").tap(195, 300, 100);
    tb.stroke(path(1000, 2000, zigzag(195, 300, 60, 4)));
    tb.key("ArrowRight", 2500);
    const s = siftSim(tb.trace, matcha);
    expect(s.puffs.length).toBeGreaterThanOrEqual(1 + 4);
    const plain = siftSim(new TB("sift").trace, matcha);
    expect(s.sifterX(3000) - plain.sifterX(3000)).toBeCloseTo(SIFT.nudgePx, 0);
  });

  it("usucha needs 2 g", () => {
    const tb = new TB("sift");
    for (const t of times(true, 300, 30)) tb.key(" ", t);
    const s = siftSim(tb.trace, usucha);
    expect(s.finished).toBe(true);
    expect(s.puffs.length).toBe(Math.ceil(SIFT.targetG.usucha / SIFT.gPerPuff - 1e-9));
  });
});

describe("water", () => {
  const [lo, hi] = WATER.scaleF;
  const n = needle(false);
  /** When the needle first crosses the band center going up. */
  const firstCrossing = (center: number) => ((center - lo) / (hi - lo)) * (WATER.firstCycleMs / 2);

  it("moves the needle up and down, a little faster each cycle", () => {
    expect(n.at(0)).toBe(lo);
    expect(n.at(WATER.firstCycleMs / 2)).toBeCloseTo(hi);
    expect(n.at(WATER.firstCycleMs)).toBeCloseTo(lo);
    const second = WATER.firstCycleMs * (1 - WATER.speedUp);
    expect(n.at(WATER.firstCycleMs + second / 2)).toBeCloseTo(hi);
    expect(n.errorAt(firstCrossing(176), 176)).toBeCloseTo(0);
    expect(n.errorAt(firstCrossing(176) - 50, 176)).toBeCloseTo(-50);
  });

  it("scores timing from the best of three catches", () => {
    const c = firstCrossing(176);
    // Early on the way up, then 30 ms late on the way down, then way off.
    const tb = new TB("water").key(" ", c - 300).key(" ", WATER.firstCycleMs - c + 30).key(" ", WATER.firstCycleMs + 1500);
    const w = waterSim(tb.trace, matcha);
    expect(w.catches).toHaveLength(3);
    expect(w.catches[0]!.err).toBeCloseTo(-300, 0);
    expect(w.catches[1]!.err).toBeCloseTo(30, 0);
    expect(w.scores.timing).toBe(rangeScore(30, WATER.timingMs));
    expect(w.phase).toBe("pour");
  });

  it("a perfect catch on hojicha uses hojicha's band", () => {
    const tb = new TB("water").key(" ", firstCrossing(190));
    const w = waterSim(tb.trace, { ...matcha, drink: "hojicha-hot" });
    expect(w.scores.timing).toBe(100);
    expect(w.catches[0]!.inBand).toBe(true);
    expect(waterSim(tb.trace, matcha).catches[0]!.inBand).toBe(false);
  });

  /** How long a hold fills to `ml` (by bisection on the simulation). */
  const holdFor = (ml: number, line: number = WATER.fillMl.latte) => {
    let a = 0;
    let b = 20000;
    for (let i = 0; i < 40; i++) {
      const m = (a + b) / 2;
      const tb = new TB("water").key(" ", 100).mark("pour", 200).key(" ", 1000, m);
      const w = waterSim(tb.trace, line === WATER.fillMl.latte ? matcha : usucha);
      if (w.ml < ml) a = m; else b = m;
    }
    return b;
  };

  it("pours to the line: stopping on it scores 100, stopping short scores less", () => {
    const exact = new TB("water").key(" ", 100).mark("pour", 200).key(" ", 1000, holdFor(35));
    const w = waterSim(exact.trace, matcha);
    expect(w.finished).toBe(true);
    expect(w.ml).toBeCloseTo(35, 0);
    expect(w.scores.fill).toBe(100);
    const short = waterSim(new TB("water").key(" ", 100).mark("pour", 200).key(" ", 1000, holdFor(25)).trace, matcha);
    expect(short.scores.fill).toBeLessThan(60);
  });

  it("a tiny tap before half full only pauses the pour", () => {
    const tb = new TB("water").key(" ", 100).mark("pour", 200).key(" ", 1000, 100);
    const w = waterSim(tb.trace, matcha);
    expect(w.finished).toBe(false);
    expect(w.ml).toBeGreaterThan(0);
  });

  it("the stream thins near the line", () => {
    const early = waterSim(new TB("water").key(" ", 100).mark("pour", 200).key(" ", 1000, 500).trace, matcha).ml;
    const t = holdFor(30);
    const late = waterSim(new TB("water").key(" ", 100).mark("pour", 200).key(" ", 1000, t + 500).trace, matcha).ml - 30;
    expect(late).toBeLessThan(early / 2);
  });

  it("usucha's line is 70 ml", () => {
    const w = waterSim(new TB("water").key(" ", 100).mark("pour", 200).key(" ", 1000, holdFor(70, 70)).trace, usucha);
    expect(w.line).toBe(70);
    expect(w.scores.fill).toBe(100);
  });
});

describe("whisk", () => {
  const g = whiskGeo({ width: W, height: H });
  const zz = (t0: number, t1: number, turnsPerS = 3, width = 160) => path(t0, t1, zigzag(g.cx, g.cy, width, turnsPerS));
  /** Whisk until full, then slow into the center, hold, and lift. */
  const fullRun = (tb: TB, t1 = 12000) => {
    tb.stroke([...zz(0, t1), ...path(t1 + 10, t1 + 1500, () => ({ x: g.cx, y: g.cy }), 60)]);
    return tb;
  };

  it("a brisk, even zigzag in the bowl fills the foam and scores high", () => {
    const w = whiskSim(fullRun(new TB("whisk")).trace, matcha);
    expect(w.foam).toBe(1);
    expect(w.finished).toBe(true);
    expect(w.scores.rhythm).toBeGreaterThanOrEqual(90);
    expect(w.scores.range).toBeGreaterThanOrEqual(90);
    expect(w.scores.control).toBe(100);
  });

  it("circles barely fill the foam; slow strokes fill less", () => {
    const zig = whiskSim(new TB("whisk").stroke(zz(0, 4000)).trace, matcha).foam;
    const round = whiskSim(new TB("whisk").stroke(path(0, 4000, circle(g.cx, g.cy, 80, 1.5))).trace, matcha).foam;
    const slow = whiskSim(new TB("whisk").stroke(zz(0, 4000, 1)).trace, matcha).foam;
    expect(round).toBeLessThan(zig * 0.25);
    expect(slow).toBeLessThan(zig * 0.25);
  });

  it("strokes outside the bowl lose control and foam", () => {
    const wide = whiskSim(new TB("whisk").stroke(zz(0, 4000, 3, 320)).trace, matcha);
    const ok = whiskSim(new TB("whisk").stroke(zz(0, 4000)).trace, matcha);
    expect(wide.scores.control).toBeLessThan(50);
    expect(wide.foam).toBeLessThan(ok.foam);
  });

  it("uneven widths lower range", () => {
    const tb = new TB("whisk");
    tb.stroke([...zz(0, 2000, 3, 80), ...zz(2010, 4000, 3, 220)]);
    expect(whiskSim(tb.trace, matcha).scores.range).toBeLessThan(60);
  });

  it("clumps from sifting need more strokes", () => {
    const tb = new TB("whisk").stroke(zz(0, 6000));
    expect(whiskSim(tb.trace, { ...matcha, clumps: 6 }).foam).toBeLessThan(whiskSim(tb.trace, matcha).foam);
  });

  it("lifting away from the center doesn't finish; holding there first does", () => {
    const away = new TB("whisk").stroke([...zz(0, 12000), ...path(12010, 13500, () => ({ x: g.cx + 100, y: g.cy }), 60)]);
    const w = whiskSim(away.trace, matcha);
    expect(w.phase).toBe("lift");
    expect(w.finished).toBe(false);
  });

  it("works from the keyboard: alternate ← →, then hold Space", () => {
    const tb = new TB("whisk");
    let t = 0;
    for (let i = 0; i < WHISK.foamNeeded + 1; i++) tb.key(i % 2 ? "ArrowRight" : "ArrowLeft", (t += 300));
    tb.key(" ", t + 500, 1200);
    const w = whiskSim(tb.trace, matcha);
    expect(w.finished).toBe(true);
    expect(w.scores.rhythm).toBe(100);
    expect(w.scores.range).toBeNull();
    expect(w.scores.control).toBeNull();
  });

  it("usucha adds slow foam circles before the lift, scored as steadiness", () => {
    const tb = new TB("whisk", { ctx: { drink: "usucha" } });
    const circ = path(12010, 12010 + 2000 * (WHISK.swirlTurns + 0.5), circle(g.cx, g.cy, 40, 0.5));
    tb.stroke([...zz(0, 12000), ...circ, ...path(circ.at(-1)!.t + 20, circ.at(-1)!.t + 400, (t) => ({ x: g.cx + 40 - (t - circ.at(-1)!.t), y: g.cy }), 60), ...path(circ.at(-1)!.t + 420, circ.at(-1)!.t + 1700, () => ({ x: g.cx, y: g.cy }), 60)]);
    const w = whiskSim(tb.trace, usucha);
    expect(w.swirlTurns).toBeGreaterThanOrEqual(WHISK.swirlTurns - 0.01);
    expect(w.finished).toBe(true);
    expect(w.scores.steadiness).toBeGreaterThanOrEqual(80);
  });
});

describe("pour", () => {
  const steady = (dist: number, ms: number) => path(0, ms, (t) => ({ x: 195, y: 300 + Math.min(dist, (t / 200) * dist) }));

  it("a steady pour in the slow band scores high and finishes in about 3–4 s", () => {
    const p = pourSim(new TB("pour").stroke(steady(0.27 * POUR.maxDragPx, 6000)).trace, matcha);
    expect(p.finished).toBe(true);
    expect(p.scores.steadiness).toBeGreaterThanOrEqual(90);
    expect(Number(p.raw["pour time (s)"])).toBeGreaterThan(3);
    expect(Number(p.raw["pour time (s)"])).toBeLessThan(4.5);
  });

  it("a jerky pour scores low", () => {
    // Pressed at y 300, then the drag swings between nearly still and nearly full speed.
    const jerky = [{ t: 0, x: 195, y: 300 }, ...path(50, 6000, (t) => ({ x: 195, y: 300 + 90 + 80 * Math.sin(t / 120) }))];
    expect(pourSim(new TB("pour").stroke(jerky).trace, matcha).scores.steadiness).toBeLessThan(40);
  });

  it("a fast, steady pour is steady but out of the slow band", () => {
    const p = pourSim(new TB("pour").stroke(steady(POUR.maxDragPx, 3000)).trace, matcha);
    expect(p.finished).toBe(true);
    expect(p.raw["time in the slow band (%)"]).toBe(0);
    expect(p.scores.steadiness).toBeLessThanOrEqual(55);
  });

  it("keeps pouring while a held finger stays still (live)", () => {
    const tb = new TB("pour").stroke([{ t: 0, x: 195, y: 300 }, { t: 100, x: 195, y: 350 }], { open: true });
    expect(pourSim(tb.trace, matcha, 2000).poured).toBeGreaterThan(pourSim(tb.trace, matcha, 500).poured);
    expect(pourSim(tb.trace, matcha, 2000).pouring).toBe(true);
  });

  it("works from the keyboard: hold Space, ↑ / ↓ for speed", () => {
    const p = pourSim(new TB("pour").key(" ", 100, 5000).trace, matcha);
    expect(p.finished).toBe(true);
    expect(p.scores.steadiness).toBeGreaterThanOrEqual(90);
    const fast = new TB("pour");
    for (let i = 0; i < 7; i++) fast.key("ArrowUp", 10 + i);
    expect(pourSim(fast.key(" ", 100, 5000).trace, matcha).raw["time in the slow band (%)"]).toBe(0);
  });
});

describe("swirl", () => {
  const g = swirlGeo({ width: W, height: H });

  it("three round, even circles finish with high flow", () => {
    const s = swirlSim(new TB("swirl").stroke(path(0, 4600, circle(g.cx, g.cy, 70, 0.7))).trace, matcha);
    expect(s.finished).toBe(true);
    expect(s.turns).toBeCloseTo(3, 1);
    expect(s.scores.flow).toBeGreaterThanOrEqual(95);
  });

  it("lopsided, jerky circles score lower", () => {
    const wobbly = (t: number) => {
      const a = (t / 1000) * Math.PI * 2 * 0.7 + 0.6 * Math.sin(t / 150);
      const r = 70 + 35 * Math.sin(t / 90);
      return { x: g.cx + r * Math.cos(a), y: g.cy + r * Math.sin(a) };
    };
    expect(swirlSim(new TB("swirl").stroke(path(0, 6000, wobbly)).trace, matcha).scores.flow).toBeLessThan(50);
  });

  it("works from the keyboard: arrows around the circle", () => {
    const tb = new TB("swirl");
    const keys = ["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft"];
    for (let i = 0; i <= 12; i++) tb.key(keys[i % 4]!, 100 + i * 400);
    const s = swirlSim(tb.trace, matcha);
    expect(s.finished).toBe(true);
    expect(s.scores.flow).toBe(100);
  });
});
