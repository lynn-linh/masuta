// Where each step's pieces sit, in logical px. Scenes draw from these and scoring measures against them,
// so both always agree. The game is 390 px wide; the height depends on the phone, so y is a share of it.
import { WHISK } from "./tuning.ts";

export interface Area { width: number; height: number }

export const siftGeo = (a: Area) => ({
  bowlX: a.width / 2,
  bowlY: Math.round(a.height * 0.66),
  sifterY: Math.round(a.height * 0.38),
});

export const waterGeo = (a: Area) => ({
  thermoX: 66,
  thermoTop: Math.round(a.height * 0.26),
  thermoBottom: Math.round(a.height * 0.72),
  bowlX: 250,
  bowlY: Math.round(a.height * 0.68),
});

export const whiskGeo = (a: Area) => ({ cx: a.width / 2, cy: Math.round(a.height * 0.5), r: WHISK.bowlR });

export const pourGeo = (a: Area) => ({ glassX: a.width / 2, glassBottom: Math.round(a.height * 0.74), glassTop: Math.round(a.height * 0.4) });

export const swirlGeo = (a: Area) => ({ cx: a.width / 2, cy: Math.round(a.height * 0.52), r: 100 });
