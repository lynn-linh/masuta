// Gray-box drawing in art pixels. Positions are given in logical px (as the scenes and scoring use)
// and snapped to the art grid (1 art px = 3 logical px). Colors are token names, so Day / Night follow.
import { token } from "./canvas.ts";
import { ART_SCALE } from "./tuning.ts";

export type G = CanvasRenderingContext2D;
export const ap = (v: number): number => Math.round(v / ART_SCALE);

const cache = new Map<string, string>();
/** Token colors, read once per frame (call resetColors() at the start of each frame). */
export function c(name: string): string {
  let v = cache.get(name);
  if (!v) cache.set(name, (v = token(name)));
  return v;
}
export const resetColors = (): void => cache.clear();

export function clear(g: G, color = "paper"): void {
  g.fillStyle = c(color);
  g.fillRect(0, 0, g.canvas.width, g.canvas.height);
}

/** A filled rectangle, logical px. */
export function rect(g: G, color: string, x: number, y: number, w: number, h: number): void {
  g.fillStyle = c(color);
  g.fillRect(ap(x), ap(y), Math.max(1, ap(x + w) - ap(x)), Math.max(1, ap(y + h) - ap(y)));
}

/** A 1-art-px outline rectangle, logical px. */
export function box(g: G, color: string, x: number, y: number, w: number, h: number): void {
  const x0 = ap(x), y0 = ap(y), x1 = ap(x + w) - 1, y1 = ap(y + h) - 1;
  g.fillStyle = c(color);
  g.fillRect(x0, y0, x1 - x0 + 1, 1);
  g.fillRect(x0, y1, x1 - x0 + 1, 1);
  g.fillRect(x0, y0, 1, y1 - y0 + 1);
  g.fillRect(x1, y0, 1, y1 - y0 + 1);
}

/** A circle in art px (midpoint algorithm): outline, or filled. Optionally only the lower half. */
export function circle(g: G, color: string, cx: number, cy: number, r: number, opts: { fill?: boolean; lower?: boolean; dashed?: boolean } = {}): void {
  g.fillStyle = c(color);
  const x0 = ap(cx), y0 = ap(cy);
  let x = ap(r), y = 0, err = 1 - x;
  const plot = (px: number, py: number, i: number) => {
    if (opts.lower && py < y0) return;
    if (opts.dashed && i % 4 > 1) return;
    g.fillRect(px, py, 1, 1);
  };
  let i = 0;
  while (x >= y) {
    if (opts.fill) {
      for (const [ya, w] of [[y0 + y, x], [y0 - y, x], [y0 + x, y], [y0 - x, y]] as const) {
        if (opts.lower && ya < y0) continue;
        g.fillRect(x0 - w, ya, 2 * w + 1, 1);
      }
    } else {
      plot(x0 + x, y0 + y, i); plot(x0 - x, y0 + y, i); plot(x0 + x, y0 - y, i); plot(x0 - x, y0 - y, i);
      plot(x0 + y, y0 + x, i); plot(x0 - y, y0 + x, i); plot(x0 + y, y0 - x, i); plot(x0 - y, y0 - x, i);
    }
    y++; i++;
    if (err < 0) err += 2 * y + 1;
    else { x--; err += 2 * (y - x) + 1; }
  }
}

/** Bresenham line, logical px in, art px out, so strokes stay crisp. */
export function line(g: G, color: string, ax: number, ay: number, bx: number, by: number, dashed = false): void {
  g.fillStyle = c(color);
  pixelLine(g, ap(ax), ap(ay), ap(bx), ap(by), dashed);
}

export function pixelLine(g: G, x0: number, y0: number, x1: number, y1: number, dashed = false): void {
  x0 = Math.floor(x0); y0 = Math.floor(y0); x1 = Math.floor(x1); y1 = Math.floor(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (let i = 0; ; i++) {
    if (!dashed || i % 4 < 2) g.fillRect(x0, y0, 1, 1);
    if (x0 === x1 && y0 === y1) return;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}

/** A meter: outline plus a fill share (0..1), vertical (fills from the bottom) or horizontal. */
export function meter(g: G, x: number, y: number, w: number, h: number, share: number, color = "moss", vertical = true): void {
  rect(g, "paper-deep", x, y, w, h);
  const s = Math.min(1, Math.max(0, share));
  if (vertical) rect(g, color, x, y + h * (1 - s), w, h * s);
  else rect(g, color, x, y, w * s, h);
  box(g, "ink", x, y, w, h);
}
