// Step 4 · Pour: hold, and drag distance sets the speed; keep it in the slow band for about 3 s.
// Matcha: the bowl over iced milk. Hojicha: the milk pitcher over the mug.
import { box, clear, line, meter, rect, type G } from "../draw.ts";
import { pourGeo } from "../geometry.ts";
import type { Trace } from "../input.ts";
import { makeRng } from "../rng.ts";
import { pourSim, type PourState } from "../scoring.ts";
import { fmtScores, lastPointer, type SceneFactory } from "./types.ts";

export const pour: SceneFactory = (env) => {
  const geo = pourGeo(env.area);
  const hojicha = env.opts.drink === "hojicha-hot";
  let trace: Trace = { v: 1, step: "pour", startedAt: "", width: env.area.width, height: env.area.height, events: [] };
  let s: PourState = pourSim(trace, env.opts, 0);
  let speeds: number[] = [];
  let press: { x: number; y: number } | null = null;

  return {
    update(at, tr) {
      trace = tr;
      s = pourSim(tr, env.opts, at);
      if (s.pouring) speeds.push(s.speed);
      if (speeds.length > 400) speeds = speeds.slice(-400);
      const p = lastPointer(tr);
      if (p?.down) {
        if (!press) {
          const d = [...tr.events].reverse().find((e) => e.k === "down");
          press = d && d.k === "down" ? { x: d.x, y: d.y } : null;
        }
      } else press = null;
    },
    render(g: G) {
      clear(g);
      const w = hojicha ? 150 : 108;
      const top = hojicha ? geo.glassTop + 60 : geo.glassTop;
      const h = geo.glassBottom - top;
      const x = geo.glassX - w / 2;
      // The cup: milk (or hojicha) below, the pour building on top.
      rect(g, hojicha ? "ink-muted" : "paper-deep", x, top + h * 0.45, w, h * 0.55);
      if (!hojicha) for (let i = 0; i < 4; i++) box(g, "sky", x + 12 + i * 21, top + h * 0.5 + (i % 2) * 24, 18, 18);
      const layer = s.poured * h * 0.4;
      const wobble = speeds.length > 10 ? Math.min(1, Math.abs(speeds[speeds.length - 1]! - speeds[speeds.length - 10]!) * 4) : 0;
      const r = makeRng(7);
      for (let y = top + h * 0.45 - layer; y < top + h * 0.45 + wobble * 30; y += 3) {
        for (let xx = x + 3; xx < x + w - 3; xx += 3) {
          if (y < top + h * 0.45 || r() < 0.4) rect(g, hojicha ? "paper" : "moss", xx, y, 3, 3);
        }
      }
      box(g, "ink", x, top, w, h);
      rect(g, "ink", x - 3, geo.glassBottom, w + 6, 3);
      // The vessel tipping over the cup, and the stream.
      const vx = geo.glassX + 30;
      const vy = geo.glassTop - 110;
      rect(g, hojicha ? "paper-deep" : "moss", vx - 33, vy, 66, 36);
      box(g, "ink", vx - 33, vy, 66, 36);
      if (s.speed > 0.01) rect(g, hojicha ? "paper-deep" : "moss", vx - 36, vy + 30, 3 + Math.round(s.speed * 4) * 3, top + h * 0.45 - layer - vy - 30);
      // Speed gauge with the slow band.
      const gx = 30, gy = env.area.height * 0.82, gw = env.area.width - 60;
      meter(g, gx, gy, gw, 15, s.speed, "persimmon", false);
      rect(g, "moss", gx + gw * s.slow[0], gy - 9, gw * (s.slow[1] - s.slow[0]), 6);
      line(g, "ink", gx + gw * s.keySpeed, gy + 18, gx + gw * s.keySpeed, gy + 27);
      meter(g, env.area.width - 33, top, 15, h, s.poured);
      if (press) line(g, "line", press.x, press.y, lastPointer(trace)!.x, lastPointer(trace)!.y, true);
    },
    instruction: () =>
      s.finished
        ? "A slow, layered pour."
        : "Hold and drag a little to pour: further is faster. Keep the marker in the green band (or hold Space, ↑ ↓ for speed).",
    label: () => `Pour. ${Math.round(s.poured * 100)} percent poured. Speed ${Math.round(s.speed * 100)} percent; the slow band is ${Math.round(s.slow[0] * 100)} to ${Math.round(s.slow[1] * 100)}.`,
    finished: () => s.finished,
    score: (tr) => pourSim(tr, env.opts),
    debug: () => `${fmtScores(s.scores)} · ${Math.round(s.poured * 100)}% · speed ${s.speed.toFixed(2)}`,
  };
};
