import { expect, test, type Page } from "@playwright/test";
import { approvedText, clearTexts, newCode } from "./seed.ts";

test.beforeEach(() => clearTexts());

async function login(page: Page, code = newCode()) {
  await page.goto("/");
  await page.getByLabel("Invitation code").fill(code);
  await page.getByLabel("I have read the information above and I agree to take part.").check();
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByRole("heading", { name: "Where your clothes go today" })).toBeVisible();
  return code;
}

test("screen 1 requires consent", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Your view on what happens to the clothes we give away" })).toBeVisible();
  await expect(page.getByText("Perpetuo pilot by NEOVILI. Open source. A person approves every text written by the AI.")).toBeVisible();
  await page.getByLabel("Invitation code").fill(newCode());
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByText("Please tick the box to agree before you start.")).toBeVisible();
});

test("wrong code shows error", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Invitation code").fill("ZZZZ-ZZZZ");
  await page.getByLabel("I have read the information above and I agree to take part.").check();
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByText("This invitation code is not valid. Please check it and try again.")).toBeVisible();
});

test("login reaches briefing", async ({ page }) => {
  await login(page, newCode().toLowerCase());
  await expect(page.getByText("2 of 5")).toBeVisible();
  await expect(page.getByRole("button", { name: "Say this in simpler words" })).toHaveCount(0);
});

test("simpler words shows the approved text", async ({ page }) => {
  approvedText("simpler_briefing", "1. Simple point one.", "human");
  await login(page);
  await page.getByRole("button", { name: "Say this in simpler words" }).click();
  await expect(page.getByText("Simple point one.")).toBeVisible();
  await expect(page.getByText("Written by AI, approved by the facilitator")).toHaveCount(0);
});

test("reload resumes", async ({ page }) => {
  await login(page);
  await page.getByLabel("A little").check();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("3 of 5")).toBeVisible();
  await page.reload();
  await expect(page.getByText("3 of 5")).toBeVisible();
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.getByLabel("A little")).toBeChecked();
});
