import { questions } from "../content/questions";
import { afterDarkQuestions } from "../content/afterDarkQuestions";
import { afterDarkExpansion } from "../content/afterDarkExpansion";
import { actions } from "../content/actions";
import { selectNextCard } from "../engine/selectNextCard";
import {
  nextSeed,
  progress,
  threshold,
  shouldOfferAfterDark,
} from "../engine/progression";
import { createSession, setupSession } from "../engine/session";
import type { Language, SessionState, SetupSettings } from "../types/game";
export const allContent = [
  ...questions,
  ...afterDarkQuestions,
  ...afterDarkExpansion,
  ...actions,
];
export type GameAction =
  | { type: "language"; language: Language }
  | { type: "start"; settings: SetupSettings }
  | { type: "next" }
  | { type: "reset" }
  | { type: "accept-dark" }
  | { type: "after-dark-challenges"; enabled: boolean }
  | { type: "decline-dark" }
  | { type: "exit-dark" }
  | { type: "continue-portrait" };
function advance(input: SessionState): SessionState {
  const state = progress(input);
  const card = selectNextCard(state, allContent);
  if (!card) return { ...state, currentCardId: null, status: "complete" };
  const recentCardIds = [...state.recentCardIds, card.id].slice(-3);
  return {
    ...state,
    status: "playing",
    seed: nextSeed(state.seed),
    currentCardId: card.id,
    seenCardIds: [...state.seenCardIds, card.id],
    cardsAtCurrentIntensity: state.cardsAtCurrentIntensity + 1,
    recentCardIds,
    recentTags: allContent
      .filter((c) => recentCardIds.includes(c.id))
      .flatMap((c) => c.tags),
    recentPlayerIndices: [
      ...state.recentPlayerIndices,
      state.currentPlayerIndex,
    ].slice(-6),
    afterDarkQuestionsShown:
      state.afterDarkQuestionsShown +
      (card.afterDark && card.type === "question" ? 1 : 0),
  };
}
export function gameReducer(
  state: SessionState,
  action: GameAction,
): SessionState {
  switch (action.type) {
    case "language":
      return { ...state, language: action.language };
    case "start":
      return advance(setupSession(state.language, action.settings, state.seed));
    case "reset":
      return {
        ...createSession(state.language, nextSeed(state.seed)),
        setupSettings: state.setupSettings,
      };
    case "continue-portrait":
      return { ...state, portraitAllowed: true };
    case "next": {
      if (state.status !== "playing") return state;
      const next = {
        ...state,
        currentPlayerIndex:
          (state.currentPlayerIndex + 1) % state.players.length,
      };
      return shouldOfferAfterDark(state, allContent)
        ? { ...next, status: "gate" }
        : advance(next);
    }
    case "decline-dark":
      return state.status === "gate"
        ? advance({ ...state, afterDarkDeclined: true })
        : state;
    case "accept-dark":
      return state.status === "gate" && shouldOfferAfterDark(state, allContent)
        ? advance({
            ...state,
            afterDarkAccepted: true,
            afterDarkEntered: true,
            currentIntensity: 4,
            cardsAtCurrentIntensity: 0,
            progressionThreshold: threshold(4, state.seed),
            recentTags: [],
            recentCardIds: [],
          })
        : state;
    case "after-dark-challenges":
      return state.status === "gate"
        ? { ...state, includeAfterDarkChallenges: action.enabled }
        : state;
    case "exit-dark":
      return state.afterDarkAccepted
        ? advance({
            ...state,
            afterDarkAccepted: false,
            currentIntensity: 2,
            cardsAtCurrentIntensity: 0,
            progressionThreshold: threshold(2, state.seed),
            recentTags: [],
            recentCardIds: [],
            portraitAllowed: false,
          })
        : state;
  }
}
