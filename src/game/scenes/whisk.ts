// Step 3 · Whisk: zigzag (Z / W) across the bowl until the foam is full, then hold at the center and lift.
// Usucha adds slow foam circles before the lift.
import { circle, clear, line, meter, rect, type G } from "../draw.ts";
import { whiskGeo } from "../geometry.ts";
import { resample, strokes, type Trace } from "../input.ts";
import { whiskSim, type WhiskState } from "../scoring.ts";
import { WHISK, tune } from "../tuning.ts";
import { fmtScores, lastPointer, type SceneFactory } from "./types.ts";

export const whisk: SceneFactory = (env) => {
  const geo = whiskGeo(env.area);
  const T = tune(WHISK, env.opts.relaxed);
  let trace: Trace = { v: 1, step: "whisk", startedAt: "", width: env.area.width, height: env.area.height, events: [] };
  let s: WhiskState = whiskSim(trace, env.opts, 0);
  let now = 0;
  let n = -1;
  let keySide = 0;

  return {
    update(at, tr) {
      now = at;
      trace = tr;
      if (tr.events.length !== n) {
        n = tr.events.length;
        s = whiskSim(tr, env.opts, at);
        const k = [...tr.events].reverse().find((e) => e.k === "keydown" && (e.key === "ArrowLeft" || e.key === "ArrowRight"));
        keySide = k && k.k === "keydown" ? (k.key === "ArrowLeft" ? -1 : 1) : 0;
      }
    },
    render(g: G) {
      clear(g);
      circle(g, "paper-deep", geo.cx, geo.cy, geo.r, { fill: true });
      // Foam: more pale dots as the meter fills.
      const dots = Math.round(s.foam * 60);
      for (let i = 0; i < dots; i++) {
        const a = i * 2.4;
        const r = Math.sqrt(i / 60) * (geo.r - 12);
        rect(g, "sprout", geo.cx + r * Math.cos(a) - 3, geo.cy + r * Math.sin(a) - 3, 6, 6);
      }
      circle(g, "ink", geo.cx, geo.cy, geo.r);
      if (s.phase === "lift" || env.debug) circle(g, s.phase === "lift" ? "persimmon-ink" : "line", geo.cx, geo.cy, T.centerR, { dashed: true });
      // A faint zigzag guide before the first stroke.
      if (trace.events.length === 0) {
        for (let i = 0; i < 4; i++) {
          const y0 = geo.cy - 60 + i * 30;
          line(g, "line", geo.cx + (i % 2 ? 80 : -80), y0, geo.cx + (i % 2 ? -80 : 80), y0 + 30, true);
        }
      }
      // The last half second of the path.
      const ss = strokes(trace);
      const last = ss[ss.length - 1];
      if (last) {
        const pts = resample(last.points).filter((p) => p.t > now - 500);
        pts.forEach((p, i) => { if (i) line(g, "moss", pts[i - 1]!.x, pts[i - 1]!.y, p.x, p.y); });
      }
      // The chasen: at the pointer, or at the side the last arrow key chose.
      const p = lastPointer(trace);
      const wx = p ? p.x : geo.cx + keySide * 70;
      const wy = p ? p.y : geo.cy;
      rect(g, "ink", wx - 9, wy - 45, 18, 36);
      rect(g, "butter", wx - 6, wy - 9, 12, 15);
      // Meters: foam, then the hold at the center.
      meter(g, env.area.width - 33, geo.cy - geo.r, 15, geo.r * 2, s.foam);
      if (s.holdSince !== null) meter(g, geo.cx - 60, geo.cy + geo.r + 24, 120, 12, (now - s.holdSince) / T.liftHoldMs, "persimmon", false);
      if (s.phase === "swirl") meter(g, geo.cx - 60, geo.cy + geo.r + 24, 120, 12, s.swirlTurns / T.swirlTurns, "sky", false);
    },
    instruction() {
      if (s.phase === "whisk") return "Whisk in a quick zigzag across the bowl (or press ← → in turn) until the foam is full.";
      if (s.phase === "swirl") return "Now draw slow, small circles on the foam (or arrow keys in a circle).";
      if (s.phase === "lift") return "Slow down and lift from the center: hold in the circle for a second, then let go (or hold Space).";
      return "Fine foam. Well whisked.";
    },
    label: () => `Whisk. Foam ${Math.round(s.foam * 100)} percent. ${s.phase === "lift" ? "Hold at the center, then lift." : ""}`,
    finished: () => s.finished,
    score: (tr) => whiskSim(tr, env.opts),
    debug: () => `${fmtScores(s.scores)} · foam ${Math.round(s.foam * 100)}% · ${s.phase}`,
  };
};
