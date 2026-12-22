import { describe, expect, it } from "vitest";
import { badges, canRetry, clumpsOf, newRun, nextAfter, recordResult, startRetry, tierOf, type StepResult } from "../src/game/run.ts";

const res = (scores: Record<string, number | null>, raw: Record<string, number> = {}): StepResult => ({ scores, raw, tip: "" });

describe("run", () => {
  it("goes through five steps for a latte and three for usucha", () => {
    const latte = newRun("matcha-iced", 1);
    expect(nextAfter(latte, "sift")).toBe("water");
    expect(nextAfter(latte, "pour")).toBe("swirl");
    expect(nextAfter(latte, "swirl")).toBe("results");
    const u = newRun("usucha", 1);
    expect(nextAfter(u, "whisk")).toBe("results");
  });

  it("tiers: Sprout 0–49, Leaf 50–79, Canopy 80–100", () => {
    expect([0, 49, 50, 79, 80, 100].map(tierOf)).toEqual(["sprout", "sprout", "leaf", "leaf", "canopy", "canopy"]);
  });

  it("adds step scores up into badges", () => {
    const r = newRun("hojicha-hot", 1);
    recordResult(r, "sift", res({ rhythm: 80, aim: 60 }, { clumps: 2 }));
    recordResult(r, "water", res({ timing: 90, fill: 70 }));
    recordResult(r, "whisk", res({ rhythm: 40, range: 100, control: 50 }));
    recordResult(r, "pour", res({ steadiness: 55 }));
    recordResult(r, "swirl", { ...res({ flow: null }), skipped: true });
    const b = Object.fromEntries(badges(r).map((x) => [x.id, x]));
    expect(b.rhythm).toMatchObject({ score: 60, tier: "leaf" });
    expect(b.timing).toMatchObject({ score: 90, tier: "canopy" });
    expect(b.precision).toMatchObject({ score: 60 });
    expect(b.steadiness).toMatchObject({ score: 55 });
    expect(b.flow).toMatchObject({ kept: true, score: null });
    expect(clumpsOf(r)).toBe(2);
  });

  it("usucha has four badges; steadiness comes from the foam swirl", () => {
    const r = newRun("usucha", 1);
    recordResult(r, "whisk", res({ rhythm: 70, range: 70, control: 70, steadiness: 85 }));
    const b = badges(r);
    expect(b.map((x) => x.id)).toEqual(["rhythm", "timing", "precision", "steadiness"]);
    expect(b[3]!.score).toBe(85);
    expect(b[1]!.score).toBeNull();
  });

  it("each step can be retried once, then goes back to results", () => {
    const r = newRun("matcha-iced", 1);
    recordResult(r, "sift", res({ rhythm: 10 }));
    expect(canRetry(r, "sift")).toBe(true);
    startRetry(r, "sift");
    expect(recordResult(r, "sift", res({ rhythm: 90 }))).toBe("results");
    expect(canRetry(r, "sift")).toBe(false);
    expect(r.results.sift!.scores.rhythm).toBe(90);
  });
});
