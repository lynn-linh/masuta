import { describe, expect, it } from "vitest";
import { TraceRecorder, presses, resample, sampleRate, strokes, type Point } from "../src/game/input.ts";

const rec = () => new TraceRecorder({ step: "test", width: 390, height: 844, now: 1000, startedAt: "2026-12-19T00:00:00Z" });

describe("TraceRecorder", () => {
  it("records times relative to the start and rounds to 0.1", () => {
    const r = rec();
    r.pointer("down", 1, 10.123, 20.456, "touch", 1016.666);
    r.pointer("up", 1, 10, 20, "touch", 1100);
    const t = r.finish();
    expect(t.events[0]).toEqual({ t: 16.7, k: "down", id: 1, x: 10.1, y: 20.5, p: "touch" });
    expect(t.events[1]?.t).toBe(100);
    expect(t).toMatchObject({ v: 1, step: "test", width: 390, height: 844 });
    expect(t).not.toHaveProperty("seed");
  });

  it("ignores moves and ups from pointers that aren't down (hover)", () => {
    const r = rec();
    expect(r.pointer("move", 1, 0, 0, "mouse", 1001)).toBe(false);
    expect(r.pointer("up", 1, 0, 0, "mouse", 1002)).toBe(false);
    expect(r.length).toBe(0);
    r.pointer("down", 1, 0, 0, "mouse", 1003);
    expect(r.isDown()).toBe(true);
    r.pointer("cancel", 1, 0, 0, "mouse", 1004);
    expect(r.isDown()).toBe(false);
  });

  it("records keys and keeps the seed", () => {
    const r = new TraceRecorder({ step: "water", width: 390, height: 844, now: 0, seed: 42 });
    r.key("keydown", " ", 250);
    r.key("keyup", " ", 400);
    const t = r.finish();
    expect(t.seed).toBe(42);
    expect(presses(t)).toEqual([250]);
  });

  it("finish() returns a copy that later events don't change", () => {
    const r = rec();
    r.pointer("down", 1, 0, 0, "pen", 1000);
    const t = r.finish();
    r.pointer("up", 1, 0, 0, "pen", 1010);
    expect(t.events).toHaveLength(1);
    expect(JSON.parse(JSON.stringify(t))).toEqual(t);
  });
});

describe("strokes", () => {
  it("splits on down/up, keeps pointers apart and marks cancels", () => {
    const r = rec();
    r.pointer("down", 1, 0, 0, "touch", 1000);
    r.pointer("down", 2, 50, 50, "touch", 1005);
    r.pointer("move", 1, 5, 0, "touch", 1010);
    r.pointer("move", 1, 5, 0, "touch", 1010); // duplicate coalesced sample
    r.pointer("cancel", 2, 55, 50, "touch", 1015);
    r.pointer("up", 1, 10, 0, "touch", 1020);
    r.pointer("down", 1, 0, 0, "touch", 1100); // still open at the end
    const s = strokes(r.finish());
    expect(s.map((x) => [x.id, x.points.length, x.cancelled])).toEqual([
      [1, 3, false],
      [2, 2, true],
      [1, 1, false],
    ]);
  });

  it("counts taps from pointer downs and Space", () => {
    const r = rec();
    r.pointer("down", 1, 0, 0, "mouse", 1100);
    r.pointer("up", 1, 0, 0, "mouse", 1150);
    r.key("keydown", " ", 1300);
    r.key("keydown", "ArrowLeft", 1400);
    expect(presses(r.finish())).toEqual([100, 300]);
  });
});

/** A zigzag across the bowl, sampled at a given rate (with a little jitter in timing). */
function zigzag(hz: number, ms = 1000, jitter = 0): Point[] {
  const out: Point[] = [];
  const dt = 1000 / hz;
  for (let i = 0; i * dt <= ms; i++) {
    const t = i === 0 ? 0 : Math.min(ms, i * dt + (i % 2 ? jitter : -jitter));
    out.push({ t, x: 195 + 80 * Math.sin((t / 1000) * 2 * Math.PI * 3), y: 400 + t * 0.05 });
  }
  return out;
}

describe("resample", () => {
  it("handles empty and single-point strokes", () => {
    expect(resample([])).toEqual([]);
    expect(resample([{ t: 5, x: 1, y: 2 }])).toEqual([{ t: 5, x: 1, y: 2 }]);
  });

  it("puts points every 1/60 s and interpolates between samples", () => {
    const out = resample([
      { t: 0, x: 0, y: 0 },
      { t: 100, x: 100, y: 50 },
    ]);
    expect(out).toHaveLength(7); // 0, 16.7, …, 100
    expect(out[3]!.t).toBeCloseTo(50);
    expect(out[3]!.x).toBeCloseTo(50);
    expect(out[3]!.y).toBeCloseTo(25);
    expect(out.at(-1)!.x).toBeCloseTo(100);
  });

  it("gives the same path for a 240 Hz pen and a 60 Hz mouse", () => {
    const fast = resample(zigzag(240, 1000, 1));
    const slow = resample(zigzag(60));
    expect(fast.length).toBe(slow.length);
    const worst = Math.max(...fast.map((p, i) => Math.hypot(p.x - slow[i]!.x, p.y - slow[i]!.y)));
    // At most a few px apart on a 160 px-wide zigzag: the 60 Hz path cuts corners slightly.
    expect(worst).toBeLessThan(6);
  });

  it("stays monotonic in time when samples share a timestamp", () => {
    const out = resample([
      { t: 0, x: 0, y: 0 },
      { t: 20, x: 10, y: 0 },
      { t: 20, x: 12, y: 0 },
      { t: 40, x: 20, y: 0 },
    ]);
    for (let i = 1; i < out.length; i++) expect(out[i]!.t).toBeGreaterThan(out[i - 1]!.t);
    expect(out.every((p) => Number.isFinite(p.x))).toBe(true);
  });

  it("measures the device's sample rate", () => {
    const s = { id: 1, kind: "pen" as const, points: zigzag(120), cancelled: false, open: false };
    expect(sampleRate(s)).toBeCloseTo(120, 0);
  });
});
