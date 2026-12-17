import { useEffect, useRef, useState } from "react";
import { useGame } from "./GameProvider";
import { copy } from "../i18n";
import { questions } from "../content/questions";
import { SetupScreen, Arrow } from "../components/SetupScreen/SetupScreen";
import { QuestionCard } from "../components/QuestionCard/QuestionCard";
import { GameControls } from "../components/GameControls/GameControls";
export function App() {
  const { state, dispatch } = useGame();
  const t = copy(state.language);
  const [confirming, setConfirming] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const card = questions.find((item) => item.id === state.currentCardId);
  useEffect(() => {
    document.documentElement.lang = state.language;
  }, [state.language]);
  useEffect(() => {
    if (confirming) dialog.current?.showModal();
    else dialog.current?.close();
  }, [confirming]);
  return (
    <main className={`shell ${state.status === "setup" ? "setup-shell" : ""}`}>
      <header className="topbar">
        <span className="brand" aria-label="Closer">
          closer<span>.</span>
        </span>
        <div className="header-controls">
          <button
            className="language-button"
            aria-label={t.languageToggle}
            onClick={() =>
              dispatch({
                type: "language",
                language: state.language === "en" ? "sl" : "en",
              })
            }
          >
            {state.language.toUpperCase()}
          </button>
          {state.status === "playing" && (
            <button
              className="icon-button"
              aria-label={t.settings}
              onClick={() => setConfirming(true)}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                aria-hidden="true"
              >
                <path d="M4 10a8 8 0 1 1 1 7M4 4v6h6" />
              </svg>
            </button>
          )}
          <span
            className="moon-badge"
            aria-label={`${t.afterDark}: ${t.later}`}
            title={t.later}
          >
            ☾
          </span>
        </div>
      </header>
      {state.status === "setup" && <SetupScreen />}
      {state.status === "playing" && card && (
        <>
          <QuestionCard card={card} />
          <GameControls />
        </>
      )}
      {state.status === "complete" && (
        <section className="complete-screen">
          <span className="category">{t.completeLabel}</span>
          <div className="complete-body">
            <span className="complete-mark" aria-hidden="true">
              ✳
            </span>
            <h1>{t.completeTitle}</h1>
            <p>{t.completeText}</p>
          </div>
          <button
            className="start-button"
            onClick={() => dispatch({ type: "reset" })}
          >
            {t.restart}
            <Arrow />
          </button>
        </section>
      )}
      <dialog
        ref={dialog}
        onCancel={() => setConfirming(false)}
        onClose={() => setConfirming(false)}
        aria-labelledby="end-title"
      >
        <h2 id="end-title">{t.end}</h2>
        <p>{t.endText}</p>
        <div className="dialog-buttons">
          <button
            className="secondary-button"
            autoFocus
            onClick={() => setConfirming(false)}
          >
            {t.cancel}
          </button>
          <button
            className="start-button"
            onClick={() => {
              setConfirming(false);
              dispatch({ type: "reset" });
            }}
          >
            {t.settings}
          </button>
        </div>
      </dialog>
    </main>
  );
}
