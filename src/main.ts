// Boot: fonts, tokens, theme, frame, router (PRD: Project structure).
import "@fontsource/cormorant-garamond/600.css";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/600.css";
import "@fontsource/instrument-sans/400.css";
import "./styles/tokens.css";
import "./styles/components.css";
import "./styles/base.css";
import "./styles/screens.css";

import { parseFlags } from "./flags.ts";
import { Frame } from "./ui/frame.ts";
import { setTheme } from "./ui/theme.ts";
import { Router } from "./app/router.ts";
import { title } from "./app/screens/title.ts";
import { stub } from "./app/screens/stub.ts";
import { inputLab } from "./app/screens/inputLab.ts";
import { randomSeed } from "./game/rng.ts";
import { mountDebug } from "./ui/debug.ts";

const flags = parseFlags(location.search);
if (flags.theme) setTheme(flags.theme, false);
const root = document.documentElement;
root.classList.toggle("is-static", flags.static);
root.classList.toggle("is-relaxed", flags.relaxed);

const $ = (id: string) => document.getElementById(id)!;
const frame = new Frame($("stage"), $("frame-slot"), $("frame"));
const live = $("live");
const seed = flags.seed ?? randomSeed();

const router = new Router(
  $("screen"),
  { title, "input-lab": inputLab },
  stub,
  {
    flags,
    frame,
    seed,
    announce: (msg) => {
      live.textContent = "";
      requestAnimationFrame(() => { live.textContent = msg; });
    },
  },
);
router.go(flags.step ?? "title");

if (flags.debug) mountDebug(frame, () => router.current ?? "—", seed);
