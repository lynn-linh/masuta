// One full seeded run, driven only by the keyboard (PRD: Accessibility), at phone and desktop sizes.
import { expect, test, type Page } from "@playwright/test";
import { advance, label, say, untilVisible } from "./helpers.ts";

const hold = async (page: Page, ms: number) => {
  await page.keyboard.down(" ");
  await page.waitForTimeout(ms);
  await page.keyboard.up(" ");
};

async function playSteps(page: Page, steps: string[]) {
  for (const step of steps) {
    await expect(page.locator("#screen")).toHaveAttribute("data-screen", step);
    if (step === "sift") {
      await untilVisible(page, async () => { await page.keyboard.press(" "); await page.waitForTimeout(260); });
    } else if (step === "water") {
      for (let i = 0; i < 3; i++) { await page.waitForTimeout(600); await page.keyboard.press(" "); }
      await expect(say(page)).toContainText("Hold to pour");
      // Hold until the bowl is near the line, then let go.
      await page.keyboard.down(" ");
      await expect(label(page)).toHaveAttribute("aria-label", /(3[0-9]|4[0-9]) of \d+ ml|(6[5-9]|7[0-9]) of 70 ml/, { timeout: 10_000 });
      await page.keyboard.up(" ");
    } else if (step === "whisk") {
      let i = 0;
      while (!/lift|circles/.test((await say(page).textContent()) ?? "") && i++ < 80) {
        await page.keyboard.press(i % 2 ? "ArrowRight" : "ArrowLeft");
        await page.waitForTimeout(250);
      }
      if (/circles/.test((await say(page).textContent()) ?? "")) {
        const keys = ["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft"];
        for (let k = 0; k <= 8; k++) { await page.keyboard.press(keys[k % 4]!); await page.waitForTimeout(300); }
      }
      await expect(say(page)).toContainText("lift");
      await hold(page, 1300);
    } else if (step === "pour") {
      await hold(page, 4500);
    } else if (step === "swirl") {
      const keys = ["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft"];
      for (let k = 0; k <= 12; k++) { await page.keyboard.press(keys[k % 4]!); await page.waitForTimeout(250); }
    }
    await advance(page, steps[steps.indexOf(step) + 1] ?? "results");
  }
}

test("a full matcha run by keyboard", async ({ page }) => {
  await page.goto("/?seed=42");
  await page.getByRole("button", { name: "Make a drink" }).focus();
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Start" }).focus();
  await page.keyboard.press("Enter");
  await playSteps(page, ["sift", "water", "whisk", "pour", "swirl"]);
  await expect(page.locator(".badge")).toHaveCount(5);
  await expect(page.locator(".view--results")).toContainText("practice self-check");
  await expect(page.locator(".view--results")).not.toContainText(/assessment|test result|diagnos/i);
  for (const b of await page.locator(".badge__tier").allTextContents()) expect(b).toMatch(/Sprout|Leaf|Canopy/);
});

test("the usucha side quest by keyboard", async ({ page }) => {
  await page.goto("/?seed=7");
  await page.getByRole("button", { name: "Usucha side quest" }).focus();
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Start" }).focus();
  await page.keyboard.press("Enter");
  await playSteps(page, ["sift", "water", "whisk"]);
  await expect(page.locator(".badge")).toHaveCount(4);
  await expect(page.locator(".badge", { hasText: "Steadiness" })).toContainText(/Sprout|Leaf|Canopy/);
});

test("?step, ?seed and ?debug open any step", async ({ page }) => {
  for (const step of ["sift", "water", "whisk", "pour", "swirl"]) {
    await page.goto(`/?step=${step}&seed=42&debug`);
    await expect(page.locator("#screen")).toHaveAttribute("data-screen", step);
    await expect(page.locator(".debug")).toContainText("seed 42");
    await expect(page.locator(".debug")).toContainText(/rhythm|timing|steadiness|flow/);
  }
});
