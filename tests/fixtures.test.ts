// Scoring against traces recorded through the real game (tests/traces, see tests/traces/README.md).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Trace } from "../src/game/input.ts";
import type { StepId } from "../src/game/run.ts";
import { scoreTrace } from "../src/game/scoring.ts";

const load = (name: string): Trace => JSON.parse(readFileSync(`tests/traces/${name}.json`, "utf8")) as Trace;

/** Every other pointer move dropped: the same motion from a device sampling at half the rate. */
function halfRate(t: Trace): Trace {
  let i = 0;
  return { ...t, events: t.events.filter((e) => e.k !== "move" || i++ % 2 === 0) };
}

const CASES: [StepId, string, Record<string, [number, number]>][] = [
  ["sift", "sift-taps", { rhythm: [50, 85], aim: [80, 100] }],
  ["whisk", "whisk-zigzag", { rhythm: [85, 100], range: [80, 100], control: [90, 100] }],
  ["pour", "pour-slow", { steadiness: [85, 100] }],
  ["swirl", "swirl-circles", { flow: [75, 100] }],
];

describe("recorded traces", () => {
  for (const [step, name, ranges] of CASES) {
    it(`${name} finishes and scores in range`, () => {
      const s = scoreTrace(step, load(name));
      expect(s.finished).toBe(true);
      for (const [k, [lo, hi]] of Object.entries(ranges)) {
        expect(s.scores[k], k).toBeGreaterThanOrEqual(lo);
        expect(s.scores[k], k).toBeLessThanOrEqual(hi);
      }
    });

    it(`${name} scores the same from a slower device`, () => {
      const full = scoreTrace(step, load(name));
      const half = scoreTrace(step, halfRate(load(name)));
      for (const k of Object.keys(full.scores)) expect(Math.abs((half.scores[k] ?? 0) - (full.scores[k] ?? 0)), k).toBeLessThanOrEqual(5);
    });
  }

  it("keeps the context it was recorded in (whisk knows the clumps from sifting)", () => {
    const sift = scoreTrace("sift", load("sift-taps"));
    expect(load("whisk-zigzag").ctx?.clumps).toBe(sift.raw.clumps);
  });
});
