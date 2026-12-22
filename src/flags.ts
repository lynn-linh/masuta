// Dev flags, like the portfolio's ?static (PRD: Dev flags).
export const SCREENS = [
  "title", "choose", "sift", "water", "whisk", "pour", "swirl", "results",
  "usucha", "map", "how-to", "settings", "input-lab", "replay",
] as const;
export type ScreenId = (typeof SCREENS)[number];

export interface Flags {
  /** No animation, final frames only (Figma captures, screenshots). */
  static: boolean;
  /** Jump straight to a screen: ?step=whisk. */
  step?: ScreenId;
  /** Fixed randomness for repeatable runs. */
  seed?: number;
  /** Play back a recorded trace (wired up in M1). */
  replay?: string;
  theme?: "light" | "dark";
  relaxed: boolean;
  /** The drink for a run opened straight on a step: ?drink=hojicha-hot (default matcha-iced). */
  drink?: "matcha-iced" | "hojicha-hot" | "usucha";
  /** Hit areas, fps, layout and live scores. */
  debug: boolean;
}

export function parseFlags(search: string): Flags {
  const q = new URLSearchParams(search);
  const step = q.get("step");
  const seed = q.get("seed");
  const flags: Flags = {
    static: q.has("static"),
    relaxed: q.has("relaxed"),
    debug: q.has("debug"),
  };
  if (step && (SCREENS as readonly string[]).includes(step)) flags.step = step as ScreenId;
  if (seed !== null && seed.trim() !== "" && Number.isFinite(Number(seed))) flags.seed = Math.trunc(Number(seed));
  const drink = q.get("drink");
  if (drink === "matcha-iced" || drink === "hojicha-hot" || drink === "usucha") flags.drink = drink;
  const replay = q.get("replay");
  if (replay) flags.replay = replay;
  if (q.has("night")) flags.theme = "dark";
  else if (q.has("day")) flags.theme = "light";
  return flags;
}
