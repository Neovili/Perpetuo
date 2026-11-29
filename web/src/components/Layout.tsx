import { useEffect, useRef, type ReactNode } from "react";
import { progress, t } from "../text.ts";

export function Layout({ step, onBack, children }: { step: 1 | 2 | 3 | 4 | 5; onBack?: () => void; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  // Move focus to the new screen so keyboard and screen-reader users start at the top.
  useEffect(() => {
    ref.current?.focus();
    window.scrollTo(0, 0);
  }, [step]);
  return (
    <div className="page">
      <header className="top">
        {onBack ? (
          <button type="button" className="back" onClick={onBack}>
            {t.back}
          </button>
        ) : (
          <span />
        )}
        <p className="progress" aria-label={`Step ${step} of 5`}>
          {progress(step)}
        </p>
      </header>
      <main ref={ref} tabIndex={-1}>
        {children}
      </main>
      <footer className="footer">{t.footer}</footer>
    </div>
  );
}
