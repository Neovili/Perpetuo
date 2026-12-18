import type { QuestionId } from "../../content/questions.ts";

export type Screen = 1 | 2 | 3 | 4 | 5;
export type AnswerValue = { choice?: string | null; text?: string | null };
export type Answers = Partial<Record<QuestionId, AnswerValue>>;
export type AuthorType = "human" | "agent";

export interface State {
  submitted: boolean;
  summaryAnswered: boolean;
  lastScreen: Screen;
  answers: Answers;
  simplerAvailable: boolean;
}

export class ApiError extends Error {
  constructor(
    public status: number,
    public error: string,
  ) {
    super(error);
  }
}

// URLs are relative to the page, so the app also works under a path such as /perpetuo/.
async function call<T>(method: string, url: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      credentials: "same-origin",
      headers: body === undefined ? {} : { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "network");
  }
  if (res.status === 204) return undefined as T;
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) throw new ApiError(res.status, data.error ?? "network");
  return data as T;
}

export const login = (code: string, consent: boolean) => call<State>("POST", "api/session", { code, consent });
export const getState = () => call<State>("GET", "api/state");
export const saveAnswers = (answers: Answers) => call<void>("PUT", "api/answers", { answers });
export const submit = (answers: Answers) => call<void>("POST", "api/submit", { answers });
export const logScreen = (screen: Screen) => call<void>("POST", "api/events", { type: "screen_view", screen });
export const getSimpler = () => call<{ text: string; authorType: AuthorType }>("GET", "api/briefing/simpler");
export const getSummary = () =>
  call<{ summary: { id: number; text: string; authorType: AuthorType } | null }>("GET", "api/summary");
export const sendFeedback = (choice: string, text?: string) =>
  call<void>("POST", "api/summary-feedback", { choice, text: text || null });
