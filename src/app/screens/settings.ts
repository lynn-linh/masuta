// Settings (PRD: Settings): °F / °C, Relaxed mode, Day / Night. Opened from the title and from every step.
import type { Screen } from "../router.ts";
import type { ScreenId } from "../../flags.ts";
import { h } from "../../ui/dom.ts";
import { themeToggle } from "../../ui/theme.ts";
import { getRun } from "../../game/run.ts";
import { loadSettings, saveSettings } from "../../game/settings.ts";

let back: ScreenId = "title";
export const setReturn = (id: ScreenId): void => { back = id; };

export const settings: Screen = (root, ctx) => {
  root.classList.add("view--panel");
  const s = loadSettings();
  const radio = (name: string, value: string, label: string, checked: boolean, on: () => void) =>
    h("label.choice", {}, h("input", { type: "radio", name, value, checked, onchange: on }), h("span", {}, label));
  const relaxed = h("input", {
    type: "checkbox", checked: s.relaxed,
    onchange: () => {
      saveSettings({ relaxed: relaxed.checked });
      const run = getRun();
      if (run) run.relaxed = relaxed.checked;
      document.documentElement.classList.toggle("is-relaxed", relaxed.checked);
    },
  }) as HTMLInputElement;
  root.append(
    h("h2.panel__title", {}, "Settings"),
    h("fieldset.choices", {},
      h("legend", {}, "Temperature"),
      radio("units", "F", "°F", s.units === "F", () => saveSettings({ units: "F" })),
      radio("units", "C", "°C", s.units === "C", () => saveSettings({ units: "C" })),
    ),
    h("label.choice", {}, relaxed, h("span", {}, "Relaxed mode: wider targets, a slower needle, no rush")),
    h("div.choice", {}, themeToggle(), h("span", {}, "Day / Night")),
    h("button.lr-btn.lr-btn--primary", { type: "button", onclick: () => { const to = back; back = "title"; ctx.go(to); } }, "Done"),
  );
};
