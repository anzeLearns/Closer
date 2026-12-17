import { useGame } from "../../app/GameProvider";
import { copy } from "../../i18n";
import { RotatePhoneHint } from "../RotatePhoneHint/RotatePhoneHint";
export function AfterDarkGate() {
  const { state, dispatch } = useGame();
  const t = copy(state.language);
  return (
    <section className="dark-gate" aria-labelledby="gate-title">
      <div className="gate-body">
        <div>
          <span className="eyebrow">18+</span>
          <h1 id="gate-title">{t.gateTitle}</h1>
          <p>{t.gateText}</p>
        </div>
        <RotatePhoneHint />
      </div>
      <div className="gate-buttons">
        <button
          className="secondary-button"
          onClick={() => dispatch({ type: "decline-dark" })}
        >
          {t.declineDark}
        </button>
        <button
          className="start-button"
          onClick={() => dispatch({ type: "accept-dark" })}
        >
          {t.acceptDark}
        </button>
      </div>
    </section>
  );
}
