import { describe, expect, it } from "vitest";
import texts from "../../content/texts.en.json" with { type: "json" };
import { QUESTIONS, isLockedAfterSubmit, type QuestionId } from "../../content/questions.ts";

const raw = JSON.stringify(texts);

describe("content", () => {
  it("content covers questions", () => {
    const qt = texts.questionText as Record<string, { label: string; options?: Record<string, string>; why?: string }>;
    for (const [id, q] of Object.entries(QUESTIONS)) {
      expect(qt[id]?.label, `label for ${id}`).toBeTruthy();
      for (const opt of q.options ?? []) expect(qt[id]?.options?.[opt], `option ${id}.${opt}`).toBeTruthy();
      if (q.kind === "choice_why") expect(qt[id]?.why, `why for ${id}`).toBeTruthy();
    }
  });

  it("has the consent sentence and footer verbatim", () => {
    expect(raw).toContain("We record which screens you open and whether you use the simpler version of the briefing.");
    expect(texts.footer).toBe("Perpetuo pilot by NEOVILI. Open source. A person approves every text written by the AI.");
    expect(texts.aiLabel).toBe("Written by AI, approved by the facilitator");
  });

  it("locks screen 2-4 questions only", () => {
    const locked = (Object.keys(QUESTIONS) as QuestionId[]).filter(isLockedAfterSubmit);
    expect(locked).not.toContain("summary_reflects");
    expect(locked).toHaveLength(Object.keys(QUESTIONS).length - 1);
  });
});
