import type { GameCard, SessionState } from "../types/game";
// Phase 2 deliberately uses content order. Seeded weighting and progression belong to Phase 3.
export function selectNextCard(
  state: SessionState,
  content: readonly GameCard[],
): GameCard | null {
  return (
    content.find(
      (card) =>
        card.enabled &&
        card.type === "question" &&
        !card.afterDark &&
        !state.seenCardIds.includes(card.id) &&
        card.groupSizes.includes(state.players.length) &&
        (!card.coupleOnly || state.relationship === "couple"),
    ) ?? null
  );
}
