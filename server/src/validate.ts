import { MAX_TEXT, QUESTIONS, isQuestionId } from "../../content/questions.ts";
import type { Answers, AnswerValue } from "./store.ts";

export class HttpError extends Error {
  constructor(
    public status: number,
    public error: string,
  ) {
    super(error);
  }
}

const bad = () => new HttpError(400, "invalid_answers");
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

export function validateAnswers(input: unknown, allowedScreens: number[]): Answers {
  if (!isObj(input)) throw bad();
  const out: Answers = {};
  for (const [id, value] of Object.entries(input)) {
    if (!isQuestionId(id)) throw bad();
    const q = QUESTIONS[id];
    if (!allowedScreens.includes(q.screen) || !isObj(value)) throw bad();
    const v: AnswerValue = {};
    if ("choice" in value) {
      const c = value.choice;
      if (c !== null && (q.kind === "text" || typeof c !== "string" || !q.options?.includes(c))) throw bad();
      v.choice = c as string | null;
    }
    if ("text" in value) {
      const t = value.text;
      if (t !== null && (q.kind === "choice" || typeof t !== "string")) throw bad();
      if (typeof t === "string" && t.length > MAX_TEXT) throw new HttpError(400, "text_too_long");
      v.text = t as string | null;
    }
    out[id] = v;
  }
  return out;
}
