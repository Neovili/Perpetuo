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

const PLACEHOLDER = "Thank you. The group summary will appear here once enough people have answered.";

async function toQuestions(page: Page) {
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "Two possible futures for 2030" })).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "Your view" })).toBeVisible();
}

test("full journey", async ({ page }) => {
  await login(page);
  await page.getByLabel("Quite a lot").check();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("3 of 5")).toBeVisible();
  await expect(page.getByRole("heading", { name: 'Scenario A: "Sorted here"' })).toBeVisible();
  await page.getByRole("group", { name: /Scenario A/ }).getByLabel("Positive").check();
  await page.getByRole("group", { name: /Scenario B/ }).getByLabel("Unsure").check();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("4 of 5")).toBeVisible();
  await page.getByLabel("A1. What would make you trust").fill("Open reports");
  const a3 = page.getByRole("group", { name: "A3. Who should pay for it?" });
  await a3.getByLabel("A mix").check();
  await a3.getByLabel("Why?").fill("Everyone benefits");
  await page.getByLabel("C1. If you could change one rule").fill("Repair first");
  await page.getByRole("button", { name: "Send my answers" }).click();
  await expect(page.getByRole("heading", { name: "What the group said" })).toBeVisible();
  await expect(page.getByText("5 of 5")).toBeVisible();
  await expect(page.getByText(PLACEHOLDER)).toBeVisible();
  await expect(page.getByText("Thank you. Your answers help show under which conditions")).toBeVisible();
  await expect(page.getByRole("button", { name: "Back" })).toHaveCount(0);
});

test("skip everything", async ({ page }) => {
  await login(page);
  await toQuestions(page);
  await page.getByRole("button", { name: "Send my answers" }).click();
  await expect(page.getByText(PLACEHOLDER)).toBeVisible();
});

test("double click on send", async ({ page }) => {
  await login(page);
  await toQuestions(page);
  await page.getByRole("button", { name: "Send my answers" }).dblclick();
  await expect(page.getByText(PLACEHOLDER)).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("return visit lands on screen 5", async ({ page, browser }) => {
  const code = await login(page);
  await toQuestions(page);
  await page.getByRole("button", { name: "Send my answers" }).click();
  await expect(page.getByText(PLACEHOLDER)).toBeVisible();

  const other = await browser.newContext();
  const p2 = await other.newPage();
  await p2.goto("/");
  await p2.getByLabel("Invitation code").fill(code);
  await p2.getByLabel("I have read the information above and I agree to take part.").check();
  await p2.getByRole("button", { name: "Start" }).click();
  await expect(p2.getByRole("heading", { name: "What the group said" })).toBeVisible();
  await expect(p2.getByRole("button", { name: "Back" })).toHaveCount(0);
  await other.close();
});

test("summary feedback once", async ({ page }) => {
  approvedText("group_summary", "Most people want open reports.", "agent");
  await login(page);
  await toQuestions(page);
  await page.getByRole("button", { name: "Send my answers" }).click();
  await expect(page.getByText("Most people want open reports.")).toBeVisible();
  await expect(page.getByText("Written by AI, approved by the facilitator")).toBeVisible();
  const g = page.getByRole("group", { name: "Does this summary reflect your view?" });
  await g.getByLabel("Partly").check();
  await g.getByLabel("What is missing?").fill("Costs");
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(page.getByText("Thank you for your answer.")).toBeVisible();
  await expect(page.getByRole("group", { name: "Does this summary reflect your view?" })).toHaveCount(0);
  await page.reload();
  await expect(page.getByText("Most people want open reports.")).toBeVisible();
  await expect(page.getByRole("group", { name: "Does this summary reflect your view?" })).toHaveCount(0);
});

test("stale tab after sending moves to screen 5", async ({ page, browser }) => {
  const code = await login(page);
  await toQuestions(page);

  const other = await browser.newContext();
  const p2 = await other.newPage();
  await p2.goto("/");
  await p2.getByLabel("Invitation code").fill(code);
  await p2.getByLabel("I have read the information above and I agree to take part.").check();
  await p2.getByRole("button", { name: "Start" }).click();
  await p2.goto("/");
  await expect(p2.getByText("4 of 5")).toBeVisible();
  await p2.getByRole("button", { name: "Send my answers" }).click();
  await expect(p2.getByText(PLACEHOLDER)).toBeVisible();
  await other.close();

  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.getByRole("heading", { name: "What the group said" })).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
});
