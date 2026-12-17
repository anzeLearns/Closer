import type { AnimationDefinition, GameCard } from "../types/game";

// A small, procedural GLB proves the runtime until the Phase 6 Blender packs exist.
export const modelManifest: readonly AnimationDefinition[] = [
  {
    id: "preview-idle",
    file: "runtime-preview.glb",
    clip: "IDLE_COUPLE_STAND_01",
    pack: "standing",
    durationSeconds: 8,
    loop: true,
    cameraPreset: "wide",
    performerRole: "any",
    receiverRole: "any",
  },
  {
    id: "preview-approach",
    file: "runtime-preview.glb",
    clip: "STAND_APPROACH_FM_01",
    pack: "standing",
    durationSeconds: 7,
    loop: true,
    cameraPreset: "wide",
    performerRole: "female",
    receiverRole: "male",
  },
];
export const defaultAnimation = modelManifest[0];
export function animationForCard(
  card: Pick<GameCard, "type" | "animationId">,
): AnimationDefinition {
  if (card.type !== "action") return defaultAnimation;
  const animation = modelManifest.find(
    (entry) => entry.id === card.animationId,
  );
  if (!animation) throw new Error("Animation is not in the manifest");
  return animation;
}
