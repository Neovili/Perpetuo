import { useState } from "react";
import { getSimpler, type AuthorType } from "../api.ts";
import { Choice } from "../components/Choice.tsx";
import { t } from "../text.ts";

export function Briefing({
  simplerAvailable,
  knowledge,
  onKnowledge,
  onContinue,
  busy,
}: {
  simplerAvailable: boolean;
  knowledge: string | null | undefined;
  onKnowledge: (v: string) => void;
  onContinue: () => void;
  busy: boolean;
}) {
  const b = t.briefing;
  const [simpler, setSimpler] = useState<{ text: string; authorType: AuthorType } | null>(null);
  const [failed, setFailed] = useState(false);
  const showSimpler = async () => {
    try {
      setSimpler(await getSimpler());
    } catch {
      setFailed(true);
    }
  };
  return (
    <>
      <h1>{b.title}</h1>
      <ol className="points">
        {b.points.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ol>
      {simplerAvailable && !simpler && (
        <button type="button" className="secondary" onClick={showSimpler}>
          {b.simplerButton}
        </button>
      )}
      {failed && <p className="error" role="alert">{t.errors.network}</p>}
      {simpler && (
        <section className="simpler" aria-live="polite">
          {simpler.authorType === "agent" && <p className="ai-label">{t.aiLabel}</p>}
          <div className="simpler-text">{simpler.text}</div>
        </section>
      )}
      <Choice id="knowledge" value={knowledge} onChange={onKnowledge} />
      <button type="button" className="primary" onClick={onContinue} disabled={busy}>
        {b.continue}
      </button>
    </>
  );
}
