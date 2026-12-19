// A canvas drawn at art resolution (1 art px = 3 logical px) and scaled up with nearest-neighbor.
import { ART_SCALE, ART_W } from "./tuning.ts";

export interface PixelCanvas {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  /** Size in art px. */
  w: number;
  h: number;
  resize: (logicalH: number) => void;
}

export function pixelCanvas(parent: HTMLElement, logicalH: number, label: string): PixelCanvas {
  const canvas = document.createElement("canvas");
  canvas.className = "pixel-canvas";
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", label);
  parent.prepend(canvas);
  const ctx = canvas.getContext("2d", { alpha: false })!;
  const pc: PixelCanvas = {
    canvas,
    ctx,
    w: ART_W,
    h: 0,
    resize(h: number) {
      pc.h = Math.ceil(h / ART_SCALE);
      canvas.width = pc.w;
      canvas.height = pc.h;
      canvas.style.width = `${pc.w * ART_SCALE}px`;
      canvas.style.height = `${pc.h * ART_SCALE}px`;
      ctx.imageSmoothingEnabled = false;
    },
  };
  pc.resize(logicalH);
  return pc;
}

/** Reads a CSS custom property (a token) so canvas art follows Day / Night. */
export function token(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim() || "#f0f";
}
