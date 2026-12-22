// Step 1 · Sift: tap the rim (or Space) to dust powder into the bowl; keep the drifting sifter over it.
import { box, circle, clear, line, meter, rect, type G } from "../draw.ts";
import { siftGeo } from "../geometry.ts";
import type { Trace } from "../input.ts";
import { makeRng } from "../rng.ts";
import { siftSim, type SiftState } from "../scoring.ts";
import { fmtScores, type SceneFactory } from "./types.ts";

export const sift: SceneFactory = (env) => {
  const geo = siftGeo(env.area);
  let s: SiftState = siftSim({ v: 1, step: "sift", startedAt: "", width: env.area.width, height: env.area.height, events: [] }, env.opts);
  let now = 0;
  let n = -1;

  return {
    update(t, trace: Trace) {
      now = t;
      if (trace.events.length !== n) { n = trace.events.length; s = siftSim(trace, env.opts); }
    },
    render(g: G) {
      clear(g);
      const sx = s.sifterX(now);
      // Bowl, with the powder mound growing toward the target line.
      circle(g, "paper-deep", geo.bowlX, geo.bowlY, 75, { fill: true, lower: true });
      circle(g, "ink", geo.bowlX, geo.bowlY, 75, { lower: true });
      rect(g, "ink", geo.bowlX - 75, geo.bowlY, 150, 3);
      // A stepped mound on the bottom of the bowl, rising toward the dashed target line.
      const mound = Math.min(1, s.grams / s.target) * 45;
      for (let y = 0; y < mound; y += 3) {
        const half = 54 - y * 0.9;
        rect(g, "moss", geo.bowlX - half, geo.bowlY + 69 - y, half * 2, 3);
      }
      line(g, "persimmon-ink", geo.bowlX - 30, geo.bowlY + 24, geo.bowlX + 30, geo.bowlY + 24, true);
      for (const p of s.puffs.filter((p) => p.clump && p.inBowl)) {
        const r = makeRng(Math.round(p.t));
        rect(g, "moss-ink", geo.bowlX - 40 + r() * 80, geo.bowlY + 6 + r() * 20, 6, 6);
      }
      rect(g, "ink", geo.bowlX - 75, geo.bowlY + 75, 150, 3);
      // Falling powder from recent puffs.
      for (const p of s.puffs) {
        const age = now - p.t;
        if (age < 0 || age > 700) continue;
        const r = makeRng(Math.round(p.t * 7));
        const fall = geo.sifterY + 12 + age * 0.5;
        const land = p.inBowl ? geo.bowlY + 20 : env.area.height * 0.9;
        for (let k = 0; k < 6; k++) {
          const y = Math.min(land, fall + r() * 30);
          rect(g, p.clump ? "moss-ink" : "moss", p.x - 24 + r() * 48, y, p.clump ? 6 : 3, p.clump ? 6 : 3);
        }
      }
      // Sifter: a frame with a mesh.
      rect(g, "paper-deep", sx - 36, geo.sifterY - 9, 72, 18);
      for (let x = -30; x <= 30; x += 6) line(g, "line", sx + x, geo.sifterY - 6, sx + x, geo.sifterY + 6);
      box(g, "ink", sx - 36, geo.sifterY - 9, 72, 18);
      rect(g, "ink", sx + 36, geo.sifterY - 3, 30, 6);
      // Grams meter.
      meter(g, env.area.width - 36, geo.sifterY - 40, 15, 200, s.grams / s.target);
      if (env.debug) {
        line(g, "persimmon", geo.bowlX - s.bowlHalf, geo.sifterY + 20, geo.bowlX - s.bowlHalf, geo.bowlY, true);
        line(g, "persimmon", geo.bowlX + s.bowlHalf, geo.sifterY + 20, geo.bowlX + s.bowlHalf, geo.bowlY, true);
      }
    },
    instruction: () =>
      s.finished
        ? `That's ${s.target} g. Lovely.`
        : `Tap to sift (or press Space), with an even beat. Keep the sifter over the bowl: drag it, or use ← →.`,
    label: () => `Sift. ${s.grams.toFixed(1)} of ${s.target} grams in the bowl. The sifter is ${Math.abs(s.sifterX(now) - geo.bowlX) <= s.bowlHalf ? "over" : "off"} the bowl.`,
    finished: () => s.finished,
    score: (trace) => siftSim(trace, env.opts),
    debug: () => `${fmtScores(s.scores)} · ${s.grams.toFixed(2)} g · clumps ${s.clumps}`,
  };
};
