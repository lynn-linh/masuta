import { describe, expect, it } from "vitest";
import { parseFlags } from "../src/flags.ts";
import { makeRng } from "../src/game/rng.ts";

describe("parseFlags", () => {
  it("defaults to everything off", () => {
    expect(parseFlags("")).toEqual({ static: false, relaxed: false, debug: false });
  });

  it("reads every flag", () => {
    expect(parseFlags("?static&step=whisk&seed=42&debug&relaxed&night&replay=run1.json")).toEqual({
      static: true,
      step: "whisk",
      seed: 42,
      debug: true,
      relaxed: true,
      theme: "dark",
      replay: "run1.json",
    });
    expect(parseFlags("?day").theme).toBe("light");
  });

  it("ignores unknown steps and bad seeds", () => {
    const f = parseFlags("?step=brew&seed=abc");
    expect(f.step).toBeUndefined();
    expect(f.seed).toBeUndefined();
    expect(parseFlags("?seed=").seed).toBeUndefined();
    expect(parseFlags("?seed=0").seed).toBe(0);
  });
});

describe("makeRng", () => {
  it("repeats for the same seed and stays in [0, 1)", () => {
    const a = makeRng(42);
    const b = makeRng(42);
    const xs = Array.from({ length: 1000 }, () => a());
    expect(xs.slice(0, 5)).toEqual(Array.from({ length: 5 }, () => b()));
    expect(xs.every((x) => x >= 0 && x < 1)).toBe(true);
    expect(makeRng(43)()).not.toBe(xs[0]);
  });
});
