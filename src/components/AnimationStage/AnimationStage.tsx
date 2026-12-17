import { useGame } from "../../app/GameProvider";
import { copy } from "../../i18n";
export function AnimationStage() {
  const { state } = useGame();
  return (
    <aside className="connection-stage">
      <div className="connection-art" aria-hidden="true">
        <span />
        <span />
      </div>
      <p>{copy(state.language).stageText}</p>
    </aside>
  );
}
