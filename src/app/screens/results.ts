// Results: badges with tiers, one tip per step, and a "See the numbers" drawer (PRD: Results).
// Copy says "practice" and "self-check", never anything that sounds like a test.
import type { Screen } from "../router.ts";
import { h } from "../../ui/dom.ts";
import { DRINKS, STEP_NAMES, TIER_NAMES, badges, canRetry, getRun, startRetry, stepsOf } from "../../game/run.ts";

export const results: Screen = (root, ctx) => {
  root.classList.add("view--panel", "view--results");
  const run = getRun();
  if (!run || !Object.keys(run.results).length) {
    root.append(
      h("h2.panel__title", {}, "Results"),
      h("div.lr-dialogue", {}, "Make a drink first, and your practice results land here."),
      h("button.lr-btn.lr-btn--primary", { type: "button", onclick: () => ctx.go("choose") }, "Make a drink"),
    );
    return;
  }
  const steps = stepsOf(run).filter((s) => run.results[s]);
  const save = () => {
    const traces = steps.map((s) => run.results[s]!.trace).filter(Boolean);
    const url = URL.createObjectURL(new Blob([JSON.stringify(traces, null, 1)], { type: "application/json" }));
    const a = h("a", { href: url, download: `masuta-run-${run.seed}-${Date.now()}.json` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  root.append(
    h("h2.panel__title", {}, DRINKS[run.drink].name),
    h("p.panel__lead", {}, `Your practice self-check${run.relaxed ? " · Relaxed mode (not compared with standard runs)" : ""}.`),
    h("ul.badges", {},
      ...badges(run).map((b) => h("li.badge", { className: `badge badge--${b.kept ? "kept" : (b.tier ?? "none")}` },
        h("span.badge__icon", { "aria-hidden": "true" }),
        h("span.badge__label", {}, b.label),
        h("span.badge__tier", {}, b.kept ? "Kept the layers" : b.tier ? `${TIER_NAMES[b.tier]} · ${b.score}` : "—"),
      )),
    ),
    h("ul.tips", {}, ...steps.map((s) => h("li", {}, h("strong", {}, `${STEP_NAMES[s]}: `), run.results[s]!.tip))),
    h("details.numbers", {},
      h("summary", {}, "See the numbers"),
      ...steps.map((s) => {
        const r = run.results[s]!;
        const rows = [
          ...Object.entries(r.scores).map(([k, v]) => [`${k} score`, v === null ? "—" : String(v)]),
          ...Object.entries(r.raw).map(([k, v]) => [k, String(v)]),
        ];
        return h("table", {},
          h("caption", {}, STEP_NAMES[s]),
          h("tbody", {}, ...rows.map(([k, v]) => h("tr", {}, h("th", { scope: "row" }, k!), h("td", {}, v!)))),
        );
      }),
      ctx.flags.debug ? h("button.lr-btn.lr-btn--secondary", { type: "button", onclick: save }, "Save traces") : null,
    ),
    h("div.retry", {},
      ...steps.filter((s) => canRetry(run, s)).map((s) =>
        h("button.lr-btn.lr-btn--link", { type: "button", onclick: () => { startRetry(run, s); ctx.go(s); } }, `Try ${STEP_NAMES[s].toLowerCase()} again`)),
    ),
    h("div.panel__bar.panel__bar--stack", {},
      h("button.lr-btn.lr-btn--primary", { type: "button", onclick: () => ctx.go("choose") }, "Make another"),
      run.drink === "usucha"
        ? null
        : h("button.lr-btn.lr-btn--secondary", { type: "button", onclick: () => ctx.go("usucha") }, "Usucha side quest"),
      h("button.lr-btn.lr-btn--secondary", { type: "button", onclick: () => ctx.go("title") }, "Title"),
    ),
  );
};
