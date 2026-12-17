import { questions } from "../content/questions";
import { afterDarkQuestions } from "../content/afterDarkQuestions";
import { threshold } from "./progression";
import type { Language, SessionState, SetupSettings } from "../types/game";
export function createSession(language: Language, seed = 1): SessionState {
  return {
    language,
    seed: seed >>> 0,
    progressionThreshold: threshold(0, seed),
    recentCardIds: [],
    recentPlayerIndices: [],
    afterDarkQuestionsShown: 0,
    afterDarkEntered: false,
    portraitAllowed: false,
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
  seed = 1,
): SessionState {
  return {
    ...createSession(language, seed),
    afterDarkAvailable: settings.afterDarkAvailable ?? false,
    setupSettings: settings,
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

export const SESSION_STORAGE_KEY = "closer.session.v1";
function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((v) => typeof v === "string");
}
export function isValidSession(value: unknown): value is SessionState {
  if (!value || typeof value !== "object") return false;
  const s = value as SessionState;
  if (
    !["en", "sl"].includes(s.language) ||
    !["setup", "playing", "gate", "complete"].includes(s.status) ||
    !["couple", "friends", "mixed"].includes(s.relationship)
  )
    return false;
  if (
    !Array.isArray(s.players) ||
    s.players.length > 12 ||
    !s.players.every(
      (p) =>
        p &&
        typeof p.id === "string" &&
        typeof p.name === "string" &&
        p.name.length <= 30 &&
        ["male", "female", "any"].includes(p.role),
    )
  )
    return false;
  if (new Set(s.players.map((p) => p.id)).size !== s.players.length)
    return false;
  if (s.status !== "setup" && s.players.length < 2) return false;
  for (const field of [
    "afterDarkAvailable",
    "afterDarkAccepted",
    "afterDarkDeclined",
    "afterDarkEntered",
    "portraitAllowed",
  ] as const)
    if (typeof s[field] !== "boolean") return false;
  for (const field of [
    "seed",
    "currentPlayerIndex",
    "currentIntensity",
    "cardsAtCurrentIntensity",
    "progressionThreshold",
    "afterDarkQuestionsShown",
  ] as const)
    if (!Number.isSafeInteger(s[field]) || s[field] < 0) return false;
  if (
    s.seed > 4294967295 ||
    s.currentIntensity > 8 ||
    s.progressionThreshold < 3 ||
    s.progressionThreshold > 8 ||
    s.currentPlayerIndex >= Math.max(1, s.players.length)
  )
    return false;
  if (
    !isStringArray(s.seenCardIds) ||
    new Set(s.seenCardIds).size !== s.seenCardIds.length ||
    !isStringArray(s.recentTags) ||
    !isStringArray(s.recentCardIds) ||
    s.recentCardIds.length > 3
  )
    return false;
  if (
    !Array.isArray(s.recentPlayerIndices) ||
    s.recentPlayerIndices.length > 6 ||
    !s.recentPlayerIndices.every(
      (i) => Number.isInteger(i) && i >= 0 && i < s.players.length,
    )
  )
    return false;
  if (s.currentCardId !== null && typeof s.currentCardId !== "string")
    return false;
  if (
    s.status === "playing" &&
    (!s.currentCardId || !s.seenCardIds.includes(s.currentCardId))
  )
    return false;
  if (
    s.afterDarkAccepted &&
    (!s.afterDarkAvailable ||
      !s.afterDarkEntered ||
      s.afterDarkDeclined ||
      s.currentIntensity < 4)
  )
    return false;
  if (!s.afterDarkAccepted && s.currentIntensity > 3) return false;
  if (
    s.status === "gate" &&
    (!s.afterDarkAvailable || s.afterDarkEntered || s.afterDarkDeclined)
  )
    return false;
  if (s.setupSettings !== undefined) {
    const t = s.setupSettings;
    if (
      !t ||
      !Number.isInteger(t.count) ||
      t.count < 2 ||
      t.count > 12 ||
      !isStringArray(t.names) ||
      !["couple", "friends", "mixed"].includes(t.relationship) ||
      (t.afterDarkAvailable !== undefined &&
        typeof t.afterDarkAvailable !== "boolean")
    )
      return false;
  }
  const catalog = [...questions, ...afterDarkQuestions];
  const ids = new Set(catalog.map((card) => card.id));
  if (
    !s.seenCardIds.every((id) => ids.has(id)) ||
    !s.recentCardIds.every((id) => ids.has(id) && s.seenCardIds.includes(id))
  )
    return false;
  const current = catalog.find((card) => card.id === s.currentCardId);
  if (s.currentCardId !== null && !current) return false;
  if (s.status === "playing" && current?.afterDark !== s.afterDarkAccepted)
    return false;
  if (
    s.status === "gate" &&
    (current?.afterDark ||
      s.seenCardIds.filter((id) =>
        catalog.find((card) => card.id === id && !card.afterDark),
      ).length < 15 ||
      s.seenCardIds.filter((id) =>
        catalog.find((card) => card.id === id && card.intensity === 3),
      ).length < 3)
  )
    return false;
  return true;
}
export function loadSession(
  storage: Pick<Storage, "getItem">,
  fallback: SessionState,
): SessionState {
  try {
    const raw = storage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return fallback;
    const data = JSON.parse(raw);
    return data.version === 1 && isValidSession(data.state)
      ? data.state
      : fallback;
  } catch {
    return fallback;
  }
}
export function saveSession(
  storage: Pick<Storage, "setItem">,
  state: SessionState,
): void {
  try {
    storage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ version: 1, state }));
  } catch {
    /* Storage may be blocked or full; the in-memory game remains available. */
  }
}
