import { useGame } from "../../app/GameProvider";
import { categories } from "../../content/categories";
import { copy } from "../../i18n";
import { playerName } from "../../engine/substitutions";
import type { GameCard } from "../../types/game";
export function QuestionCard({ card }: { card: GameCard }) {
  const { state } = useGame();
  const t = copy(state.language);
  const category = categories[card.category as keyof typeof categories];
  return (
    <section
      className={`question-screen ${card.type === "action" ? "challenge-screen" : ""}`}
      aria-label={state.afterDarkAccepted ? t.afterDark : t.classic}
    >
      <span className="category">
        {card.type === "action"
          ? t.challenge
          : state.afterDarkAccepted
          ? t.afterDark
          : (category?.[state.language] ?? t.classic)}
      </span>
      <div
        className="question-body"
        key={card.id}
        aria-live="polite"
        aria-atomic="true"
      >
        <p className="player-name">
          <span aria-hidden="true" />
          {playerName(
            state.players[state.currentPlayerIndex],
            state.currentPlayerIndex,
            state.language,
          )}
        </p>
        <h1 data-testid="question" data-card-id={card.id}>
          {card.text[state.language]}
        </h1>
      </div>
    </section>
  );
}
