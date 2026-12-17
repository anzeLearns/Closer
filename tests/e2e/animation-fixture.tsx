import { useState } from "react";
import { createRoot } from "react-dom/client";
import { GameProvider, useGame } from "../../src/app/GameProvider";
import { AnimationStage } from "../../src/components/AnimationStage/AnimationStage";
import { modelManifest } from "../../src/three/modelManifest";
import type { GameCard } from "../../src/types/game";

function AnimationFixture() {
  const { dispatch } = useGame();
  const [clip, setClip] = useState("");
  const animation = modelManifest.find((entry) => entry.clip === clip);
  const card: GameCard | undefined = animation && {
    id: animation.id,
    type: "action",
    category: "test",
    intensity: 6,
    text: { en: clip, sl: clip },
    target: "both",
    afterDark: true,
    animationId: animation.id,
    tags: [],
    groupSizes: [2],
    enabled: true,
  };
  return (
    <>
      <label>
        Clip{" "}
        <select value={clip} onChange={(event) => setClip(event.target.value)}>
          <option value="">Select a clip</option>
          {modelManifest.map(({ clip }) => (
            <option key={clip}>{clip}</option>
          ))}
        </select>
      </label>
      <button onClick={() => dispatch({ type: "language", language: "sl" })}>
        Slovenščina
      </button>
      {card && <AnimationStage key={card.id} card={card} />}
    </>
  );
}

createRoot(document.getElementById("root")!).render(
  <GameProvider>
    <AnimationFixture />
  </GameProvider>,
);
