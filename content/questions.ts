// Question and option ids. Labels live in texts.en.json under questionText.
// Answers store these ids, never the display text, so translation keeps the data comparable.

export type QuestionKind = "choice" | "text" | "choice_why";

export interface QuestionDef {
  screen: 2 | 3 | 4 | 5;
  kind: QuestionKind;
  options?: readonly string[];
}

const FEEL = ["positive", "mixed", "negative", "unsure"] as const;

const RAW = {
  knowledge: { screen: 2, kind: "choice", options: ["nothing", "a_little", "quite_a_lot"] },
  feel_a: { screen: 3, kind: "choice", options: FEEL },
  feel_b: { screen: 3, kind: "choice", options: FEEL },
  A1: { screen: 4, kind: "text" },
  A2: { screen: 4, kind: "text" },
  A3: { screen: 4, kind: "choice_why", options: ["companies", "municipalities", "buyers", "mix", "unsure"] },
  B1: { screen: 4, kind: "text" },
  B2: { screen: 4, kind: "text" },
  B3: { screen: 4, kind: "choice_why", options: ["everyone", "buyers_recyclers", "recyclers_authorities", "unsure"] },
  C1: { screen: 4, kind: "text" },
  summary_reflects: { screen: 5, kind: "choice_why", options: ["yes", "partly", "no"] },
} as const satisfies Record<string, QuestionDef>;

export type QuestionId = keyof typeof RAW;

export const QUESTIONS: Record<QuestionId, QuestionDef> = RAW;

export const QUESTION_IDS = Object.keys(QUESTIONS) as QuestionId[];

export function isQuestionId(id: string): id is QuestionId {
  return Object.hasOwn(QUESTIONS, id);
}

export function isLockedAfterSubmit(id: QuestionId): boolean {
  return QUESTIONS[id].screen <= 4;
}

export const MAX_TEXT = 5000;
