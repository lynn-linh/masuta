// The shared step frame (PRD: Between steps): canvas, one instruction line, the step indicator,
// Relaxed and Settings buttons, a TraceRecorder, and a Next hand-off. Each step plugs in a Scene.
import type { Screen } from "../router.ts";
import { h } from "../../ui/dom.ts";
import { setDebugExtra } from "../../ui/debug.ts";
import { pixelCanvas } from "../../game/canvas.ts";
import { resetColors } from "../../game/draw.ts";
import { TraceRecorder, attachInput } from "../../game/input.ts";
import { startLoop } from "../../game/loop.ts";
import { BARISTAS, STEP_NAMES, clumpsOf, ensureRun, recordResult, stepsOf, type StepId } from "../../game/run.ts";
import type { ScoreOpts } from "../../game/scoring.ts";
import { loadSettings, saveSettings } from "../../game/settings.ts";
import type { SceneFactory } from "../../game/scenes/types.ts";
import { setReturn } from "./settings.ts";

export function stepScreen(id: StepId, make: SceneFactory): Screen {
  return (root, ctx) => {
    root.classList.add("view--step");
    const settings = loadSettings();
    const run = ensureRun(ctx.seed, { drink: ctx.flags.drink, relaxed: ctx.flags.relaxed || settings.relaxed });
    const area = { width: ctx.frame.info.width, height: ctx.frame.info.height };
    const opts: ScoreOpts = { drink: run.drink, relaxed: run.relaxed, seed: run.seed, clumps: id === "whisk" ? clumpsOf(run) : 0 };
    const t0 = performance.now();
    const rec = new TraceRecorder({
      step: id, width: area.width, height: area.height, seed: run.seed, now: t0,
      ctx: { drink: run.drink, relaxed: run.relaxed, ...(opts.clumps ? { clumps: opts.clumps } : {}) },
    });
    const scene = make({ run, opts, area, units: settings.units, debug: ctx.flags.debug, mark: (name) => rec.mark(name, performance.now()) });

    const pad = h("div.step__pad", {});
    root.append(pad);
    const pc = pixelCanvas(pad, area.height, scene.label());
    const steps = stepsOf(run);
    const idx = steps.indexOf(id);

    const say = h("span.step__say-text", {});
    const next = h("button.lr-btn.lr-btn--primary.step__next", { type: "button", hidden: true, onclick: () => finish() }, "Next →");
    const actions = (scene.actions ?? []).map((a) => {
      const b = h("button.lr-btn.lr-btn--secondary", { type: "button", hidden: true, onclick: () => a.run() }, a.label);
      return { a, b };
    });
    const keep = id === "swirl"
      ? h("button.lr-btn.lr-btn--secondary", { type: "button", onclick: () => finish(true) }, "Keep the layers")
      : null;

    const relaxedBtn = h("button.lr-btn.lr-btn--secondary.step__relaxed", {
      type: "button", "aria-pressed": String(run.relaxed),
      onclick: () => {
        run.relaxed = !run.relaxed;
        saveSettings({ relaxed: run.relaxed });
        document.documentElement.classList.toggle("is-relaxed", run.relaxed);
        ctx.announce(run.relaxed ? "Relaxed mode on. The step starts again." : "Relaxed mode off. The step starts again.");
        ctx.go(id);
      },
    }, run.relaxed ? "Relaxed: on" : "Relaxed");
    const gear = h("button.icon-btn", {
      type: "button", "aria-label": "Settings",
      onclick: () => { setReturn(id); ctx.go("settings"); },
    });
    gear.innerHTML = `<svg viewBox="0 0 7 7" width="21" height="21" aria-hidden="true" shape-rendering="crispEdges"><path fill="var(--ink)" d="M3 0h1v1h1v1h1v1h1v1h-1v1h-1v1h-1v1h-1v-1h-1v-1h-1v-1h-1v-1h1v-1h1v-1h1zM3 2v3h1v-3z"/></svg>`;

    root.append(
      h("header.step__top", {},
        h("ol.leaves", { "aria-label": `Step ${idx + 1} of ${steps.length}` },
          ...steps.map((s, i) => h("li", { className: i < idx ? "is-done" : i === idx ? "is-now" : "", title: STEP_NAMES[s] }))),
        h("h2.step__title", {}, `${idx + 1} · ${STEP_NAMES[id]}`),
        h("div.step__tools", {}, relaxedBtn, gear),
      ),
      h("div.lr-dialogue.step__say", {}, h("span.lr-dialogue__name", {}, BARISTAS[run.barista] ?? BARISTAS[0]), say),
      h("div.step__bar", {}, ...actions.map((x) => x.b), keep, next),
    );

    let done = false;
    let left = false;
    let lastSay = "";
    const finish = (skipped = false) => {
      if (left) return;
      left = true;
      const trace = rec.finish();
      const result = skipped
        ? { scores: { flow: null }, raw: {}, tip: "Kept the layers for a photo.", skipped: true, trace }
        : { ...scene.score(trace), trace };
      const to = recordResult(run, id, result);
      ctx.go(to);
    };
    const onKey = (e: KeyboardEvent) => {
      if (done && e.key === "Enter" && !(e.target as HTMLElement | null)?.closest("button, a")) finish();
    };
    window.addEventListener("keydown", onKey);
    const detach = attachInput(pad, rec, { toLogical: ctx.frame.toLogical });

    const render = () => {
      if (left) return;
      resetColors();
      scene.update(performance.now() - t0, rec.finish());
      scene.render(pc.ctx);
      const line = scene.instruction();
      if (line !== lastSay) {
        lastSay = line;
        say.textContent = line;
        ctx.announce(line);
      }
      pc.canvas.setAttribute("aria-label", scene.label());
      for (const { a, b } of actions) b.hidden = done || !a.visible();
      if (keep) keep.hidden = done;
      if (!done && scene.finished()) {
        done = true;
        next.hidden = false;
        const to = run.retrying ? "results" : (steps[idx + 1] ? STEP_NAMES[steps[idx + 1]!] : "results");
        ctx.announce(`Done. Press Next or Enter for ${to}.`);
      }
      if (ctx.flags.debug) setDebugExtra(scene.debug());
    };
    const loop = startLoop({ update: () => {}, render }, { static: ctx.flags.static });
    return () => { loop.stop(); detach(); window.removeEventListener("keydown", onKey); setDebugExtra(""); };
  };
}
