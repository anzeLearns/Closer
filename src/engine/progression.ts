import type { GameCard, SessionState } from "../types/game";
export function nextSeed(seed: number): number {
  return (Math.imul(seed, 1664525) + 1013904223) >>> 0;
}
export function threshold(level: number, seed: number): number {
  const [min, max] =
    level === 0 ? [5, 8] : level === 4 ? [4, 6] : level === 5 ? [3, 5] : [4, 6];
  return min + (nextSeed(seed) % (max - min + 1));
}
export function progress(state: SessionState): SessionState {
  const cap = state.afterDarkAccepted ? 8 : 3;
  if (
    state.cardsAtCurrentIntensity < state.progressionThreshold ||
    state.currentIntensity >= cap
  )
    return state;
  const level = state.currentIntensity + 1;
  return {
    ...state,
    currentIntensity: level,
    cardsAtCurrentIntensity: 0,
    progressionThreshold: threshold(level, state.seed),
  };
}
export function shouldOfferAfterDark(
  state: SessionState,
  content: readonly GameCard[],
): boolean {
  const seen = content.filter(
    (c) => state.seenCardIds.includes(c.id) && !c.afterDark,
  );
  return (
    state.afterDarkAvailable &&
    !state.afterDarkDeclined &&
    !state.afterDarkEntered &&
    seen.length >= 15 &&
    seen.filter((c) => c.intensity === 3).length >= 3
  );
}
