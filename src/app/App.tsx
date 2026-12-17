import { useEffect, useRef, useState } from "react";
import { useGame } from "./GameProvider";
import { copy } from "../i18n";
import { SetupScreen, Arrow } from "../components/SetupScreen/SetupScreen";
import { QuestionCard } from "../components/QuestionCard/QuestionCard";
import { GameControls } from "../components/GameControls/GameControls";
import { allContent } from "./gameReducer";
import { AfterDarkGate } from "../components/AfterDarkGate/AfterDarkGate";
import { AnimationStage } from "../components/AnimationStage/AnimationStage";
export function App() {
  const { state, dispatch } = useGame();
  const t = copy(state.language);
  const [confirming, setConfirming] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const card = allContent.find(
    (item) => item.id === state.currentCardId,
  );
  useEffect(() => {
    document.documentElement.lang = state.language;
    document.documentElement.classList.toggle(
      "after-dark",
      state.afterDarkAccepted || state.status === "gate",
    );
  }, [state.language, state.afterDarkAccepted, state.status]);
  useEffect(() => {
    if (confirming) dialog.current?.showModal();
    else dialog.current?.close();
  }, [confirming]);
  return (
    <main
      className={`shell ${state.status === "setup" ? "setup-shell" : ""} ${state.afterDarkAccepted || state.status === "gate" ? "dark-shell" : ""}`}
    >
      <header className="topbar">
          <button
            className="brand"
            aria-label="Closer"
            onClick={() => dispatch({ type: "reset" })}
          >
          closer<span>.</span>
          </button>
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
            aria-label={t.afterDark}
            title={t.afterDark}
          >
            ☾
          </span>
        </div>
      </header>
      {state.afterDarkAccepted && (
        <button
          className="exit-dark"
          onClick={() => dispatch({ type: "exit-dark" })}
        >
          {t.exitDark}
        </button>
      )}
      {state.status === "gate" && <AfterDarkGate />}
      {state.status === "setup" && <SetupScreen />}
      {state.status === "playing" && card && (
        <>
          <div
            className={
              state.afterDarkAccepted ? "dark-content" : "classic-content"
            }
          >
            <QuestionCard card={card} />
            {state.afterDarkAccepted && <AnimationStage card={card} />}
          </div>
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
