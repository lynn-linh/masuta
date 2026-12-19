// Every threshold and target lives here so playtests can tune them in one place (PRD: Step mechanics).
// M0 holds only layout and input constants; step thresholds arrive with M1.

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
