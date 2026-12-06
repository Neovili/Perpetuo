import { useCallback, useEffect, useState } from "react";
import type { QuestionId } from "../../content/questions.ts";
import { QUESTIONS } from "../../content/questions.ts";
import * as api from "./api.ts";
import { ApiError, type Answers, type AnswerValue, type Screen } from "./api.ts";
import { Layout } from "./components/Layout.tsx";
import { Briefing } from "./screens/Briefing.tsx";
import { Futures } from "./screens/Futures.tsx";
import { Questions } from "./screens/Questions.tsx";
import { SummaryScreen } from "./screens/Summary.tsx";
import { Welcome } from "./screens/Welcome.tsx";
import { errorText } from "./text.ts";

type Phase = "loading" | "ready";

function pick(answers: Answers, screen: number): Answers {
  const out: Answers = {};
  for (const [id, v] of Object.entries(answers) as [QuestionId, AnswerValue][]) {
    if (QUESTIONS[id].screen === screen) out[id] = v;
  }
  return out;
}

export function App() {
  const [phase, setPhase] = useState<Phase>("loading");
  const [screen, setScreen] = useState<Screen>(1);
  const [loggedIn, setLoggedIn] = useState(false);
  const [answers, setAnswers] = useState<Answers>({});
  const [submitted, setSubmitted] = useState(false);
  const [summaryAnswered, setSummaryAnswered] = useState(false);
  const [simplerAvailable, setSimplerAvailable] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const applyState = useCallback((s: api.State) => {
    setLoggedIn(true);
    setAnswers(s.answers);
    setSubmitted(s.submitted);
    setSummaryAnswered(s.summaryAnswered);
    setSimplerAvailable(s.simplerAvailable);
    return s;
  }, []);

  const toWelcome = useCallback(() => {
    setLoggedIn(false);
    setAnswers({});
    setSubmitted(false);
    setScreen(1);
  }, []);

  const handle = useCallback(
    (e: unknown) => {
      if (e instanceof ApiError && e.status === 401) return toWelcome();
      setError(errorText(e instanceof ApiError ? e.error : "network"));
    },
    [toWelcome],
  );

  useEffect(() => {
    api
      .getState()
      .then((s) => {
        applyState(s);
        setScreen(s.submitted ? 5 : s.lastScreen === 1 ? 2 : s.lastScreen);
      })
      .catch(() => setScreen(1))
      .finally(() => setPhase("ready"));
  }, [applyState]);

  // Record each screen a signed-in participant opens (consent covers this).
  useEffect(() => {
    if (phase === "ready" && loggedIn) api.logScreen(screen).catch(() => undefined);
  }, [phase, loggedIn, screen]);

  const setAnswer = (id: QuestionId, v: AnswerValue) => setAnswers((a) => ({ ...a, [id]: { ...a[id], ...v } }));

  const go = async (to: Screen, saveScreen?: number) => {
    setError(null);
    setBusy(true);
    try {
      if (saveScreen && saveScreen >= 2 && saveScreen <= 4 && !submitted) await api.saveAnswers(pick(answers, saveScreen));
      setScreen(to);
    } catch (e) {
      // Sent from another tab or device: the answers are saved and final, so show the summary screen.
      if (e instanceof ApiError && e.error === "locked") {
        setSubmitted(true);
        setScreen(5);
        return;
      }
      handle(e);
    } finally {
      setBusy(false);
    }
  };

  const start = async (code: string, consent: boolean) => {
    setError(null);
    if (loggedIn) return consent ? go(2) : setError(errorText("consent_required"));
    setBusy(true);
    try {
      const s = applyState(await api.login(code, consent));
      setScreen(s.submitted ? 5 : 2);
    } catch (e) {
      setError(errorText(e instanceof ApiError ? e.error : "network"));
    } finally {
      setBusy(false);
    }
  };

  const send = async () => {
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      await api.submit(pick(answers, 4));
    } catch (e) {
      // A second click or a second tab already sent the answers: that is the outcome we want.
      if (!(e instanceof ApiError && e.error === "already_submitted")) {
        handle(e);
        setBusy(false);
        return;
      }
    }
    setSubmitted(true);
    setScreen(5);
    setBusy(false);
  };

  if (phase === "loading") return null;

  const back = (from: number) => () => go((from - 1) as Screen, from);

  switch (screen) {
    case 1:
      return (
        <Layout step={1}>
          <Welcome loggedIn={loggedIn} error={error} busy={busy} onStart={start} />
        </Layout>
      );
    case 2:
      return (
        <Layout step={2} onBack={back(2)}>
          <Briefing
            simplerAvailable={simplerAvailable}
            knowledge={answers.knowledge?.choice}
            onKnowledge={(v) => setAnswer("knowledge", { choice: v })}
            onContinue={() => go(3, 2)}
            busy={busy}
          />
          {error && <p className="error" role="alert">{error}</p>}
        </Layout>
      );
    case 3:
      return (
        <Layout step={3} onBack={back(3)}>
          <Futures
            feelA={answers.feel_a?.choice}
            feelB={answers.feel_b?.choice}
            onChange={(id, v) => setAnswer(id, { choice: v })}
            onContinue={() => go(4, 3)}
            busy={busy}
          />
          {error && <p className="error" role="alert">{error}</p>}
        </Layout>
      );
    case 4:
      return (
        <Layout step={4} onBack={back(4)}>
          <Questions answers={answers} onChange={setAnswer} onSend={send} busy={busy} />
          {error && <p className="error" role="alert">{error}</p>}
        </Layout>
      );
    case 5:
      return (
        <Layout step={5}>
          <SummaryScreen answered={summaryAnswered} onAnswered={() => setSummaryAnswered(true)} onUnauthorized={toWelcome} />
        </Layout>
      );
  }
}
