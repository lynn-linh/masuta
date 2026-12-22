// Step 2 · Heat water: catch the needle in the glow (2a), then pour to the line (2b).
import { box, circle, clear, line, rect, type G } from "../draw.ts";
import { waterGeo } from "../geometry.ts";
import type { Trace } from "../input.ts";
import { fmtTemp } from "../settings.ts";
import { waterSim, type WaterState } from "../scoring.ts";
import { WATER } from "../tuning.ts";
import { fmtScores, type SceneFactory } from "./types.ts";

export const water: SceneFactory = (env) => {
  const geo = waterGeo(env.area);
  const empty: Trace = { v: 1, step: "water", startedAt: "", width: env.area.width, height: env.area.height, events: [] };
  let s: WaterState = waterSim(empty, env.opts, 0);
  let now = 0;
  const [lo, hi] = WATER.scaleF;
  const yOf = (f: number) => geo.thermoBottom - ((f - lo) / (hi - lo)) * (geo.thermoBottom - geo.thermoTop);
  const t = (f: number) => fmtTemp(f, env.units);

  return {
    update(at, trace) {
      now = at;
      s = waterSim(trace, env.opts, at);
    },
    render(g: G) {
      clear(g);
      // Thermometer: stepped from cool (bottom) to hot (top); the target band glows, with notches.
      const steps = ["sky", "mist", "butter", "persimmon"];
      const h = geo.thermoBottom - geo.thermoTop;
      steps.forEach((col, i) => rect(g, col, geo.thermoX - 15, geo.thermoBottom - ((i + 1) * h) / 4, 30, h / 4 + 1));
      const [bl, bh] = [s.band[0] - s.bandPad, s.band[1] + s.bandPad];
      rect(g, "moss", geo.thermoX - 15, yOf(bh), 30, yOf(bl) - yOf(bh));
      for (const f of [bl, bh]) rect(g, "ink", geo.thermoX - 27, yOf(f) - 1, 12, 3);
      line(g, "ink", geo.thermoX + 18, yOf(s.band[2]), geo.thermoX + 30, yOf(s.band[2]));
      box(g, "ink", geo.thermoX - 15, geo.thermoTop, 30, h);
      circle(g, "persimmon", geo.thermoX, geo.thermoBottom + 18, 21, { fill: true });
      circle(g, "ink", geo.thermoX, geo.thermoBottom + 18, 21);
      // Catches so far, then the needle.
      for (const c of s.catches) rect(g, c.inBand ? "moss-ink" : "ink-muted", geo.thermoX + 18, yOf(c.f) - 2, 9, 4);
      const nf = s.phase === "catch" ? s.needle.at(now) : (s.catches.reduce((a, b) => (Math.abs(b.err) < Math.abs(a.err) ? b : a), s.catches[0]!)?.f ?? lo);
      rect(g, "ink", geo.thermoX - 24, yOf(nf) - 2, 48, 4);

      // Kettle over the bowl, the stream thinning near the line.
      const bowlR = 72;
      circle(g, "paper-deep", geo.bowlX, geo.bowlY, bowlR, { fill: true, lower: true });
      const full = Math.min(1.4, s.ml / (s.line * 1.4));
      if (s.ml > 0) {
        const wy = geo.bowlY + bowlR - full * bowlR;
        for (let y = wy; y < geo.bowlY + bowlR; y += 3) {
          const half = Math.sqrt(Math.max(0, bowlR * bowlR - (y - geo.bowlY) ** 2));
          rect(g, "sky", geo.bowlX - half + 3, y, half * 2 - 6, 3);
        }
      }
      const lineY = geo.bowlY + bowlR - (1 / 1.4) * bowlR;
      line(g, "persimmon-ink", geo.bowlX - 66, lineY, geo.bowlX + 66, lineY, true);
      circle(g, "ink", geo.bowlX, geo.bowlY, bowlR, { lower: true });
      rect(g, "ink", geo.bowlX - bowlR, geo.bowlY, bowlR * 2, 3);
      const ky = geo.bowlY - 150;
      rect(g, "ink-muted", geo.bowlX - 30, ky, 60, 42);
      box(g, "ink", geo.bowlX - 30, ky, 60, 42);
      rect(g, "ink", geo.bowlX - 48, ky + 6, 18, 6);
      if (s.pouring) {
        const thin = s.ml < s.line ? Math.max(WATER.thinMin, Math.min(1, (s.line - s.ml) / WATER.thinWithinMl)) : WATER.thinMin;
        const w = 3 + Math.round(thin * 3) * 3;
        rect(g, "sky", geo.bowlX - 45 - w / 2, ky + 12, w, geo.bowlY + bowlR - full * bowlR - ky - 12);
      }
      if (env.debug) box(g, "persimmon", 0, 0, env.area.width, env.area.height);
    },
    instruction() {
      const band = `${t(s.band[0])}–${t(s.band[1])}`;
      if (s.phase === "catch") {
        const last = s.catches[s.catches.length - 1];
        const prev = last ? ` Last: ${t(last.f)}, ${Math.abs(Math.round(last.err))} ms ${last.err < 0 ? "early" : "late"}.` : "";
        return `Tap anywhere (or Space) when the needle is in the glow, ${band}. Catch ${s.catches.length + 1} of ${WATER.catches}.${prev}`;
      }
      if (s.phase === "pour") return `Hold to pour (or hold Space). Let go at the dashed line, ${s.line} ml.`;
      return `${Math.round(s.ml)} ml. Nicely done.`;
    },
    label: () => `Heat water. ${s.phase === "catch" ? `Needle at ${t(s.needle.at(now))}; the glow is ${t(s.band[0])} to ${t(s.band[1])}.` : `${Math.round(s.ml)} of ${s.line} ml poured.`}`,
    finished: () => s.finished,
    score: (trace) => waterSim(trace, env.opts),
    actions: [{ label: "Pour now", visible: () => s.phase === "catch" && s.catches.length > 0, run: () => env.mark("pour") }],
    debug: () => `${fmtScores(s.scores)} · ${s.phase} · ${s.ml.toFixed(1)} ml`,
  };
};
