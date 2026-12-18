import {
  Component,
  Suspense,
  lazy,
  useCallback,
  useState,
  type ReactNode,
} from "react";
import { useGame } from "../../app/GameProvider";
import { copy } from "../../i18n";
import { playerName } from "../../engine/substitutions";
import { animationForCard } from "../../three/modelManifest";
import type { AnimationDefinition, GameCard } from "../../types/game";
import { SeatedLoop } from "./SeatedLoop";

// Neither Three.js nor GLB bytes are requested while Classic or the invitation is open.
const CoupleScene = lazy(() => import("../../three/CoupleScene"));
class RuntimeBoundary extends Component<
  { children: ReactNode; onFailure: () => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFailure();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
export function AnimationStage({ card }: { card: GameCard }) {
  const { state } = useGame();
  const [pack, setPack] = useState<AnimationDefinition["pack"]>("standing");
  let animation: AnimationDefinition | null;
  try {
    animation = animationForCard(card, pack, state.afterDarkAccepted);
  } catch {
    animation = null;
  }
  if (animation && animation.pack !== pack) setPack(animation.pack);
  // The floor idle and standing actions share a GLB name but use different players.
  const floorIdle = animation?.clip === "IDLE_COUPLE_FLOOR_LOTUS_01";
  return (
    <StageContent
      key={floorIdle ? "seated-loop" : animation?.file ?? "unavailable"}
      animation={animation}
      floorIdle={floorIdle}
    />
  );
}
function StageContent({
  animation,
  floorIdle,
}: {
  animation: AnimationDefinition | null;
  floorIdle: boolean;
}) {
  const { state } = useGame();
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  const onFailure = useCallback(() => setFailed(true), []);
  const t = copy(state.language);
  const fallback = failed || !animation;
  return (
    <aside
      className="connection-stage"
      data-testid="animation-stage"
      data-render-state={fallback ? "fallback" : ready ? "ready" : "loading"}
      aria-label={t.stageText}
    >
      <div className="stage-visual">
        {(fallback || (!floorIdle && !ready)) && (
          <div className="connection-art" aria-hidden="true">
            <span />
            <span />
          </div>
        )}
        {!fallback && floorIdle && (
          <SeatedLoop onReady={onReady} onFailure={onFailure} />
        )}
        {!fallback && !floorIdle && animation && (
          <div className={`stage-canvas ${ready ? "is-ready" : ""}`}>
            <RuntimeBoundary onFailure={onFailure}>
              <Suspense fallback={null}>
                <CoupleScene
                  animation={animation}
                  onReady={onReady}
                  onFailure={onFailure}
                />
              </Suspense>
            </RuntimeBoundary>
          </div>
        )}
      </div>
      <div className="stage-names" aria-label={t.stagePlayers}>
        {state.players.slice(0, 2).map((player, index) => (
          <span key={player.id}>
            {playerName(player, index, state.language)}
          </span>
        ))}
      </div>
    </aside>
  );
}
