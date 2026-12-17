import { useGame } from "../../app/GameProvider";
import { categories } from "../../content/categories";
import { copy } from "../../i18n";
import { playerName } from "../../engine/substitutions";
import type { GameCard } from "../../types/game";
export function QuestionCard({ card }: { card: GameCard }) {
  const { state } = useGame();
  const t = copy(state.language);
  const category = categories[card.category as keyof typeof categories];
  const helper = card.helper ?? {
    en: card.type === "action"
      ? "Helper: take your time, follow the instruction and stop if either of you wants to skip."
      : card.category === "connection"
        ? "Helper: name one specific moment, quality or small detail."
        : card.category === "personal"
          ? "Helper: answer honestly and share one reason why."
          : card.category === "attraction" || card.category === "afterDark"
            ? "Helper: say what you noticed, when you noticed it and why it stayed with you."
            : "Helper: give the first example that comes to mind.",
    sl: card.type === "action"
      ? "Pomoč: vzemita si čas, sledita navodilu in preskočita, če komu ni prijetno."
      : card.category === "connection"
        ? "Pomoč: omeni en konkreten trenutek, lastnost ali majhno podrobnost."
        : card.category === "personal"
          ? "Pomoč: odgovori iskreno in povej tudi, zakaj."
          : card.category === "attraction" || card.category === "afterDark"
            ? "Pomoč: povej, kaj si opazil/a, kdaj in zakaj ti je ostalo v spominu."
            : "Pomoč: povej prvi primer, ki ti pride na misel.",
  };
  return (
    <section
      className="question-screen"
      aria-label={state.afterDarkAccepted ? t.afterDark : t.classic}
    >
      <span className="category">
        {state.afterDarkAccepted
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
        <p className="question-hint">{t.spoken}</p>
        <p className="question-helper">{helper[state.language]}</p>
      </div>
    </section>
  );
}
