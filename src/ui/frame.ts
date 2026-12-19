// The game area is always 390 logical px wide, then scaled to the device (PRD: Platforms).
// - desktop: a 390 × 844 phone frame centered on the forest band, side panel beside it
// - tablet:  full screen, game scaled up to about 600 px wide and centered
// - phone:   full screen; the logical height is whatever the phone's shape gives
import { DESKTOP_MIN_H, DESKTOP_MIN_W, FRAME_H, FRAME_W, TABLET_MAX_W } from "../game/tuning.ts";

export type LayoutMode = "desktop" | "tablet" | "phone";

export interface FrameInfo {
  mode: LayoutMode;
  /** Real px per logical px. */
  scale: number;
  /** Logical size of the game area. */
  width: number;
  height: number;
}

export function computeFrame(vw: number, vh: number): FrameInfo {
  if (vw >= DESKTOP_MIN_W && vh >= DESKTOP_MIN_H) {
    // Leave room for the bezel (12 logical px each side) and a margin above and below.
    const scale = Math.min(1, (vh - 64) / (FRAME_H + 24));
    return { mode: "desktop", scale, width: FRAME_W, height: FRAME_H };
  }
  const mode: LayoutMode = vw > FRAME_W * 1.25 ? "tablet" : "phone";
  const scale = Math.min(vw, TABLET_MAX_W) / FRAME_W;
  return { mode, scale, width: FRAME_W, height: Math.floor(vh / scale) };
}

type Listener = (f: FrameInfo) => void;

export class Frame {
  info: FrameInfo;
  private listeners = new Set<Listener>();

  constructor(private stage: HTMLElement, private slot: HTMLElement, readonly el: HTMLElement) {
    this.info = this.apply();
    const onResize = () => {
      const before = this.info;
      this.info = this.apply();
      if (before.height !== this.info.height || before.mode !== this.info.mode || before.scale !== this.info.scale) {
        this.listeners.forEach((l) => l(this.info));
      }
    };
    window.addEventListener("resize", onResize);
    window.visualViewport?.addEventListener("resize", onResize);
  }

  onChange(l: Listener): () => void {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  }

  /** Client (real px) → logical frame px. */
  toLogical = (clientX: number, clientY: number): { x: number; y: number } => {
    const r = this.el.getBoundingClientRect();
    const s = this.info.scale;
    // The bezel is part of the frame's border, so measure from the padding box.
    const bx = this.el.clientLeft * s;
    const by = this.el.clientTop * s;
    return { x: (clientX - r.left - bx) / s, y: (clientY - r.top - by) / s };
  };

  private apply(): FrameInfo {
    const vw = window.visualViewport?.width ?? window.innerWidth;
    const vh = window.visualViewport?.height ?? window.innerHeight;
    const f = computeFrame(vw, vh);
    this.stage.dataset.mode = f.mode;
    const st = this.el.style;
    st.setProperty("--s", String(f.scale));
    st.width = `${f.width}px`;
    st.height = `${f.height}px`;
    // The slot reserves the scaled size, since transforms don't affect layout.
    const outer = this.el.offsetWidth; // includes the bezel on desktop
    const outerH = this.el.offsetHeight;
    this.slot.style.width = `${outer * f.scale}px`;
    this.slot.style.height = `${outerH * f.scale}px`;
    return f;
  }
}
