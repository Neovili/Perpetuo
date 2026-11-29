import { useState, type FormEvent } from "react";
import { t } from "../text.ts";

export function Welcome({
  loggedIn,
  error,
  busy,
  onStart,
}: {
  loggedIn: boolean;
  error: string | null;
  busy: boolean;
  onStart: (code: string, consent: boolean) => void;
}) {
  const w = t.welcome;
  const [code, setCode] = useState("");
  const [consent, setConsent] = useState(loggedIn);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    onStart(code, consent);
  };
  return (
    <>
      <h1>{w.title}</h1>
      {w.paragraphs.map((p) => (
        <p key={p}>{p}</p>
      ))}
      <h2>{w.howTitle}</h2>
      <ul>
        {w.bullets.map((b) => (
          <li key={b}>{b}</li>
        ))}
      </ul>
      <form onSubmit={submit} noValidate>
        {!loggedIn && (
          <div className="field">
            <label htmlFor="code">{w.codeLabel}</label>
            <input
              id="code"
              name="code"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
          </div>
        )}
        <label className="option consent">
          <input type="checkbox" required checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          <span>{w.consentLabel}</span>
        </label>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="primary" disabled={busy}>
          {w.start}
        </button>
      </form>
    </>
  );
}
