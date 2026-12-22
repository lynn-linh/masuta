// Records fixture traces through the real game: trusted mouse events from Chromium, through attachInput,
// the TraceRecorder and the scene. Only runs with RECORD=1:
//   RECORD=1 npx playwright test record --project=desktop
// The motion is scripted with human-ish wobble; swap in real phone traces from playtests when we have them.
import { writeFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { advance, frameHeight, next, toPage } from "./helpers.ts";

test.skip(!process.env.RECORD, "set RECORD=1 to re-record the fixture traces");

let seed = 11;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

/** Moves the mouse along f(t) (logical px) in real time, about 120 Hz. */
async function draw(page: Page, ms: number, f: (t: number) => { x: number; y: number }, { down = true, up = true } = {}) {
  const t0 = Date.now();
  // One transform for the whole stroke (the frame doesn't move), so moves stay near 120 Hz.
  const o = await toPage(page, 0, 0);
  const one = await toPage(page, 1, 1);
  const at = (q: { x: number; y: number }) => ({ x: o.x + q.x * (one.x - o.x), y: o.y + q.y * (one.y - o.y) });
  let p = at(f(0));
  await page.mouse.move(p.x, p.y);
  if (down) await page.mouse.down();
  while (Date.now() - t0 < ms) {
    p = at(f(Date.now() - t0));
    await page.mouse.move(p.x, p.y);
    await page.waitForTimeout(6);
  }
  if (up) await page.mouse.up();
}

const names: Record<string, string> = { sift: "sift-taps", whisk: "whisk-zigzag", pour: "pour-slow", swirl: "swirl-circles" };

/** Writes the traces at the end: a new file in tests/traces makes Vite reload the page (replay globs it). */
async function saveAll(page: Page) {
  const traces = await page.evaluate(() => {
    const run = (window as unknown as { masuta: { getRun: () => { results: Record<string, { trace: unknown }> } } }).masuta.getRun();
    return Object.fromEntries(Object.entries(run.results).map(([k, v]) => [k, v.trace]));
  });
  for (const [step, name] of Object.entries(names)) writeFileSync(`tests/traces/${name}.json`, JSON.stringify(traces[step]) + "\n");
}

test("record fixture traces", async ({ page }) => {
  await page.goto("/?seed=42&debug");
  await page.getByRole("button", { name: "Make a drink" }).click();
  await page.getByRole("button", { name: "Start" }).click();
  await page.waitForTimeout(800);
  const H = await frameHeight(page);

  // Sift: taps on a roughly even beat, following the sifter, with one burst of quick shakes.
  let i = 0;
  while (!(await next(page).isVisible()) && i++ < 60) {
    if (i === 6) await draw(page, 900, (t) => ({ x: 195 + 10 * Math.sin(t / 45), y: H * 0.38 }));
    else {
      const p = await toPage(page, 195 + (rnd() - 0.5) * 20, H * 0.38);
      await page.mouse.click(p.x, p.y);
      await page.waitForTimeout(280 + (rnd() - 0.5) * 120);
    }
  }
  await advance(page, "water");

  // Water by keyboard (it's timing, not paths).
  for (let k = 0; k < 3; k++) { await page.waitForTimeout(700); await page.keyboard.press(" "); }
  await page.keyboard.down(" ");
  await page.waitForTimeout(1900);
  await page.keyboard.up(" ");
  await advance(page, "whisk");

  // Whisk: a wobbly zigzag at about 3 turns a second, then slow into the center, hold, lift.
  const cy = Math.round(H * 0.5);
  let phase = 0, amp = 75, last = 0;
  await draw(page, 13000, (t) => {
    const dt = t - last; last = t;
    phase += (dt / 1000) * Math.PI * 3 * (0.85 + 0.3 * rnd());
    amp = Math.max(55, Math.min(95, amp + (rnd() - 0.5) * 4));
    return { x: 195 + amp * (2 / Math.PI) * Math.asin(Math.sin(phase)), y: cy - 30 + 40 * Math.sin(t / 900) + (rnd() - 0.5) * 3 };
  }, { up: false });
  const end = { x: 195 + amp * (2 / Math.PI) * Math.asin(Math.sin(phase)), y: cy - 30 + 40 * Math.sin(13000 / 900) };
  await draw(page, 1600, (t) => {
    const u = Math.max(0, 1 - t / 450);
    return { x: 195 + (end.x - 195) * u + (rnd() - 0.5) * 2, y: cy + (end.y - cy) * u + (rnd() - 0.5) * 2 };
  }, { down: false });
  await advance(page, "pour");

  // Pour: press, drag about 50 px for a slow pour, drifting a little.
  const py = H * 0.5;
  await draw(page, 4800, (t) => ({ x: 195 + (rnd() - 0.5) * 2, y: py + Math.min(1, t / 300) * (48 + 6 * Math.sin(t / 400)) }));
  await advance(page, "swirl");

  // Swirl: three slightly uneven circles.
  const sy = Math.round(H * 0.52);
  let a = 0, lt = 0;
  await draw(page, 5200, (t) => {
    a += ((t - lt) / 1000) * Math.PI * 2 * (0.65 + 0.15 * rnd()); lt = t;
    const r = 65 + 8 * Math.sin(a * 1.5);
    return { x: 195 + r * Math.cos(a), y: sy + r * Math.sin(a) };
  });
  await expect(next(page)).toBeVisible();
  await advance(page, "results");
  await saveAll(page);
});
