import { useState } from "react";
import { useGame } from "../../app/GameProvider";
import { copy } from "../../i18n";
import type { Relationship } from "../../types/game";
export function SetupScreen() {
  const { state, dispatch } = useGame();
  const t = copy(state.language);
  const [count, setCount] = useState(state.setupSettings?.count ?? 2);
  const [names, setNames] = useState<string[]>(
    state.setupSettings?.names ?? [],
  );
  const [relationship, setRelationship] = useState<Relationship>(
    state.setupSettings?.relationship ?? "couple",
  );
  const [afterDarkAvailable, setAfterDarkAvailable] = useState(
    state.setupSettings?.afterDarkAvailable ?? false,
  );
  const [includeChallenges, setIncludeChallenges] = useState(true);
  const darkEligible = count === 2 && relationship === "couple";
  function updateCount(value: number) {
    setCount(value);
    if (value > 2 && relationship === "couple") setRelationship("friends");
  }
  return (
    <form
      className="setup"
      onSubmit={(event) => {
        event.preventDefault();
        dispatch({
          type: "start",
          settings: {
            count,
            names,
            relationship,
            afterDarkAvailable: darkEligible && afterDarkAvailable,
            includeAfterDarkChallenges: includeChallenges,
          },
        });
      }}
    >
      <div className="setup-intro">
        <span className="eyebrow">{t.eyebrow}</span>
        <h1>{t.title}</h1>
        <p>{t.intro}</p>
      </div>
      <fieldset>
        <legend>{t.players}</legend>
        <div className="segments count-segments">
          {[2, 3, 4, 5].map((value) => (
            <button
              type="button"
              key={value}
              aria-pressed={value === Math.min(count, 5)}
              onClick={() => updateCount(value)}
            >
              {value === 5 ? "5+" : value}
            </button>
          ))}
        </div>
        {count >= 5 && (
          <label className="group-count">
            {t.groupCount}
            <select
              value={count}
              onChange={(event) => updateCount(Number(event.target.value))}
            >
              {Array.from({ length: 8 }, (_, i) => (
                <option key={i + 5} value={i + 5}>
                  {i + 5}
                </option>
              ))}
            </select>
          </label>
        )}
      </fieldset>
      <fieldset>
        <legend>{t.relationship}</legend>
        <div className="segments">
          {(["couple", "friends", "mixed"] as const)
            .filter((value) => count === 2 || value !== "couple")
            .map((value) => (
              <button
                type="button"
                key={value}
                aria-pressed={relationship === value}
                onClick={() => setRelationship(value)}
              >
                {t[value]}
              </button>
            ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>
          {t.names} <span className="optional">/ {t.optional}</span>
        </legend>
        <div className="name-grid">
          {Array.from({ length: count }, (_, i) => (
            <label className="name-field" key={i}>
              <span className="sr-only">
                {t.player} {i + 1}
              </span>
              <span className="input-dot" aria-hidden="true" />
              <input
                maxLength={30}
                autoComplete="off"
                placeholder={
                  count === 2 && relationship === "couple"
                    ? i === 0
                      ? t.her
                      : t.him
                    : `${t.player} ${i + 1}`
                }
                value={names[i] ?? ""}
                onChange={(event) =>
                  setNames((previous) => {
                    const next = [...previous];
                    next[i] = event.target.value;
                    return next;
                  })
                }
              />
            </label>
          ))}
        </div>
      </fieldset>
      <div className="future-mode">
        <div>
          <span className="moon" aria-hidden="true">
            ☾
          </span>{" "}
          <strong>{t.afterDark}</strong>
          <small>{darkEligible ? t.darkInfo : t.coupleInfo}</small>
        </div>
        <button
          className="switch"
          type="button"
          role="switch"
          aria-checked={darkEligible && afterDarkAvailable}
          aria-label={t.darkAvailable}
          disabled={!darkEligible}
          onClick={() => setAfterDarkAvailable((value) => !value)}
        >
          <span />
        </button>
      </div>
      <label className="challenge-option">
        <input
          type="checkbox"
          checked={includeChallenges}
          disabled={!darkEligible || !afterDarkAvailable}
          onChange={(event) => setIncludeChallenges(event.currentTarget.checked)}
        />
        <span>{t.includeChallenges}</span>
      </label>
      <div className="setup-bottom">
        <button className="start-button" type="submit">
          {t.start}
          <Arrow />
        </button>
        <p className="footnote">{t.note}</p>
      </div>
    </form>
  );
}
export function Arrow() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      <path d="M4 12h15m-6-6 6 6-6 6" />
    </svg>
  );
}
