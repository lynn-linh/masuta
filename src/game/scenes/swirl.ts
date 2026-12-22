// Step 5 · Swirl: three circles blend the layers, or "Keep the layers" skips it (no penalty).
import { circle, clear, line, meter, rect, type G } from "../draw.ts";
import { swirlGeo } from "../geometry.ts";
import { resample, strokes, type Trace } from "../input.ts";
import { swirlSim, type SwirlState } from "../scoring.ts";
import { SWIRL } from "../tuning.ts";
import { fmtScores, type SceneFactory } from "./types.ts";

export const swirl: SceneFactory = (env) => {
  const geo = swirlGeo(env.area);
  const hojicha = env.opts.drink === "hojicha-hot";
  let trace: Trace = { v: 1, step: "swirl", startedAt: "", width: env.area.width, height: env.area.height, events: [] };
  let s: SwirlState = swirlSim(trace, env.opts);
  let n = -1;
  let now = 0;

  return {
    update(at, tr) {
      now = at;
      trace = tr;
      if (tr.events.length !== n) { n = tr.events.length; s = swirlSim(tr, env.opts); }
    },
    render(g: G) {
      clear(g);
      // Seen from above: rings of tea and milk that twist and blend as the turns add up.
      const blend = Math.min(1, s.turns / SWIRL.turns);
      const rings = 6;
      for (let i = rings; i > 0; i--) {
        const r = (geo.r * i) / rings;
        const tea = i % 2 === 0;
        const col = blend > 0.85 ? "sprout" : tea ? (hojicha ? "ink-muted" : "moss") : "paper-deep";
        const twist = blend > 0.85 ? 0 : blend * 9;
        circle(g, col, geo.cx + Math.cos(i + blend * 9) * twist, geo.cy + Math.sin(i + blend * 9) * twist, r, { fill: true });
      }
      circle(g, "ink", geo.cx, geo.cy, geo.r);
      circle(g, "line", geo.cx, geo.cy, SWIRL.minR, { dashed: true });
      const ss = strokes(trace);
      const last = ss[ss.length - 1];
      if (last) {
        const pts = resample(last.points).filter((p) => p.t > now - 700);
        pts.forEach((p, i) => { if (i) line(g, "persimmon-ink", pts[i - 1]!.x, pts[i - 1]!.y, p.x, p.y); });
      }
      meter(g, geo.cx - 60, geo.cy + geo.r + 30, 120, 12, blend, "moss", false);
      if (env.debug) rect(g, "persimmon", geo.cx - 1, geo.cy - 1, 3, 3);
    },
    instruction: () => (s.finished ? "Creamy and blended." : `Draw three slow circles in the glass (or arrow keys in a circle). ${s.turns.toFixed(1)} of ${SWIRL.turns}.`),
    label: () => `Swirl. ${s.turns.toFixed(1)} of ${SWIRL.turns} circles drawn.`,
    finished: () => s.finished,
    score: (tr) => swirlSim(tr, env.opts),
    debug: () => `${fmtScores(s.scores)} · ${s.turns.toFixed(2)} turns`,
  };
};
