import type { GameCard } from "../types/game";

const groupSizes = [2];
const base = {
  type: "action" as const,
  category: "afterDark",
  afterDark: true,
  tags: ["action:physical"],
  groupSizes,
  coupleOnly: true,
  enabled: true,
};

// These are the playable instructions that drive the approved Blender clips.
// The animation manifest remains the single source of truth for clip/file names.
export const actions: GameCard[] = [
  { ...base, id: "A0601", intensity: 5, animationId: "STAND_APPROACH_FM_01", target: "current", performerRole: "female", text: { en: "Move closer and hold eye contact for ten seconds.", sl: "Približaj se in deset sekund ohrani očesni stik." }, tags: ["action:approach", "position:standing"] },
  { ...base, id: "A0602", intensity: 5, animationId: "STAND_HUG_FRONT_01", target: "both", text: { en: "Hold each other close for one slow breath.", sl: "Objemita se in enkrat počasi vdihnita." }, tags: ["action:embrace", "position:standing"] },
  { ...base, id: "A0603", intensity: 5, animationId: "STAND_SLOW_DANCE_01", target: "both", text: { en: "Dance slowly and let one person lead.", sl: "Plešita počasi in pustita, da eden vodi." }, tags: ["action:dance", "position:standing"] },
  { ...base, id: "A0604", intensity: 6, animationId: "STAND_KISS_01", target: "both", text: { en: "Share one slow kiss, then stay close.", sl: "Delita si en počasen poljub in ostanita blizu." }, tags: ["action:kiss", "body-area:lips"] },
  { ...base, id: "A0605", intensity: 6, animationId: "STAND_NECK_KISS_MF_01", target: "current", performerRole: "male", text: { en: "Stand behind her, hold her waist and kiss her neck.", sl: "Stopi za njo, primi jo okoli pasu in jo poljubi po vratu." }, tags: ["action:neck-kiss", "position:standing"] },
  { ...base, id: "A0606", intensity: 6, animationId: "STAND_NECK_KISS_FM_01", target: "current", performerRole: "female", text: { en: "Stand behind him, embrace him and kiss his neck.", sl: "Stopi za njega, objemi ga in ga poljubi po vratu." }, tags: ["action:neck-kiss", "position:standing"] },
  { ...base, id: "A0607", intensity: 6, animationId: "SEATED_PULL_CLOSER_MF_01", target: "current", performerRole: "male", text: { en: "Sit beside her, hold her waist and pull her closer.", sl: "Usedi se poleg nje, primi jo okoli pasu in jo povleci bližje." }, tags: ["action:pull-closer", "position:seated"] },
  { ...base, id: "A0608", intensity: 7, animationId: "SEATED_SIDE_LAP_FM_01", target: "current", performerRole: "female", text: { en: "Sit sideways on his lap and move closer.", sl: "Usedi se mu bočno v naročje in se približaj." }, tags: ["action:lap", "position:seated"] },
  { ...base, id: "A0609", intensity: 7, animationId: "SEATED_FACE_LAP_FM_01", target: "current", performerRole: "female", text: { en: "Sit facing him and lead the next kiss.", sl: "Usedi se obrnjena proti njemu in vodi naslednji poljub." }, tags: ["action:lap", "position:seated", "body-area:lips"] },
  { ...base, id: "A0610", intensity: 7, animationId: "LYING_SIDE_BY_SIDE_01", target: "both", text: { en: "Lie side by side and stay close without speaking.", sl: "Ulezita se drug ob drugega in ostanita blizu brez govorjenja." }, tags: ["action:close", "position:lying"] },
  { ...base, id: "A0611", intensity: 8, animationId: "LYING_MOVE_CLOSER_FM_01", target: "current", performerRole: "female", text: { en: "Move closer while lying side by side, then hold the moment.", sl: "Med ležanjem drug ob drugem se približaj in zadrži trenutek." }, tags: ["action:move-closer", "position:lying"] },
  { ...base, id: "A0612", intensity: 8, animationId: "SEATED_ROLE_SWAP_01", target: "both", text: { en: "Choose your favourite position from tonight and return to it together.", sl: "Izberita najljubši položaj tega večera in se skupaj vrnita vanj." }, tags: ["action:position", "position:seated"] },
];
