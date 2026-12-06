import texts from "../../content/texts.en.json";
import type { QuestionId } from "../../content/questions.ts";

export const t = texts;

export const progress = (n: number) => texts.progress.replace("{n}", String(n));

type QText = { label: string; options?: Record<string, string>; why?: string };
export const q = (id: QuestionId): QText => (texts.questionText as Record<string, QText>)[id]!;

export const errorText = (code: string): string =>
  (texts.errors as Record<string, string>)[code] ?? texts.errors.network;
