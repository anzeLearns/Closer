import { copy } from "../i18n";
import type { Language, Player } from "../types/game";
export function playerName(
  player: Player,
  index: number,
  language: Language,
): string {
  const t = copy(language);
  return (
    player.name ||
    (player.role === "female"
      ? t.her
      : player.role === "male"
        ? t.him
        : `${t.player} ${index + 1}`)
  );
}
