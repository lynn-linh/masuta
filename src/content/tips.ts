// One tip per step, picked from the weakest measure (PRD: Scoring rules).
// Written as advice, never as a judgment. Lynn's wording wins: flag any change to it.
import type { StepId } from "../game/run.ts";

export const TIPS: Record<StepId, Record<string, string>> = {
  sift: {
    rhythm: "Try a steadier beat, like a slow metronome.",
    aim: "Follow the sifter so it stays over the bowl.",
    clumps: "Ease off a little: very fast taps drop clumps.",
  },
  water: {
    timing: "Tap just before the needle reaches the glow.",
    fill: "Let go as the stream thins: that's the line coming.",
  },
  whisk: {
    rhythm: "Keep an even back-and-forth, like a pendulum.",
    range: "Try to keep each stroke about the same width.",
    control: "Keep the whisk in the middle of the bowl.",
    steadiness: "Draw the foam circles slowly, at an even size.",
  },
  pour: { steadiness: "Ease the pour: keep the stream thin and even." },
  swirl: { flow: "Draw round, unhurried circles." },
};

export const GOOD_TIP: Record<StepId, string> = {
  sift: "A soft, even dusting. Keep that beat.",
  water: "Right in the glow. Your matcha stays sweet.",
  whisk: "Fine, even foam. That's the motion.",
  pour: "A slow, steady pour. Clean layers.",
  swirl: "Smooth, even circles.",
};
