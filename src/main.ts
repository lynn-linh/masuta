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
import { stepScreen } from "./app/screens/step.ts";
import { chooseScreen } from "./app/screens/choose.ts";
import { results } from "./app/screens/results.ts";
import { settings } from "./app/screens/settings.ts";
import { replay } from "./app/screens/replay.ts";
import { sift } from "./game/scenes/sift.ts";
import { water } from "./game/scenes/water.ts";
import { whisk } from "./game/scenes/whisk.ts";
import { pour } from "./game/scenes/pour.ts";
import { swirl } from "./game/scenes/swirl.ts";
import { loadSettings } from "./game/settings.ts";
import { getRun } from "./game/run.ts";
import { randomSeed } from "./game/rng.ts";
import { mountDebug } from "./ui/debug.ts";

const flags = parseFlags(location.search);
if (flags.theme) setTheme(flags.theme, false);
const root = document.documentElement;
root.classList.toggle("is-static", flags.static);
root.classList.toggle("is-relaxed", flags.relaxed || loadSettings().relaxed);

const $ = (id: string) => document.getElementById(id)!;
const frame = new Frame($("stage"), $("frame-slot"), $("frame"));
const live = $("live");
const seed = flags.seed ?? randomSeed();

const router = new Router(
  $("screen"),
  {
    title,
    "input-lab": inputLab,
    choose: chooseScreen(false),
    usucha: chooseScreen(true),
    sift: stepScreen("sift", sift),
    water: stepScreen("water", water),
    whisk: stepScreen("whisk", whisk),
    pour: stepScreen("pour", pour),
    swirl: stepScreen("swirl", swirl),
    results,
    settings,
    replay,
  },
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
router.go(flags.replay ? "replay" : flags.step ?? "title");

if (flags.debug) {
  mountDebug(frame, () => router.current ?? "—", seed);
  // For the fixture recorder (tests/e2e/record.spec.ts) and poking around in the console.
  (window as unknown as { masuta: unknown }).masuta = { getRun };
}
