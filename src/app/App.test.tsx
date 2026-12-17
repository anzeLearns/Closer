import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect } from "vitest";
import { questions } from "../content/questions";
import { App } from "./App";
import { GameProvider } from "./GameProvider";
describe("Classic user flow", () => {
  it("switches language, starts with localized defaults and keeps the turn when translating", async () => {
    const user = userEvent.setup();
    render(
      <GameProvider>
        <App />
      </GameProvider>,
    );
    await user.click(
      screen.getByRole("button", { name: "Switch to Slovenian" }),
    );
    await user.click(screen.getByRole("button", { name: "Zbližajmo se" }));
    const firstId = screen.getByTestId("question").getAttribute("data-card-id");
    expect(screen.getByTestId("question")).toHaveTextContent(
      questions.find((q) => q.id === firstId)!.text.sl,
    );
    expect(screen.getByText("ONA")).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: "Naslednje vprašanje" }),
    );
    expect(screen.getByText("ON")).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: "Preklopi v angleščino" }),
    );
    expect(screen.getByText("HIM")).toBeInTheDocument();
    const secondId = screen
      .getByTestId("question")
      .getAttribute("data-card-id");
    expect(screen.getByTestId("question")).toHaveTextContent(
      questions.find((q) => q.id === secondId)!.text.en,
    );
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });
  it("offers every question once and finishes without looping", async () => {
    const user = userEvent.setup();
    render(
      <GameProvider>
        <App />
      </GameProvider>,
    );
    await user.type(screen.getByRole("textbox", { name: "Player 1" }), "Nina");
    await user.type(screen.getByRole("textbox", { name: "Player 2" }), "Marko");
    await user.click(screen.getByRole("button", { name: "Let’s get closer" }));
    const ids = new Set<string>();
    for (let i = 0; i < 46; i++) {
      const id = screen.getByTestId("question").getAttribute("data-card-id")!;
      expect(ids.has(id)).toBe(false);
      ids.add(id);
      expect(
        screen.getByText(i % 2 === 0 ? "Nina" : "Marko"),
      ).toBeInTheDocument();
      await user.click(
        screen.getByRole("button", {
          name: i % 3 === 0 ? "Skip" : "Next question",
        }),
      );
    }
    expect(ids.size).toBe(46);
    expect(
      screen.getByRole("heading", { name: "A little closer." }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Play again" }));
    expect(
      screen.getByRole("button", { name: "Let’s get closer" }),
    ).toBeInTheDocument();
  });
});
