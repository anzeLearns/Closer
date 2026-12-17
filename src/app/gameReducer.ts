import { questions } from "../content/questions";
import { selectNextCard } from "../engine/selectNextCard";
import { createSession, setupSession } from "../engine/session";
import type { Language, SessionState, SetupSettings } from "../types/game";
export type GameAction =
  | { type: "language"; language: Language }
  | { type: "start"; settings: SetupSettings }
  | { type: "next" }
  | { type: "reset" };
function advance(state: SessionState): SessionState {
  const card = selectNextCard(state, questions);
  if (!card) return { ...state, currentCardId: null, status: "complete" };
  return {
    ...state,
    currentCardId: card.id,
    seenCardIds: [...state.seenCardIds, card.id],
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
      return advance(setupSession(state.language, action.settings));
    case "next":
      return state.status !== "playing"
        ? state
        : advance({
            ...state,
            currentPlayerIndex:
              (state.currentPlayerIndex + 1) % state.players.length,
          });
    case "reset":
      return createSession(state.language);
  }
}
