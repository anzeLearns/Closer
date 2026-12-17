import type { AnimationDefinition, GameCard } from "../types/game";

type ClipSpec = Pick<AnimationDefinition, "clip" | "durationSeconds"> &
  Partial<
    Pick<
      AnimationDefinition,
      "performerRole" | "receiverRole" | "prop" | "cameraPreset"
    >
  >;
function packEntries(
  pack: AnimationDefinition["pack"],
  specs: readonly ClipSpec[],
): AnimationDefinition[] {
  return specs.map((spec) => ({
    id: spec.clip,
    file: `${pack}-pack.glb`,
    pack,
    loop: true,
    cameraPreset: "wide",
    performerRole: "any",
    receiverRole: "any",
    ...spec,
  }));
}
const female = { performerRole: "female", receiverRole: "male" } as const;
const male = { performerRole: "male", receiverRole: "female" } as const;

// Exact Blender NLA clip names are stable IDs; packs are fetched only on demand.
export const modelManifest: readonly AnimationDefinition[] = [
  ...packEntries("standing", [
    { clip: "IDLE_COUPLE_FLOOR_LOTUS_01", durationSeconds: 8 },
    { clip: "IDLE_COUPLE_STAND_01", durationSeconds: 8 },
    { clip: "STAND_APPROACH_FM_01", durationSeconds: 7, ...female },
    { clip: "STAND_APPROACH_MF_01", durationSeconds: 7, ...male },
    { clip: "STAND_HUG_FRONT_01", durationSeconds: 8 },
    { clip: "STAND_HUG_BEHIND_MF_01", durationSeconds: 8, ...male },
    { clip: "STAND_HUG_BEHIND_FM_01", durationSeconds: 8, ...female },
    { clip: "STAND_SLOW_DANCE_01", durationSeconds: 10 },
    { clip: "STAND_KISS_01", durationSeconds: 8 },
    { clip: "STAND_NECK_KISS_MF_01", durationSeconds: 8, ...male },
    { clip: "STAND_NECK_KISS_FM_01", durationSeconds: 8, ...female },
  ]),
  ...packEntries("seated", [
    { clip: "IDLE_COUPLE_SEATED_01", durationSeconds: 8, prop: "couch-edge" },
    {
      clip: "TRANSITION_STAND_TO_SEAT_01",
      durationSeconds: 7,
      prop: "couch-edge",
    },
    {
      clip: "SEATED_SIDE_LAP_FM_01",
      durationSeconds: 9,
      prop: "chair",
      ...female,
    },
    {
      clip: "SEATED_FACE_LAP_FM_01",
      durationSeconds: 9,
      prop: "chair",
      ...female,
    },
    {
      clip: "SEATED_PULL_CLOSER_MF_01",
      durationSeconds: 8,
      prop: "couch-edge",
      ...male,
    },
    {
      clip: "SEATED_SLOW_DANCE_FM_01",
      durationSeconds: 10,
      prop: "chair",
      ...female,
    },
    { clip: "SEATED_ROLE_SWAP_01", durationSeconds: 9, prop: "couch-edge" },
    {
      clip: "TRANSITION_SEAT_TO_LAP_FM_01",
      durationSeconds: 8,
      prop: "couch-edge",
      ...female,
    },
  ]),
  ...packEntries("lying", [
    { clip: "IDLE_COUPLE_LYING_01", durationSeconds: 8, prop: "bed-edge" },
    { clip: "LYING_SIDE_BY_SIDE_01", durationSeconds: 9, prop: "bed-edge" },
    {
      clip: "LYING_MOVE_CLOSER_FM_01",
      durationSeconds: 9,
      prop: "bed-edge",
      ...female,
    },
    {
      clip: "LYING_MOVE_CLOSER_MF_01",
      durationSeconds: 9,
      prop: "bed-edge",
      ...male,
    },
  ]),
];
export const defaultAnimation = modelManifest.find(
  (entry) => entry.id === "IDLE_COUPLE_STAND_01",
)!;
export function animationForCard(
  card: Pick<GameCard, "type" | "animationId">,
  pack: AnimationDefinition["pack"] = "standing",
  afterDark = false,
): AnimationDefinition {
  const animation =
    card.type === "action"
      ? modelManifest.find((entry) => entry.id === card.animationId)
      : afterDark
        ? modelManifest.find((entry) => entry.id === "IDLE_COUPLE_FLOOR_LOTUS_01")
      : modelManifest.find(
          (entry) => entry.pack === pack && entry.clip.startsWith("IDLE_"),
        );
  if (!animation) throw new Error("Animation is not in the manifest");
  return animation;
}
