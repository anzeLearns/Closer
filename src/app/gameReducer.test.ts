import { describe, expect, it } from "vitest";
import { questions } from "../content/questions";
import { selectNextCard } from "../engine/selectNextCard";
import { createSession, setupSession } from "../engine/session";
import { playerName } from "../engine/substitutions";
import type { GameCard, SetupSettings } from "../types/game";
import { gameReducer } from "./gameReducer";

const couple: SetupSettings = { count: 2, names: [], relationship: "couple" };

describe("Classic session", () => {
  it("alternates between two players and exhausts all 46 questions across Next and Skip", () => {
    let state = gameReducer(createSession("en"), {
      type: "start",
      settings: couple,
    });
    const shownIds = new Set<string>();

    for (let turn = 0; turn < 46; turn += 1) {
      expect(state.status).toBe("playing");
      expect(state.currentPlayerIndex).toBe(turn % 2);

      const card = questions.find(({ id }) => id === state.currentCardId);
      if (!card) throw new Error(`Missing question for turn ${turn + 1}`);
      expect(card.type).toBe("question");
      expect(card.afterDark).toBe(false);
      expect(shownIds.has(card.id)).toBe(false);
      shownIds.add(card.id);

      // Next and Skip both dispatch the next action.
      state = gameReducer(state, { type: "next" });
    }

    expect(shownIds).toEqual(new Set(questions.map(({ id }) => id)));
    expect(state.seenCardIds).toEqual([...shownIds]);
    expect(state.status).toBe("complete");
    expect(state.currentCardId).toBeNull();
    expect(gameReducer(state, { type: "next" })).toBe(state);
  });

  it.each([2, 3, 4, 5, 6])("cycles through all %i friends in turn", (count) => {
    const settings: SetupSettings = {
      count,
      names: [],
      relationship: "friends",
    };
    let state = gameReducer(createSession("en"), { type: "start", settings });
    const turns: number[] = [];

    for (let turn = 0; turn < count * 2; turn += 1) {
      expect(state.status).toBe("playing");
      turns.push(state.currentPlayerIndex);
      state = gameReducer(state, { type: "next" });
    }

    const firstRound = Array.from({ length: count }, (_, index) => index);
    expect(turns).toEqual([...firstRound, ...firstRound]);
  });

  it("skips action, After Dark, and couple-only cards for a group", () => {
    const settings: SetupSettings = {
      count: 3,
      names: [],
      relationship: "mixed",
    };
    const state = setupSession("en", settings);
    const question: GameCard = { ...questions[0], id: "group-question" };
    const content: GameCard[] = [
      { ...question, id: "action", type: "action" },
      { ...question, id: "after-dark", afterDark: true },
      { ...question, id: "couple-only", coupleOnly: true },
      question,
    ];

    expect(selectNextCard(state, content)).toBe(question);
  });

  it("trims names before applying the length limit and handles blank names", () => {
    const settings: SetupSettings = {
      ...couple,
      count: 3,
      relationship: "mixed",
      names: ["  Nina  ", "   ", `  ${"a".repeat(35)}  `],
    };
    const state = gameReducer(createSession("en"), { type: "start", settings });

    expect(state.players.map(({ name }) => name)).toEqual([
      "Nina",
      "",
      "a".repeat(30),
    ]);
  });

  it("switches question text and localized default names while preserving the card and turn", () => {
    const started = gameReducer(createSession("en"), {
      type: "start",
      settings: couple,
    });
    const before = gameReducer(started, { type: "next" });
    const after = gameReducer(before, { type: "language", language: "sl" });
    const card = questions.find(({ id }) => id === before.currentCardId);
    if (!card) throw new Error("Missing current question");

    expect(after.language).toBe("sl");
    expect(after.currentCardId).toBe(before.currentCardId);
    expect(after.currentPlayerIndex).toBe(before.currentPlayerIndex);
    expect(after.seenCardIds).toEqual(before.seenCardIds);
    expect(card.text[after.language]).not.toBe(card.text[before.language]);
    expect(
      before.players.map((player, index) =>
        playerName(player, index, before.language),
      ),
    ).toEqual(["HER", "HIM"]);
    expect(
      after.players.map((player, index) =>
        playerName(player, index, after.language),
      ),
    ).toEqual(["ONA", "ON"]);
  });

  it.each([
    ["en", "Player 2"],
    ["sl", "Igralec 2"],
  ] as const)(
    "uses the %s group default for an unnamed player",
    (language, defaultName) => {
      const settings: SetupSettings = {
        count: 3,
        names: [" Nina "],
        relationship: "friends",
      };
      const { players } = setupSession(language, settings);

      expect(playerName(players[0], 0, language)).toBe("Nina");
      expect(playerName(players[1], 1, language)).toBe(defaultName);
    },
  );
});
