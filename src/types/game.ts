export type Language = "en" | "sl";
export type CardType = "question" | "action" | "gate";
export type PlayerTarget = "current" | "next" | "both" | "all";
export type Role = "male" | "female" | "any";
export type Relationship = "couple" | "friends" | "mixed";
export interface LocalizedText {
  en: string;
  sl: string;
}
export interface GameCard {
  id: string;
  type: CardType;
  category: string;
  intensity: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  text: LocalizedText;
  helper?: LocalizedText;
  target: PlayerTarget;
  performerRole?: Role;
  receiverRole?: Role;
  afterDark: boolean;
  animationId?: string;
  tags: string[];
  relatedCardIds?: string[];
  incompatibleWith?: string[];
  groupSizes: number[];
  coupleOnly?: boolean;
  enabled: boolean;
}
export interface Player {
  id: string;
  name: string;
  role: Role;
}
export interface SessionState {
  language: Language;
  players: Player[];
  currentPlayerIndex: number;
  currentIntensity: number;
  afterDarkAvailable: boolean;
  afterDarkAccepted: boolean;
  includeAfterDarkChallenges: boolean;
  afterDarkDeclined: boolean;
  seenCardIds: string[];
  recentTags: string[];
  cardsAtCurrentIntensity: number;
  currentCardId: string | null;
  relationship: Relationship;
  status: "setup" | "playing" | "gate" | "complete";
  seed: number;
  progressionThreshold: number;
  recentCardIds: string[];
  recentPlayerIndices: number[];
  afterDarkQuestionsShown: number;
  afterDarkEntered: boolean;
  portraitAllowed: boolean;
  setupSettings?: SetupSettings;
}
export interface SetupSettings {
  afterDarkAvailable?: boolean;
  includeAfterDarkChallenges?: boolean;
  count: number;
  names: string[];
  relationship: Relationship;
}
export interface AnimationDefinition {
  id: string;
  file: string;
  clip: string;
  pack: "standing" | "seated" | "lying";
  durationSeconds: number;
  loop: boolean;
  cameraPreset: "wide" | "medium" | "close";
  prop?: "chair" | "couch-edge" | "bed-edge" | "wall";
  performerRole: Role;
  receiverRole: Role;
}
