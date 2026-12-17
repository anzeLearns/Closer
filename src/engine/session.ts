import type { Language, SessionState, SetupSettings } from "../types/game";
export function createSession(language: Language): SessionState {
  return {
    language,
    players: [],
    currentPlayerIndex: 0,
    currentIntensity: 0,
    afterDarkAvailable: false,
    afterDarkAccepted: false,
    afterDarkDeclined: false,
    seenCardIds: [],
    recentTags: [],
    cardsAtCurrentIntensity: 0,
    currentCardId: null,
    relationship: "couple",
    status: "setup",
  };
}
export function setupSession(
  language: Language,
  settings: SetupSettings,
): SessionState {
  return {
    ...createSession(language),
    relationship: settings.relationship,
    players: Array.from({ length: settings.count }, (_, i) => ({
      id: `player-${i + 1}`,
      name: settings.names[i]?.trim().slice(0, 30) ?? "",
      role:
        settings.relationship === "couple" && settings.count === 2
          ? i === 0
            ? "female"
            : "male"
          : "any",
    })),
    status: "playing",
  };
}
