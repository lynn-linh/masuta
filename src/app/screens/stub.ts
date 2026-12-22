// Placeholder for screens that arrive in later milestones.
import type { Screen } from "../router.ts";
import { h } from "../../ui/dom.ts";

const NAMES: Record<string, [string, string]> = {
  map: ["Japan tea map", "M5"], "how-to": ["How to play", "M4"],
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
