// Title: the tea stall on a forest ground line (PRD: Screens in order). Gray-box until M2 art.
import type { Screen } from "../router.ts";
import { h } from "../../ui/dom.ts";
import { themeToggle } from "../../ui/theme.ts";
import { pixelCanvas, token } from "../../game/canvas.ts";
import { ART_SCALE } from "../../game/tuning.ts";

export const title: Screen = (root, ctx) => {
  const pc = pixelCanvas(root, ctx.frame.info.height, "A tea stall on a hill, at the edge of a forest");

  let menu: HTMLElement | null = null;
  const draw = () => {
    const { ctx: g, w, h: H } = pc;
    // The ground line sits just above the menu, so the stall is never hidden on short phones.
    const menuTop = menu ? menu.offsetTop : H * ART_SCALE * 0.62;
    const ground = Math.floor((menuTop - 20) / ART_SCALE);
    g.fillStyle = token("mist");
    g.fillRect(0, 0, w, H);
    // Back hill and front hill, stepped every 2 art px so they read as pixel art.
    for (const [color, base, amp, freq] of [["sprout", ground - 18, 10, 0.045], ["moss", ground - 6, 6, 0.07]] as const) {
      g.fillStyle = token(color);
      for (let x = 0; x < w; x += 2) {
        const top = Math.round(base - amp * Math.sin(x * freq + 1));
        g.fillRect(x, top, 2, ground - top);
      }
    }
    // Gray-box stall: counter, posts, roof.
    const sx = Math.round(w / 2 - 22);
    g.fillStyle = token("paper-deep");
    g.fillRect(sx, ground - 22, 44, 22);
    g.fillStyle = token("ink");
    g.fillRect(sx - 4, ground - 40, 52, 4);
    g.fillRect(sx, ground - 36, 2, 14);
    g.fillRect(sx + 42, ground - 36, 2, 14);
    g.fillRect(sx, ground - 23, 44, 1);
    // Ground line and forest floor.
    g.fillStyle = token("moss");
    g.fillRect(0, ground, w, 2);
    g.fillStyle = token("forest");
    g.fillRect(0, ground + 2, w, H - ground - 2);
  };
  const offResize = ctx.frame.onChange((f) => { pc.resize(f.height); draw(); });
  const themeObs = new MutationObserver(draw);
  themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  const btn = (label: string, to: Parameters<typeof ctx.go>[0], primary = false) =>
    h("button.lr-btn", { type: "button", className: `lr-btn ${primary ? "lr-btn--primary" : "lr-btn--secondary"}`, onclick: () => ctx.go(to) }, label);

  root.append(
    h("div.topbar", {}, themeToggle()),
    h("header.title", {},
      h("h1.title__name", {}, "masutā"),
      h("p.title__sub", {}, "マスター · a matcha game"),
    ),
    (menu = h("nav.menu", { "aria-label": "Main menu" },
      btn("Make a drink", "choose", true),
      btn("Usucha side quest", "usucha"),
      btn("Japan tea map", "map"),
      h("div.menu__row", {}, btn("How to play", "how-to"), btn("Settings", "settings")),
      ctx.flags.debug ? btn("Input lab", "input-lab") : null,
      h("a.lr-btn.lr-btn--link.menu__back", { href: "https://lynn-linh.github.io/#projects" }, "← Back to portfolio"),
    )),
  );
  draw();

  return () => { offResize(); themeObs.disconnect(); };
};
