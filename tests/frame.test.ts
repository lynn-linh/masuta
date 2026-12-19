import { describe, expect, it } from "vitest";
import { computeFrame } from "../src/ui/frame.ts";

describe("computeFrame", () => {
  it("iPhone 12–15 portrait: full screen, 1:1", () => {
    expect(computeFrame(390, 844)).toEqual({ mode: "phone", scale: 1, width: 390, height: 844 });
  });

  it("small and large phones keep 390 logical px across", () => {
    const se = computeFrame(375, 667);
    expect(se.mode).toBe("phone");
    expect(se.width).toBe(390);
    expect(se.height).toBe(Math.floor(667 / (375 / 390)));
    expect(computeFrame(430, 932).scale).toBeCloseTo(430 / 390);
  });

  it("tablet caps the game at 600 px wide", () => {
    const f = computeFrame(768, 1024);
    expect(f.mode).toBe("tablet");
    expect(f.scale * 390).toBeCloseTo(600);
  });

  it("desktop shows the 390 × 844 frame, shrunk to fit short windows", () => {
    expect(computeFrame(1440, 1000)).toMatchObject({ mode: "desktop", scale: 1, height: 844 });
    const short = computeFrame(1280, 720);
    expect(short.mode).toBe("desktop");
    expect(short.scale).toBeLessThan(1);
    expect((844 + 24) * short.scale).toBeLessThanOrEqual(720 - 64 + 1e-9);
  });
});
