// ?replay=<name>: load a saved trace and run it through scoring. Names are files in tests/traces/
// (e.g. ?replay=whisk-zigzag); you can also open any saved trace or run file here.
import type { Screen } from "../router.ts";
import { h } from "../../ui/dom.ts";
import { pixelCanvas } from "../../game/canvas.ts";
import { clear, line, resetColors } from "../../game/draw.ts";
import { resample, strokes, type Trace } from "../../game/input.ts";
import { STEP_NAMES, type StepId } from "../../game/run.ts";
import { scoreTrace } from "../../game/scoring.ts";

const FIXTURES = import.meta.glob<Trace | Trace[]>("../../../tests/traces/*.json", { import: "default" });
const isStep = (s: string): s is StepId => s in STEP_NAMES;

export const replay: Screen = (root, ctx) => {
  root.classList.add("view--panel", "view--results");
  const out = h("div.replay__out", {});
  const pc = pixelCanvas(h("div.replay__pad", {}), 360, "The replayed strokes");
  const show = (data: Trace | Trace[], name: string) => {
    out.replaceChildren();
    const traces = Array.isArray(data) ? data : [data];
    for (const t of traces) {
      const step = isStep(t.step) ? t.step : ctx.flags.step && isStep(ctx.flags.step) ? ctx.flags.step : null;
      if (!step) {
        out.append(h("p", {}, `${name}: the trace is from "${t.step}". Add &step=whisk (or another step) to score it as one.`));
        continue;
      }
      const s = scoreTrace(step, t, { drink: ctx.flags.drink });
      out.append(h("table", {},
        h("caption", {}, `${name} · ${STEP_NAMES[step]}${s.finished ? "" : " (not finished)"}`),
        h("tbody", {},
          ...Object.entries(s.scores).map(([k, v]) => h("tr", {}, h("th", { scope: "row" }, `${k} score`), h("td", {}, v === null ? "—" : String(v)))),
          ...Object.entries(s.raw).map(([k, v]) => h("tr", {}, h("th", { scope: "row" }, k), h("td", {}, String(v)))),
          h("tr", {}, h("th", { scope: "row" }, "tip"), h("td", {}, s.tip)),
        )));
    }
    // Draw the last trace's strokes, scaled to fit.
    const t = traces[traces.length - 1];
    resetColors();
    clear(pc.ctx);
    if (t) {
      const k = 360 / Math.max(t.height, 1);
      for (const st of strokes(t)) {
        const pts = resample(st.points);
        pts.forEach((p, i) => { if (i) line(pc.ctx, "moss-ink", pts[i - 1]!.x * k + 60, pts[i - 1]!.y * k, p.x * k + 60, p.y * k); });
      }
    }
    ctx.announce("Trace scored.");
  };
  const load = async (name: string) => {
    const key = Object.keys(FIXTURES).find((p) => p.endsWith(`/${name}.json`) || p.endsWith(`/${name}`));
    if (!key) { out.replaceChildren(h("p", {}, `No trace called "${name}". Fixtures: ${Object.keys(FIXTURES).map((p) => p.split("/").pop()).join(", ") || "none"}.`)); return; }
    show(await FIXTURES[key]!(), name);
  };
  const file = h("input", {
    type: "file", accept: "application/json,.json",
    onchange: async () => {
      const f = file.files?.[0];
      if (f) show(JSON.parse(await f.text()) as Trace | Trace[], f.name);
    },
  }) as HTMLInputElement;
  root.append(
    h("h2.panel__title", {}, "Replay"),
    h("label.choice", {}, h("span", {}, "Open a saved trace "), file),
    pc.canvas.parentElement!,
    out,
    h("button.lr-btn.lr-btn--secondary", { type: "button", onclick: () => ctx.go("title") }, "← Title"),
  );
  pc.canvas.style.position = "static";
  if (ctx.flags.replay) void load(ctx.flags.replay);
};
