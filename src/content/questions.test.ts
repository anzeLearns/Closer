import { afterDarkQuestions } from "./afterDarkQuestions";
import { describe, expect, it } from "vitest";
import { questions } from "./questions";
import { validateContent } from "./validateContent";

describe("Classic question bank", () => {
  it("contains 46 valid, enabled questions with unique IDs and both translations", () => {
    expect(validateContent(questions)).toEqual([]);
    expect(questions).toHaveLength(46);
    expect(new Set(questions.map(({ id }) => id)).size).toBe(46);

    for (const card of questions) {
      expect(card, card.id).toMatchObject({
        type: "question",
        target: "current",
        afterDark: false,
        enabled: true,
        groupSizes: expect.arrayContaining([2, 3, 4, 5]),
      });
      expect(card.text.en.trim(), card.id).not.toBe("");
      expect(card.text.sl.trim(), card.id).not.toBe("");
    }
  });

  it("matches the Classic pack distribution by intensity and category", () => {
    const expected = [
      { intensity: 0, category: "fun", count: 12 },
      { intensity: 1, category: "personal", count: 12 },
      { intensity: 2, category: "connection", count: 12 },
      { intensity: 3, category: "attraction", count: 10 },
    ];

    for (const { intensity, category, count } of expected) {
      const cards = questions.filter((card) => card.intensity === intensity);
      expect(cards).toHaveLength(count);
      expect(new Set(cards.map((card) => card.category))).toEqual(
        new Set([category]),
      );
    }
  });

  it("reports duplicate IDs and blank translations on enabled questions", () => {
    const [first, second] = questions;
    const cards = [
      first,
      { ...second, id: first.id, text: { en: " ", sl: "\t" } },
    ];

    expect(validateContent(cards)).toHaveLength(3);
  });
});

it("ships 20 bilingual After Dark questions without duplicate Classic IDs", () => {
  expect(afterDarkQuestions).toHaveLength(20);
  expect(validateContent([...questions, ...afterDarkQuestions])).toEqual([]);
  expect(
    afterDarkQuestions.every(
      (card) =>
        card.afterDark &&
        card.type === "question" &&
        [4, 5].includes(card.intensity),
    ),
  ).toBe(true);
});
