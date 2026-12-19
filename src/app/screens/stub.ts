// Placeholder for screens that arrive in later milestones.
import type { Screen } from "../router.ts";
import { h } from "../../ui/dom.ts";

const NAMES: Record<string, [string, string]> = {
  choose: ["Choose your drink", "M1"], sift: ["Sift", "M1"], water: ["Heat water", "M1"], whisk: ["Whisk", "M1"],
  pour: ["Pour", "M1"], swirl: ["Swirl", "M1"], results: ["Results", "M1"], usucha: ["Usucha side quest", "M1"],
  map: ["Japan tea map", "M5"], "how-to": ["How to play", "M4"], settings: ["Settings", "M1"],
};

export const stub: Screen = (root, ctx) => {
  const id = root.className.replace(/^view view--/, "");
  const [name, when] = NAMES[id] ?? [id, "a later milestone"];
  root.classList.add("view--panel");
  root.append(
    h("h2.panel__title", {}, name),
    h("div.lr-dialogue", {}, `This screen arrives in ${when}.`, h("span.lr-dialogue__next", { "aria-hidden": "true" })),
    h("button.lr-btn.lr-btn--secondary", { type: "button", onclick: () => ctx.go("title") }, "← Title"),
  );
};
