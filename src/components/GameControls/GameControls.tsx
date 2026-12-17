import { useGame } from "../../app/GameProvider";
import { copy } from "../../i18n";
import { Arrow } from "../SetupScreen/SetupScreen";
export function GameControls() {
  const { state, dispatch } = useGame();
  const t = copy(state.language);
  return (
    <footer className="game-controls">
      <button
        className="skip-button"
        onClick={() => dispatch({ type: "next" })}
      >
        <span className="skip-icon">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            aria-hidden="true"
          >
            <path d="m16 3 4 4-4 4M4 7h3c5 0 5 10 10 10h3m-4-4 4 4-4 4M4 17h3c2 0 3-2 4-4m3-4c1-1 2-2 3-2h3" />
          </svg>
        </span>
        {t.skip}
      </button>
      <button
        className="next-button"
        aria-label={t.next}
        onClick={() => dispatch({ type: "next" })}
      >
        <Arrow />
      </button>
    </footer>
  );
}
