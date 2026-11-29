import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { approvedText, clearTexts, newCode } from "./seed.ts";

async function serious(page: Page) {
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  return r.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => `${v.id}: ${v.help}`);
}

test("no serious axe violations on screens 1-5", async ({ page }) => {
  clearTexts();
  approvedText("simpler_briefing", "1. Simple.", "human");
  approvedText("group_summary", "Summary text.", "agent");
  await page.goto("/");
  expect(await serious(page)).toEqual([]);
  await page.getByLabel("Invitation code").fill(newCode());
  await page.getByLabel("I have read the information above and I agree to take part.").check();
  await page.getByRole("button", { name: "Start" }).click();
  await page.getByRole("button", { name: "Say this in simpler words" }).click();
  await expect(page.getByText("Simple.")).toBeVisible();
  expect(await serious(page)).toEqual([]);
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("3 of 5")).toBeVisible();
  expect(await serious(page)).toEqual([]);
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("4 of 5")).toBeVisible();
  expect(await serious(page)).toEqual([]);
  await page.getByRole("button", { name: "Send my answers" }).click();
  await expect(page.getByText("Summary text.")).toBeVisible();
  expect(await serious(page)).toEqual([]);
});
