// Pointer + keyboard input, recorded as a trace (PRD: Scoring rules).
// The recorder itself is pure (no DOM), so tests feed it plain events; attachInput() wires it to an element.
import { RESAMPLE_HZ } from "./tuning.ts";

export type PointerKind = "mouse" | "touch" | "pen" | "unknown";
export type PointerPhase = "down" | "move" | "up" | "cancel";
export type KeyPhase = "keydown" | "keyup";

/** t is ms since the recording started; x, y are logical frame px (0..390 across). */
export interface PointerSample { t: number; k: PointerPhase; id: number; x: number; y: number; p: PointerKind }
export interface KeySample { t: number; k: KeyPhase; key: string }
/** A scene's own moment, e.g. Water's "pour now" button. Recorded so replays and scoring see it. */
export interface MarkSample { t: number; k: "mark"; name: string }
export type TraceEvent = PointerSample | KeySample | MarkSample;

/** What a step needs besides the input to score the same way again (drink, Relaxed mode, clumps from sifting). */
export interface TraceContext { drink?: string; relaxed?: boolean; clumps?: number }

export interface Trace {
  v: 1;
  step: string;
  seed?: number;
  /** ISO time the recording started (for the replay file only, never sent anywhere). */
  startedAt: string;
  /** Logical size of the area the coordinates are in. */
  width: number;
  height: number;
  ctx?: TraceContext;
  events: TraceEvent[];
}

export interface Point { t: number; x: number; y: number }
/** `open`: the pointer was still down when the trace ended (a live stroke). */
export interface Stroke { id: number; kind: PointerKind; points: Point[]; cancelled: boolean; open: boolean }

const round1 = (n: number) => Math.round(n * 10) / 10;

export function isPointer(e: TraceEvent): e is PointerSample {
  return e.k === "down" || e.k === "move" || e.k === "up" || e.k === "cancel";
}

export class TraceRecorder {
  private events: TraceEvent[] = [];
  private t0: number;
  private down = new Set<number>();
  readonly trace: Omit<Trace, "events">;

  constructor(opts: { step: string; width: number; height: number; seed?: number; now: number; startedAt?: string; ctx?: TraceContext }) {
    this.t0 = opts.now;
    this.trace = {
      v: 1,
      step: opts.step,
      width: opts.width,
      height: opts.height,
      startedAt: opts.startedAt ?? new Date().toISOString(),
      ...(opts.seed === undefined ? {} : { seed: opts.seed }),
      ...(opts.ctx ? { ctx: opts.ctx } : {}),
    };
  }

  /** Returns false if the sample was ignored (a move or up for a pointer that isn't down). */
  pointer(k: PointerPhase, id: number, x: number, y: number, p: PointerKind, now: number): boolean {
    if (k === "down") this.down.add(id);
    else if (!this.down.has(id)) return false;
    if (k === "up" || k === "cancel") this.down.delete(id);
    this.events.push({ t: round1(now - this.t0), k, id, x: round1(x), y: round1(y), p });
    return true;
  }

  key(k: KeyPhase, key: string, now: number): void {
    this.events.push({ t: round1(now - this.t0), k, key });
  }

  mark(name: string, now: number): void {
    this.events.push({ t: round1(now - this.t0), k: "mark", name });
  }

  get length(): number { return this.events.length; }
  isDown(id?: number): boolean { return id === undefined ? this.down.size > 0 : this.down.has(id); }

  finish(): Trace {
    return { ...this.trace, events: this.events.slice() };
  }
}

/** Groups pointer samples into strokes: one per down → up/cancel. A stroke still open at the end is kept. */
export function strokes(trace: Pick<Trace, "events">): Stroke[] {
  const open = new Map<number, Stroke>();
  const done: Stroke[] = [];
  for (const e of trace.events) {
    if (!isPointer(e)) continue;
    if (e.k === "down") {
      const s: Stroke = { id: e.id, kind: e.p, points: [{ t: e.t, x: e.x, y: e.y }], cancelled: false, open: true };
      open.set(e.id, s);
      done.push(s);
      continue;
    }
    const s = open.get(e.id);
    if (!s) continue;
    const last = s.points[s.points.length - 1];
    // Skip exact duplicates (coalesced events can repeat the last sample).
    if (!last || last.t !== e.t || last.x !== e.x || last.y !== e.y) s.points.push({ t: e.t, x: e.x, y: e.y });
    if (e.k === "up" || e.k === "cancel") {
      s.cancelled = e.k === "cancel";
      s.open = false;
      open.delete(e.id);
    }
  }
  return done;
}

/** Times of each press (pointer down or keydown of the given keys). */
export function presses(trace: Pick<Trace, "events">, keys: readonly string[] = [" "]): number[] {
  return trace.events
    .filter((e) => e.k === "down" || (e.k === "keydown" && keys.includes(e.key)))
    .map((e) => e.t);
}

