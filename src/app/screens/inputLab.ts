// Input lab (M0 check): draw, tap or press keys and watch the trace recorder work.
// Open with ?debug (button on the title) or ?step=input-lab. Not part of the game.
import type { Screen } from "../router.ts";
import { h } from "../../ui/dom.ts";
import { pixelCanvas, token } from "../../game/canvas.ts";
import { TraceRecorder, attachInput, isPointer, resample, sampleRate, strokes, type PointerKind, type Trace, type TraceEvent } from "../../game/input.ts";
import { startLoop } from "../../game/loop.ts";
import { ART_SCALE } from "../../game/tuning.ts";

export const inputLab: Screen = (root, ctx) => {
  root.classList.add("view--lab");
  const pad = h("div.lab__pad", { "aria-label": "Drawing pad. Drag, tap, or press Space and the arrow keys." });
  root.append(pad);
  const pc = pixelCanvas(pad, ctx.frame.info.height, "Your strokes, drawn in art pixels");

  const stats = h("pre.lab__stats", { "aria-live": "off" });
  const status = h("p.lab__hint", {}, "Drag, tap, or press Space and the arrow keys.");
  let rec = newRec();
  let lastKind: PointerKind | "—" = "—";
  let lastKey = "—";
  let dirty = true;

  function newRec() {
    return new TraceRecorder({
      step: "input-lab",
      width: ctx.frame.info.width,
      height: ctx.frame.info.height,
      seed: ctx.seed,
      now: performance.now(),
    });
  }

  const onEvent = (e: TraceEvent) => {
    if (isPointer(e)) lastKind = e.p;
    else if (e.k === "keydown") lastKey = e.key === " " ? "Space" : e.key;
    dirty = true;
  };
  let detach = attachInput(pad, rec, { toLogical: ctx.frame.toLogical, onEvent });

  const save = () => {
    const t: Trace = rec.finish();
    const url = URL.createObjectURL(new Blob([JSON.stringify(t)], { type: "application/json" }));
    const a = h("a", { href: url, download: `masuta-trace-${Date.now()}.json` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    ctx.announce("Trace saved.");
  };
  const clear = () => {
    detach();
    rec = newRec();
    detach = attachInput(pad, rec, { toLogical: ctx.frame.toLogical, onEvent });
    lastKind = "—";
    lastKey = "—";
    dirty = true;
    ctx.announce("Cleared.");
  };

  root.append(
    h("div.lab__top", {},
      h("h2.lab__title", {}, "Input lab"),
      stats,
      status,
    ),
    h("div.lab__bar", {},
      h("button.lr-btn.lr-btn--secondary", { type: "button", onclick: () => ctx.go("title") }, "← Title"),
      h("button.lr-btn.lr-btn--secondary", { type: "button", onclick: clear }, "Clear"),
      h("button.lr-btn.lr-btn--primary", { type: "button", onclick: save }, "Save trace"),
    ),
  );

  const render = () => {
    if (!dirty) return;
    dirty = false;
    const { ctx: g, w, h: H } = pc;
    g.fillStyle = token("paper");
    g.fillRect(0, 0, w, H);
    const trace = rec.finish();
    const ss = strokes(trace);
    ss.forEach((s, i) => {
      const live = i === ss.length - 1 && rec.isDown(s.id);
      g.fillStyle = token(live ? "persimmon" : "moss");
      const pts = resample(s.points);
      pts.forEach((p, j) => {
        const q = pts[j - 1] ?? p;
        pixelLine(g, q.x / ART_SCALE, q.y / ART_SCALE, p.x / ART_SCALE, p.y / ART_SCALE);
      });
    });
    const last = ss[ss.length - 1];
    const keys = trace.events.filter((e) => e.k === "keydown").length;
    stats.textContent = [
      `pointer   ${lastKind}`,
      `events    ${trace.events.length}`,
      `strokes   ${ss.length}   keys ${keys} (last ${lastKey})`,
      `device    ${last ? sampleRate(last).toFixed(0) : "—"} Hz → 60 Hz: ${last ? resample(last.points).length : 0} pts`,
      `frame     ${ctx.frame.info.mode} ×${ctx.frame.info.scale.toFixed(2)}  ${ctx.frame.info.width}×${ctx.frame.info.height}`,
      `seed      ${ctx.seed}`,
    ].join("\n");
  };

  const loop = startLoop({ update: () => {}, render }, { static: ctx.flags.static });
  const offResize = ctx.frame.onChange((f) => { pc.resize(f.height); dirty = true; });
  return () => { detach(); loop.stop(); offResize(); };
};

/** Bresenham line in art pixels, so strokes stay crisp. */
function pixelLine(g: CanvasRenderingContext2D, ax: number, ay: number, bx: number, by: number): void {
  let x0 = Math.floor(ax), y0 = Math.floor(ay);
  const x1 = Math.floor(bx), y1 = Math.floor(by);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    g.fillRect(x0, y0, 1, 1);
    if (x0 === x1 && y0 === y1) return;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}
