// Fixed-step update, render at display rate (PRD: Technical architecture).
// Pauses while the tab is hidden; with ?static it renders one frame and stops.
import { STEP_MS } from "./tuning.ts";

export interface LoopHandlers {
  update: (dtMs: number) => void;
  /** alpha: 0..1, how far between the last two updates (for smooth tweens). */
  render: (alpha: number) => void;
}

export interface Loop { stop: () => void; readonly fps: number }

export function startLoop(h: LoopHandlers, opts: { static?: boolean } = {}): Loop {
  if (opts.static) {
    h.update(STEP_MS);
    h.render(1);
    return { stop: () => {}, fps: 0 };
  }
  let raf = 0;
  let last = performance.now();
  let acc = 0;
  let fps = 0;
  let frames = 0;
  let fpsT = last;
  let running = true;

  const frame = (now: number) => {
    // Cap the catch-up after a stall so the sim never spirals.
    acc += Math.min(now - last, 250);
    last = now;
    while (acc >= STEP_MS) {
      h.update(STEP_MS);
      acc -= STEP_MS;
    }
    h.render(acc / STEP_MS);
    frames++;
    if (now - fpsT >= 500) {
      fps = (frames * 1000) / (now - fpsT);
      frames = 0;
      fpsT = now;
    }
    raf = requestAnimationFrame(frame);
  };
  const onVis = () => {
    if (document.hidden) cancelAnimationFrame(raf);
    else if (running) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  };
  document.addEventListener("visibilitychange", onVis);
  raf = requestAnimationFrame(frame);
  return {
    stop: () => {
      running = false;
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", onVis);
    },
    get fps() { return fps; },
  };
}
