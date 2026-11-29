import type { QuestionId } from "../../../content/questions.ts";
import { QUESTIONS } from "../../../content/questions.ts";
import type { Answers, AnswerValue } from "../api.ts";
import { Choice } from "../components/Choice.tsx";
import { TextAnswer } from "../components/TextAnswer.tsx";
import { q, t } from "../text.ts";

export function Questions({
  answers,
  onChange,
  onSend,
  busy,
}: {
  answers: Answers;
  onChange: (id: QuestionId, v: AnswerValue) => void;
  onSend: () => void;
  busy: boolean;
}) {
  const s = t.questions;
  return (
    <>
      <h1>{s.title}</h1>
      <p>{s.intro}</p>
      {s.groups.map((g) => (
        <section key={g.title}>
          <h2>{g.title}</h2>
          {(g.ids as QuestionId[]).map((id) =>
            QUESTIONS[id].kind === "text" ? (
              <TextAnswer key={id} label={q(id).label} value={answers[id]?.text} onChange={(v) => onChange(id, { text: v })} />
            ) : (
              <Choice key={id} id={id} value={answers[id]?.choice} onChange={(v) => onChange(id, { choice: v })}>
                <TextAnswer label={q(id).why!} value={answers[id]?.text} onChange={(v) => onChange(id, { text: v })} />
              </Choice>
            ),
          )}
        </section>
      ))}
      <button type="button" className="primary" onClick={onSend} disabled={busy}>
        {s.submit}
      </button>
    </>
  );
}
