import type { GameCard, SessionState } from "../types/game";
import { nextSeed } from "./progression";
export function selectNextCard(
  state: SessionState,
  content: readonly GameCard[],
): GameCard | null {
  const previous = content.find((c) => c.id === state.currentCardId);
  const recent = content.filter((c) => state.recentCardIds.includes(c.id));
  let cards = content.filter(
    (c) =>
      c.enabled &&
      c.type !== "gate" &&
      !state.seenCardIds.includes(c.id) &&
      c.groupSizes.includes(state.players.length) &&
      (!c.coupleOnly || state.relationship === "couple") &&
      c.afterDark === state.afterDarkAccepted &&
      c.intensity <= state.currentIntensity &&
      !c.incompatibleWith?.some((id) => state.seenCardIds.includes(id)) &&
      !c.tags.some(
        (tag) =>
          /^(position|action|body|body-area):/.test(tag) &&
          state.recentTags.includes(tag),
      ) &&
      (c.type !== "action" ||
        (state.afterDarkAccepted && state.afterDarkQuestionsShown >= 5)),
  );
  if (state.afterDarkAccepted && !state.includeAfterDarkChallenges)
    cards = cards.filter((c) => c.type !== "action");
  if (state.afterDarkAccepted && state.afterDarkQuestionsShown >= 5) {
    const requiredType = previous?.type === "action" ? "question" : "action";
    const alternating = cards.filter((c) => c.type === requiredType);
    if (alternating.length) cards = alternating;
  }
  // Until level 7, place a question between physical instructions whenever possible.
  if (
    previous?.type === "action" &&
    state.currentIntensity < 7 &&
    cards.some((c) => c.type === "question")
  )
    cards = cards.filter((c) => c.type === "question");
  cards = cards.filter(
    (c) =>
      !c.performerRole ||
      c.performerRole === "any" ||
      state.players[state.currentPlayerIndex]?.role === c.performerRole,
  );
  if (!cards.length) return null;
  const followups = cards.filter((c) =>
    previous?.relatedCardIds?.includes(c.id),
  );
  if (followups.length) cards = followups;
  const weights = cards.map(
    (c) =>
      Math.max(1, 8 - Math.abs(state.currentIntensity - c.intensity) * 3) /
      (1 + recent.filter((r) => r.category === c.category).length),
  );
  let value =
    (nextSeed(state.seed) / 4294967296) * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < cards.length; i++) {
    value -= weights[i];
    if (value < 0) return cards[i];
  }
  return cards[cards.length - 1];
}
