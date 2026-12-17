import { describe, it, expect } from "vitest";
import { gameReducer, allContent } from "../app/gameReducer";
import {
  createSession,
  setupSession,
  loadSession,
  saveSession,
  SESSION_STORAGE_KEY,
} from "./session";
import { selectNextCard } from "./selectNextCard";
import type { GameCard } from "../types/game";
import { shouldOfferAfterDark } from "./progression";
import { questions } from "../content/questions";
const settings = {
  count: 2,
  names: [],
  relationship: "couple" as const,
  afterDarkAvailable: true,
};
function start(seed = 42) {
  return gameReducer(createSession("en", seed), { type: "start", settings });
}
function gate(seed = 42) {
  let state = start(seed);
  for (let i = 0; i < 46 && state.status === "playing"; i++)
    state = gameReducer(state, { type: "next" });
  expect(state.status).toBe("gate");
  return state;
}
describe("seeded content engine", () => {
  it("replays the same seed and produces different sessions with another seed", () => {
    const sequence = (seed: number) => {
      let state = start(seed);
      const result = [];
      for (let i = 0; i < 12; i++) {
        result.push(state.currentCardId);
        state = gameReducer(state, { type: "next" });
      }
      return result;
    };
    expect(sequence(42)).toEqual(sequence(42));
    expect(sequence(42)).not.toEqual(sequence(43));
  });
  it("progresses within the Classic threshold ranges without jumping levels", () => {
    for (let seed = 1; seed < 30; seed++) {
      let state = start(seed);
      const counts = [0, 0, 0, 0];
      let previous = 0;
      while (state.status === "playing") {
        expect(state.currentIntensity - previous).toBeLessThanOrEqual(1);
        expect(state.currentIntensity).toBeGreaterThanOrEqual(previous);
        counts[state.currentIntensity]++;
        previous = state.currentIntensity;
        state = gameReducer(state, { type: "next" });
      }
      expect(counts[0]).toBeGreaterThanOrEqual(5);
      expect(counts[0]).toBeLessThanOrEqual(8);
      for (const level of [1, 2]) {
        expect(counts[level]).toBeGreaterThanOrEqual(4);
        expect(counts[level]).toBeLessThanOrEqual(6);
      }
    }
  });
  it("gates only after all conditions and never reoffers after decline or exit", () => {
    const state = gate();
    const seen = questions.filter((c) => state.seenCardIds.includes(c.id));
    expect(seen.length).toBeGreaterThanOrEqual(15);
    expect(seen.filter((c) => c.intensity === 3).length).toBeGreaterThanOrEqual(
      3,
    );
    expect(
      shouldOfferAfterDark({ ...state, afterDarkAvailable: false }, allContent),
    ).toBe(false);
    expect(
      shouldOfferAfterDark(
        {
          ...state,
          seenCardIds: seen.filter((c) => c.intensity !== 3).map((c) => c.id),
        },
        allContent,
      ),
    ).toBe(false);
    let declined = gameReducer(state, { type: "decline-dark" });
    expect(declined.status).toBe("playing");
    while (declined.status === "playing")
      declined = gameReducer(declined, { type: "next" });
    expect(declined.status).toBe("complete");
    expect(declined.seenCardIds.length).toBe(46);
    let accepted = gameReducer(state, { type: "accept-dark" });
    expect(accepted.currentIntensity).toBe(4);
    const seenBefore = [...accepted.seenCardIds];
    accepted = gameReducer(accepted, { type: "exit-dark" });
    expect(accepted.currentIntensity).toBe(2);
    expect(accepted.afterDarkAccepted).toBe(false);
    expect(accepted.seenCardIds).toEqual(expect.arrayContaining(seenBefore));
    expect(shouldOfferAfterDark(accepted, allContent)).toBe(false);
  });
  it("exhausts the After Dark deck without repeats and alternates players", () => {
    let state = gameReducer(gate(), { type: "accept-dark" });
    const ids = new Set<string>();
    const first = state.currentPlayerIndex;
    for (let i = 0; i < 40 && state.status === "playing"; i++) {
      expect(state.status).toBe("playing");
      expect(state.currentPlayerIndex).toBe((first + i) % 2);
      const card = allContent.find((c) => c.id === state.currentCardId)!;
      expect(card.afterDark).toBe(true);
      expect(["question", "action"]).toContain(card.type);
      expect(ids.has(card.id)).toBe(false);
      ids.add(card.id);
      state = gameReducer(state, { type: "next" });
    }
    expect(state.status).toBe("complete");
    expect(ids.size).toBeGreaterThan(20);
  });
  it("never allows After Dark or actions before acceptance, and waits for five questions", () => {
    const base = questions[0];
    const action = {
      ...base,
      id: "action",
      type: "action" as const,
      afterDark: true,
      intensity: 4 as const,
    };
    expect(selectNextCard(setupSession("en", settings), [action])).toBeNull();
    const state = { ...start(), afterDarkAccepted: true, currentIntensity: 4 };
    for (let count = 0; count < 5; count++)
      expect(
        selectNextCard({ ...state, afterDarkQuestionsShown: count }, [action]),
      ).toBeNull();
    expect(
      selectNextCard({ ...state, afterDarkQuestionsShown: 5 }, [action]),
    ).toEqual(action);
  });
  it("selects a manifest-backed animated action after the question lead-in", () => {
    let state = gameReducer(gate(), { type: "accept-dark" });
    let actionCard: GameCard | undefined;
    for (let i = 0; i < 20 && state.status === "playing"; i++) {
      const card = allContent.find((item) => item.id === state.currentCardId)!;
      if (card.type === "action") {
        actionCard = card;
        break;
      }
      state = gameReducer(state, { type: "next" });
    }
    expect(actionCard?.animationId).toBeTruthy();
    expect(actionCard?.afterDark).toBe(true);
  });
  it("filters recent action tags for three cards and prefers eligible followups", () => {
    const state = { ...start(), currentIntensity: 3 };
    const previous = {
      ...questions[0],
      id: "previous",
      relatedCardIds: ["follow"],
    };
    const follow = { ...questions[0], id: "follow" };
    expect(
      selectNextCard({ ...state, currentCardId: "previous" }, [
        previous,
        follow,
      ]),
    ).toEqual(follow);
    expect(
      selectNextCard({ ...state, recentTags: ["position:standing"] }, [
        { ...follow, tags: ["position:standing"] },
      ]),
    ).toBeNull();
  });
  it("is pure and keeps the seed untouched during selection", () => {
    const state = start();
    const snapshot = structuredClone(state);
    expect(selectNextCard(state, allContent)).toEqual(
      selectNextCard(state, allContent),
    );
    expect(state).toEqual(snapshot);
  });
});
describe("session recovery", () => {
  it("restores an exact sequence including language, gate choices and random state", () => {
    let original = gameReducer(gate(), { type: "decline-dark" });
    original = gameReducer(original, { type: "language", language: "sl" });
    const storage = new Map<string, string>();
    const adapter = {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => {
        storage.set(key, value);
      },
    };
    saveSession(adapter, original);
    let restored = loadSession(adapter, createSession("en"));
    expect(restored).toEqual(original);
    for (let i = 0; i < 8; i++) {
      original = gameReducer(original, { type: "next" });
      restored = gameReducer(restored, { type: "next" });
      expect(restored).toEqual(original);
    }
  });
  it("ignores malformed, obsolete and inconsistent snapshots and unavailable storage", () => {
    const fallback = createSession("sl");
    const bad = [
      null,
      "{",
      JSON.stringify({ version: 0, state: start() }),
      JSON.stringify({
        version: 1,
        state: { ...start(), currentPlayerIndex: 99 },
      }),
      JSON.stringify({ version: 1, state: { ...start(), seed: -1 } }),
      JSON.stringify({
        version: 1,
        state: { ...start(), currentCardId: "missing" },
      }),
      JSON.stringify({
        version: 1,
        state: { ...start(), seenCardIds: ["missing"] },
      }),
      JSON.stringify({
        version: 1,
        state: { ...start(), seenCardIds: ["a", "a"] },
      }),
    ];
    for (const raw of bad)
      expect(loadSession({ getItem: () => raw }, fallback)).toBe(fallback);
    expect(
      loadSession(
        {
          getItem: () => {
            throw new Error("blocked");
          },
        },
        fallback,
      ),
    ).toBe(fallback);
    expect(() =>
      saveSession(
        {
          setItem: () => {
            throw new Error("full");
          },
        },
        start(),
      ),
    ).not.toThrow();
    expect(SESSION_STORAGE_KEY).toBe("closer.session.v1");
  });
  it("persists portrait preference and accepted session without consuming cards", () => {
    const state = gameReducer(gameReducer(gate(), { type: "accept-dark" }), {
      type: "continue-portrait",
    });
    let raw = "";
    saveSession(
      {
        setItem: (_, value) => {
          raw = value;
        },
      },
      state,
    );
    const restored = loadSession({ getItem: () => raw }, createSession("en"));
    expect(restored).toEqual(state);
  });
});
