import type { QuestionId } from "../../../content/questions.ts";
import { QUESTIONS } from "../../../content/questions.ts";
import { q } from "../text.ts";

export function Choice({
  id,
  name,
  legend,
  value,
  onChange,
}: {
  id: QuestionId;
  name?: string;
  legend?: string;
  value: string | null | undefined;
  onChange: (v: string) => void;
}) {
  const text = q(id);
  const group = name ?? id;
  return (
    <fieldset className="choice">
      <legend>{legend ?? text.label}</legend>
      {(QUESTIONS[id].options ?? []).map((opt) => (
        <label key={opt} className="option">
          <input type="radio" name={group} value={opt} checked={value === opt} onChange={() => onChange(opt)} />
          <span>{text.options?.[opt]}</span>
        </label>
      ))}
    </fieldset>
  );
}
