import { useEffect, useState } from "react";
import { ApiError, getSummary, sendFeedback, type AuthorType } from "../api.ts";
import { Choice } from "../components/Choice.tsx";
import { TextAnswer } from "../components/TextAnswer.tsx";
import { errorText, q, t } from "../text.ts";

type Summary = { id: number; text: string; authorType: AuthorType } | null;

export function SummaryScreen({
  answered,
  onAnswered,
  onUnauthorized,
}: {
  answered: boolean;
  onAnswered: () => void;
  onUnauthorized: () => void;
}) {
  const s = t.summary;
  const [summary, setSummary] = useState<Summary | undefined>(undefined);
  const [choice, setChoice] = useState<string | null>(null);
  const [missing, setMissing] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getSummary()
      .then((r) => setSummary(r.summary))
      .catch((e) => (e instanceof ApiError && e.status === 401 ? onUnauthorized() : setError(errorText("network"))));
  }, [onUnauthorized]);

  const send = async () => {
    if (!choice) return;
    setBusy(true);
    setError(null);
    try {
      await sendFeedback(choice, missing);
      onAnswered();
    } catch (e) {
      if (e instanceof ApiError && e.error === "already_answered") onAnswered();
      else if (e instanceof ApiError && e.status === 401) onUnauthorized();
      else setError(errorText(e instanceof ApiError ? e.error : "network"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <h1>{s.title}</h1>
      {summary === null && <p>{s.placeholder}</p>}
      {summary && (
        <section className="summary">
          {summary.authorType === "agent" && <p className="ai-label">{t.aiLabel}</p>}
          <div className="summary-text">{summary.text}</div>
        </section>
      )}
      {summary && !answered && (
        <>
          <Choice id="summary_reflects" value={choice} onChange={setChoice}>
            <TextAnswer label={q("summary_reflects").why!} value={missing} onChange={setMissing} />
          </Choice>
          <button type="button" className="primary" onClick={send} disabled={busy || !choice}>
            {s.feedbackSubmit}
          </button>
        </>
      )}
      {summary && answered && <p>{s.feedbackThanks}</p>}
      {error && <p className="error" role="alert">{error}</p>}
      <p className="closing">{s.closing}</p>
    </>
  );
}
