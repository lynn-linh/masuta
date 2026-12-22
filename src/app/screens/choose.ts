// Choose your drink (and your barista). The usucha side quest uses the same screen without the drink choice.
import type { Screen } from "../router.ts";
import { h } from "../../ui/dom.ts";
import { BARISTAS, startRun, type Drink } from "../../game/run.ts";
import { loadSettings } from "../../game/settings.ts";

export function chooseScreen(usucha: boolean): Screen {
  return (root, ctx) => {
    root.classList.add("view--panel");
    let drink: Drink = usucha ? "usucha" : "matcha-iced";
    let barista = 0;
    const radio = (name: string, label: string, note: string, checked: boolean, on: () => void) =>
      h("label.choice.choice--card", {},
        h("input", { type: "radio", name, checked, onchange: on }),
        h("span", {}, h("strong", {}, label), note ? h("small", {}, note) : null));
    root.append(
      h("h2.panel__title", {}, usucha ? "Usucha side quest" : "Choose your drink"),
      usucha
        ? h("p.panel__lead", {}, "Ceremonial matcha, drunk straight from the bowl. Three calm steps: sift, heat water, whisk.")
        : h("fieldset.choices", {},
          h("legend", {}, "Drink"),
          radio("drink", "Matcha", "Everyday matcha, iced latte", true, () => { drink = "matcha-iced"; }),
          radio("drink", "Hojicha", "Roasted tea, hot latte", false, () => { drink = "hojicha-hot"; }),
        ),
      h("fieldset.choices.choices--row", {},
        h("legend", {}, "Your barista"),
        ...BARISTAS.map((b, i) => radio("barista", b, "", i === 0, () => { barista = i; })),
      ),
      h("div.panel__bar", {},
        h("button.lr-btn.lr-btn--secondary", { type: "button", onclick: () => ctx.go("title") }, "← Title"),
        h("button.lr-btn.lr-btn--primary", {
          type: "button",
          onclick: () => {
            startRun(drink, ctx.seed, { relaxed: ctx.flags.relaxed || loadSettings().relaxed, barista });
            ctx.go("sift");
          },
        }, "Start"),
      ),
    );
  };
}
