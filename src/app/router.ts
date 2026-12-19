// Screen changes use the portfolio's "Rise" (PRD: Motion): the next screen slides up like a sheet.
// Same-document View Transitions where supported; a plain fade elsewhere; nothing with ?static.
import type { Flags, ScreenId } from "../flags.ts";
import type { Frame } from "../ui/frame.ts";

export interface ScreenCtx {
  flags: Flags;
  frame: Frame;
  seed: number;
  go: (id: ScreenId) => void;
  /** Reads a message to screen readers (polite live region). */
  announce: (msg: string) => void;
}

/** Builds the screen into `root`. May return a cleanup function. */
export type Screen = (root: HTMLElement, ctx: ScreenCtx) => void | (() => void);

export class Router {
  private cleanup: (() => void) | undefined;
  current: ScreenId | undefined;

  constructor(
    private host: HTMLElement,
    private screens: Partial<Record<ScreenId, Screen>>,
    private fallback: Screen,
    private ctx: Omit<ScreenCtx, "go">,
  ) {}

  go = (id: ScreenId): void => {
    const swap = () => this.mount(id);
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (this.current === undefined || this.ctx.flags.static) return swap();
    if (typeof document.startViewTransition === "function") {
      document.documentElement.dataset.vt = reduce ? "fade" : "rise";
      const vt = document.startViewTransition(swap);
      vt.finished.finally(() => delete document.documentElement.dataset.vt);
    } else {
      swap();
      this.host.firstElementChild?.classList.add("view--fade-in");
    }
  };

  private mount(id: ScreenId): void {
    this.cleanup?.();
    this.cleanup = undefined;
    this.host.replaceChildren();
    const view = document.createElement("div");
    view.className = `view view--${id}`;
    this.host.append(view);
    this.current = id;
    this.host.dataset.screen = id;
    const screen = this.screens[id] ?? this.fallback;
    const c = screen(view, { ...this.ctx, go: this.go });
    if (c) this.cleanup = c;
    // Move focus to the new screen's heading so keyboard and screen-reader users land in it.
    const h = view.querySelector<HTMLElement>("h1, h2");
    if (h) {
      h.tabIndex = -1;
      h.focus({ preventScroll: true });
    }
  }
}
