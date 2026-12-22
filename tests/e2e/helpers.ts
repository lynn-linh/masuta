import { expect, type Page } from "@playwright/test";

export const say = (page: Page) => page.locator(".step__say-text");
export const next = (page: Page) => page.locator(".step__next");
export const label = (page: Page) => page.locator(".step__pad canvas");

/** Waits until the current step shows Next, then presses Enter for the next screen. */
export async function advance(page: Page, screen: string): Promise<void> {
  await expect(next(page)).toBeVisible({ timeout: 20_000 });
  await page.keyboard.press("Enter");
  await expect(page.locator("#screen")).toHaveAttribute("data-screen", screen);
  await page.waitForTimeout(700); // let the Rise finish
}

export async function untilVisible(page: Page, f: () => Promise<void>, max = 80): Promise<void> {
  for (let i = 0; i < max && !(await next(page).isVisible()); i++) await f();
}

/** Logical frame px → page px. */
export async function toPage(page: Page, x: number, y: number): Promise<{ x: number; y: number }> {
  return page.evaluate(([lx, ly]) => {
    const f = document.getElementById("frame")!;
    const r = f.getBoundingClientRect();
    const s = r.width / f.offsetWidth;
    return { x: r.left + f.clientLeft * s + lx! * s, y: r.top + f.clientTop * s + ly! * s };
  }, [x, y]);
}

export const frameHeight = (page: Page) => page.evaluate(() => document.getElementById("frame")!.offsetHeight);
