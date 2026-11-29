import { Choice } from "../components/Choice.tsx";
import { q, t } from "../text.ts";

export function Futures({
  feelA,
  feelB,
  onChange,
  onContinue,
  busy,
}: {
  feelA: string | null | undefined;
  feelB: string | null | undefined;
  onChange: (id: "feel_a" | "feel_b", v: string) => void;
  onContinue: () => void;
  busy: boolean;
}) {
  const f = t.futures;
  const scenarios = [
    { s: f.scenarioA, id: "feel_a" as const, value: feelA },
    { s: f.scenarioB, id: "feel_b" as const, value: feelB },
  ];
  return (
    <>
      <h1>{f.title}</h1>
      <p>{f.intro}</p>
      {scenarios.map(({ s, id, value }) => (
        <section key={id} className="scenario">
          <h2>{s.title}</h2>
          <p>{s.text}</p>
          <Choice id={id} groupLabel={`${s.title}: ${q(id).label}`} value={value} onChange={(v) => onChange(id, v)} />
        </section>
      ))}
      <button type="button" className="primary" onClick={onContinue} disabled={busy}>
        {f.continue}
      </button>
    </>
  );
}
