// Every threshold and target lives here so playtests can tune them in one place (PRD: Step mechanics).
// Layout and input constants first, then the M1 step thresholds.

/** Logical width of the game area, in CSS px before scaling. Every device maps to this. */
export const FRAME_W = 390;
/** Logical height of the desktop phone frame. Phones use their own height (see ui/frame.ts). */
export const FRAME_H = 844;
/** One art pixel = this many logical px. 390 / 3 = 130 art px across. */
export const ART_SCALE = 3;
export const ART_W = FRAME_W / ART_SCALE;

/** Scoring reads traces resampled to this rate, so a 120 Hz phone and a 60 Hz mouse score the same. */
export const RESAMPLE_HZ = 60;

/** Fixed simulation step for the game loop. */
export const STEP_MS = 1000 / 60;

/** Layout breakpoints, in real CSS px. */
export const DESKTOP_MIN_W = 900;
export const DESKTOP_MIN_H = 640;
export const TABLET_MAX_W = 600;

// ---------------------------------------------------------------------------
// M1 step tuning. Every value is a starting point for playtests.
// Score ranges are [best, worst]: a value at or past `best` scores 100, at or past `worst` scores 0.
// `relaxed` holds the overrides for Relaxed mode (wider bands, slower needle, no timer).

/** Tiers: Sprout 0–49, Leaf 50–79, Canopy 80–100. */
export const TIER = { leaf: 50, canopy: 80 } as const;

export const SIFT = {
  /** Grams of powder in the bowl that finish the step. */
  targetG: { latte: 3, usucha: 2 },
  gPerPuff: 0.15,
  /** Puffs closer together than this (about 6 a second) drop a clump. */
  clumpGapMs: 1000 / 6,
  /** A drag counts as a shake when it turns back after moving this far. */
  shakeMinPx: 14,
  /** The sifter drifts side to side; the player keeps it over the bowl. */
  driftAmpPx: 70,
  driftPeriodMs: 7000,
  /** Powder lands in the bowl within this distance of its center. */
  bowlHalfPx: 54,
  /** ← / → move the sifter this far. */
  nudgePx: 18,
  /** No fail state: the step finishes after this many puffs anyway. */
  maxPuffs: 60,
  rhythmCv: [0.12, 0.6],
  aimShare: [0.95, 0.5],
  relaxed: { driftAmpPx: 35, bowlHalfPx: 72, rhythmCv: [0.18, 0.8] },
} as const;

export const WATER = {
  /** °F: [low, high, center] of the glowing band. */
  bands: {
    "matcha-iced": [170, 180, 176],
    "hojicha-hot": [185, 194, 190],
    usucha: [167, 176, 172],
  },
  /** The thermometer's scale, °F. */
  scaleF: [140, 212],
  /** One full rise and fall of the needle at first… */
  firstCycleMs: 3200,
  /** …each cycle this much faster… */
  speedUp: 0.12,
  /** …until it reaches this. */
  minCycleMs: 1800,
  catches: 3,
  /** |ms early or late| vs. the needle crossing the band's center. */
  timingMs: [40, 400],
  /** Fill line, ml. */
  fillMl: { latte: 35, usucha: 70 },
  pourMlPerS: 22,
  /** The stream thins over the last few ml before the line… */
  thinWithinMl: 12,
  /** …down to this share of full flow. */
  thinMin: 0.25,
  /** A release counts as "done" once the bowl holds this share of the line. */
  doneAtShare: 0.5,
  /** |ml − line| / line. */
  fillErr: [0.03, 0.4],
  relaxed: { firstCycleMs: 4800, speedUp: 0.06, minCycleMs: 3200, timingMs: [80, 600], bandPadF: 3, fillErr: [0.06, 0.5] },
} as const;

export const WHISK = {
  bowlR: 120,
  /** A turn only counts once the whisk has swung back this far (px). */
  minSwingPx: 30,
  /** Hysteresis for spotting a turn, px. */
  turnPx: 8,
  /** Gap between turns for full foam: 250–500 ms is 2–4 turns a second. Slower fills less. */
  paceGapMs: [250, 500],
  foamNeeded: 24,
  /** Extra foam needed per clump left from sifting. */
  perClump: 2,
  /** Straightness (chord ÷ path) of a swing: a zigzag is near 1, a half circle is 0.64. */
  straight: [0.92, 0.72],
  /** Foam from a curved (circular) swing, as a share of a straight one. */
  circleGain: 0.1,
  rhythmCv: [0.15, 0.6],
  rangeCv: [0.12, 0.5],
  control: [0.97, 0.6],
  /** Lift: hold this long near the center, then let go. */
  liftHoldMs: 1000,
  centerR: 45,
  /** Usucha only: slow foam circles before the lift. */
  swirlTurns: 2,
  swirlMinR: 12,
  relaxed: { paceGapMs: [250, 800], centerR: 70, control: [0.9, 0.5], rhythmCv: [0.2, 0.8], rangeCv: [0.18, 0.7] },
} as const;

export const POUR = {
  /** Drag this far from where you pressed for full speed. */
  maxDragPx: 180,
  /** The slow band, as a share of full speed. */
  slow: [0.12, 0.42],
  /** Share of the drink poured per second at full speed (≈3.5 s in the slow band). */
  fillPerS: 0.95,
  /** Ignore this much of each hold while the pour starts. */
  rampMs: 250,
  /** Spread (std) of pour speed, as a share of full speed. */
  wobble: [0.03, 0.2],
  /** Share of pour time spent in the slow band. */
  inSlow: [0.9, 0.3],
  /** Keyboard: ↑ / ↓ step and starting speed. */
  keyStep: 0.1,
  keyStart: 0.3,
  relaxed: { slow: [0.08, 0.5], wobble: [0.05, 0.28], inSlow: [0.8, 0.2] },
} as const;

export const SWIRL = {
  turns: 3,
  /** Points nearer the center than this don't count toward the circle. */
  minR: 20,
  /** Spread (CV) of the circle's radius: roundness. */
  radiusCv: [0.1, 0.4],
  /** Spread (CV) of angular speed: steadiness. */
  speedCv: [0.2, 0.7],
  relaxed: { radiusCv: [0.15, 0.55], speedCv: [0.3, 0.9] },
} as const;

/** Widens `as const` literals to plain numbers, so a Relaxed value can replace a standard one. */
export type Tuned<T> = {
  [K in keyof T]: T[K] extends number ? number
    : T[K] extends readonly [number, number] ? readonly [number, number]
    : T[K] extends object ? Tuned<T[K]> : T[K];
};

/** A step's values, with its Relaxed overrides merged in when `relaxed` is on. */
export function tune<T extends { relaxed: object }>(t: T, relaxed: boolean): Tuned<Omit<T, "relaxed">> {
  const { relaxed: r, ...base } = t;
  return (relaxed ? { ...base, ...r } : base) as Tuned<Omit<T, "relaxed">>;
}
