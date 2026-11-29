import type { ReactNode } from "react";
import type { QuestionId } from "../../../content/questions.ts";
import { QUESTIONS } from "../../../content/questions.ts";
import { q } from "../text.ts";

export function Choice({
  id,
  name,
  legend,
  value,
  onChange,
  groupLabel,
  children,
}: {
  id: QuestionId;
  name?: string;
  legend?: string;
  groupLabel?: string;
  children?: ReactNode;
  value: string | null | undefined;
  onChange: (v: string) => void;
}) {
  const text = q(id);
  const group = name ?? id;
  return (
    <fieldset className="choice" aria-label={groupLabel}>
      <legend>{legend ?? text.label}</legend>
      {(QUESTIONS[id].options ?? []).map((opt) => (
        <label key={opt} className="option">
          <input type="radio" name={group} value={opt} checked={value === opt} onChange={() => onChange(opt)} />
          <span>{text.options?.[opt]}</span>
        </label>
      ))}
      {children}
    </fieldset>
  );
}