/**
 * Resamples a stroke to a fixed rate by linear interpolation, from its first sample to its last.
 * Devices report pointer moves at 60–240 Hz; scoring always reads the resampled points.
 */
export function resample(points: readonly Point[], hz: number = RESAMPLE_HZ): Point[] {
  const first = points[0];
  if (!first) return [];
  if (points.length === 1) return [{ ...first }];
  const last = points[points.length - 1]!;
  const dt = 1000 / hz;
  const out: Point[] = [];
  let j = 0;
  for (let t = first.t; t <= last.t + 1e-9; t += dt) {
    while (j < points.length - 2 && points[j + 1]!.t < t) j++;
    const a = points[j]!;
    const b = points[j + 1]!;
    const span = b.t - a.t;
    const u = span > 0 ? Math.min(1, Math.max(0, (t - a.t) / span)) : 1;
    out.push({ t, x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u });
  }
  return out;
}

/** Average pointer-move rate of a stroke, in Hz (for the debug overlay). */
export function sampleRate(s: Stroke): number {
  const n = s.points.length;
  if (n < 2) return 0;
  const ms = s.points[n - 1]!.t - s.points[0]!.t;
  return ms > 0 ? ((n - 1) * 1000) / ms : 0;
}

// ---------------------------------------------------------------------------
// DOM binding

export interface AttachOptions {
  /** Converts a client point to logical frame px. */
  toLogical: (clientX: number, clientY: number) => { x: number; y: number };
  /** Called after each recorded event, e.g. to redraw. */
  onEvent?: (e: TraceEvent) => void;
  /** Keys to record; others pass through (Tab still moves focus). */
  keys?: readonly string[];
  now?: () => number;
}

const kindOf = (t: string): PointerKind => (t === "mouse" || t === "touch" || t === "pen" ? t : "unknown");

/** Records pointer events on `el` and keyboard events on the window. Returns a function that detaches. */
export function attachInput(el: HTMLElement, rec: TraceRecorder, opts: AttachOptions): () => void {
  const now = opts.now ?? (() => performance.now());
  const keys = opts.keys ?? [" ", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Enter"];
  const push = (k: PointerPhase, ev: PointerEvent, t: number) => {
    const { x, y } = opts.toLogical(ev.clientX, ev.clientY);
    if (rec.pointer(k, ev.pointerId, x, y, kindOf(ev.pointerType), t)) {
      opts.onEvent?.({ t, k, id: ev.pointerId, x, y, p: kindOf(ev.pointerType) });
    }
  };

  const onDown = (ev: PointerEvent) => {
    if (ev.button > 0) return; // primary button / touch / pen tip only
    ev.preventDefault();
    try { el.setPointerCapture(ev.pointerId); } catch { /* pointer already gone; keep recording */ }
    push("down", ev, ev.timeStamp || now());
  };
  const onMove = (ev: PointerEvent) => {
    if (!rec.isDown(ev.pointerId)) return;
    // Coalesced events keep every sample on high-rate screens instead of one per frame.
    const list = typeof ev.getCoalescedEvents === "function" ? ev.getCoalescedEvents() : [];
    for (const c of list.length ? list : [ev]) push("move", c, c.timeStamp || now());
  };
  const onUp = (ev: PointerEvent) => push("up", ev, ev.timeStamp || now());
  const onCancel = (ev: PointerEvent) => push("cancel", ev, ev.timeStamp || now());

  const target = (ev: KeyboardEvent) => ev.target as HTMLElement | null;
  const typing = (ev: KeyboardEvent) => {
    const tag = target(ev)?.tagName;
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
  };
  const onKey = (ev: KeyboardEvent) => {
    if (ev.repeat || typing(ev) || !keys.includes(ev.key)) return;
    // Space and Enter on a focused button belong to the button.
    if ((ev.key === " " || ev.key === "Enter") && target(ev)?.closest("button, a")) return;
    ev.preventDefault();
    const k: KeyPhase = ev.type === "keydown" ? "keydown" : "keyup";
    const t = ev.timeStamp || now();
    rec.key(k, ev.key, t);
    opts.onEvent?.({ t, k, key: ev.key });
  };

  el.addEventListener("pointerdown", onDown);
  el.addEventListener("pointermove", onMove);
  el.addEventListener("pointerup", onUp);
  el.addEventListener("pointercancel", onCancel);
  window.addEventListener("keydown", onKey);
  window.addEventListener("keyup", onKey);
  return () => {
    el.removeEventListener("pointerdown", onDown);
    el.removeEventListener("pointermove", onMove);
    el.removeEventListener("pointerup", onUp);
    el.removeEventListener("pointercancel", onCancel);
    window.removeEventListener("keydown", onKey);
    window.removeEventListener("keyup", onKey);
  };
}
