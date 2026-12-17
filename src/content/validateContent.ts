import type { GameCard } from "../types/game";

export function validateContent(cards: readonly GameCard[]): string[] {
  const ids = new Set<string>();
  const errors: string[] = [];

  for (const card of cards) {
    if (ids.has(card.id)) {
      errors.push(`Duplicate card ID: ${card.id}`);
    }
    ids.add(card.id);

    if (card.enabled) {
      for (const language of ["en", "sl"] as const) {
        if (!card.text?.[language]?.trim()) {
          errors.push(`Empty ${language} translation for ${card.id}`);
        }
      }
    }
  }

  return errors;
}
