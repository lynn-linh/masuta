// ?debug overlay: layout, fps, screen, seed. Hit areas and live scores join it in M1.
import type { Frame } from "./frame.ts";

export function mountDebug(frame: Frame, screen: () => string, seed: number): void {
  const el = document.createElement("div");
  el.className = "debug";
  el.setAttribute("aria-hidden", "true");
  document.body.append(el);
  let frames = 0;
  let t0 = performance.now();
  let fps = 0;
  const tick = (now: number) => {
    frames++;
    if (now - t0 >= 500) {
      fps = (frames * 1000) / (now - t0);
      frames = 0;
      t0 = now;
      const f = frame.info;
      el.textContent = `${fps.toFixed(0)} fps · ${f.mode} ×${f.scale.toFixed(2)} · ${f.width}×${f.height} · ${screen()} · seed ${seed}`;
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
