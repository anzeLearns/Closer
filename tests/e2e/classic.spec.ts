import { test, expect } from "@playwright/test";
for (const language of ["en", "sl"] as const)
  test(`complete Classic in ${language}`, async ({ page }, testInfo) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const failed: string[] = [];
    page.on("response", (response) => {
      if (response.status() >= 400) failed.push(response.url());
    });
    await page.goto("./");
    await page.reload();
    if (language === "sl")
      await page.getByRole("button", { name: "Switch to Slovenian" }).click();
    await page
      .getByRole("textbox", {
        name: language === "en" ? "Player 1" : "Igralec 1",
        exact: true,
      })
      .fill("Nina");
    await page
      .getByRole("textbox", {
        name: language === "en" ? "Player 2" : "Igralec 2",
        exact: true,
      })
      .fill("Marko");
    await page.screenshot({
      animations: "disabled",
      path: `test-results/${testInfo.project.name}-${language}-setup.png`,
      fullPage: true,
    });
    await page
      .getByRole("button", {
        name: language === "en" ? "Let’s get closer" : "Zbližajmo se",
      })
      .click();
    const next = page.getByRole("button", {
      name: language === "en" ? "Next question" : "Naslednje vprašanje",
      exact: true,
    });
    const box = await next.boundingBox();
    expect(box).toBeTruthy();
    expect(box!.y + box!.height).toBeLessThanOrEqual(
      page.viewportSize()!.height,
    );
    const ids = new Set<string>();
    for (let i = 0; i < 46; i++) {
      const question = page.getByTestId("question");
      await expect(question).toBeVisible();
      const id = (await question.getAttribute("data-card-id"))!;
      expect(ids.has(id)).toBe(false);
      ids.add(id);
      await expect(page.locator(".player-name")).toHaveText(
        i % 2 === 0 ? "Nina" : "Marko",
      );
      if (language === "en" && i === 0)
        await expect(question).toHaveText(
          "What is something popular you just do not understand?",
        );
      if (language === "sl" && i === 0)
        await expect(question).toHaveText(
          "Katere popularne stvari preprosto ne razumeš?",
        );
      const currentBox = await next.boundingBox();
      expect(currentBox!.y).toBeCloseTo(box!.y, 0);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true);
      if (i === 0)
        await page.screenshot({
          animations: "disabled",
          path: `test-results/${testInfo.project.name}-${language}.png`,
          fullPage: true,
        });
      await page
        .getByRole("button", {
          name:
            i % 3 === 0
              ? language === "en"
                ? "Skip"
                : "Preskoči"
              : language === "en"
                ? "Next question"
                : "Naslednje vprašanje",
          exact: true,
        })
        .click();
    }
    await expect(
      page.getByRole("heading", {
        name: language === "en" ? "A little closer." : "Še malo bližje.",
      }),
    ).toBeVisible();
    expect(errors).toEqual([]);
    expect(failed).toEqual([]);
    expect(ids.size).toBe(46);
  });
test("group setup and language switch preserve card and turn", async ({
  page,
}) => {
  await page.goto("./");
  await page.getByRole("button", { name: "5+", exact: true }).click();
  await page.getByLabel("Number of players").selectOption("6");
  await expect(page.getByRole("textbox")).toHaveCount(6);
  await page.getByRole("button", { name: "Let’s get closer" }).click();
  await expect(page.locator(".player-name")).toHaveText("Player 1");
  const id = await page.getByTestId("question").getAttribute("data-card-id");
  await page.getByRole("button", { name: "Switch to Slovenian" }).click();
  await expect(page.getByTestId("question")).toHaveAttribute(
    "data-card-id",
    id!,
  );
  await expect(page.locator(".player-name")).toHaveText("Igralec 1");
  await page
    .getByRole("button", { name: "Naslednje vprašanje", exact: true })
    .click();
  await expect(page.locator(".player-name")).toHaveText("Igralec 2");
});
test("keyboard controls and new-game dialog preserve or reset the session", async ({
  page,
}) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Let’s get closer" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("question")).toHaveAttribute(
    "data-card-id",
    "Q0001",
  );
  await page
    .getByRole("button", { name: "Next question", exact: true })
    .focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("question")).toHaveAttribute(
    "data-card-id",
    "Q0002",
  );
  await page.getByRole("button", { name: "New game", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await expect(page.getByTestId("question")).toHaveAttribute(
    "data-card-id",
    "Q0002",
  );
  await page.getByRole("button", { name: "New game", exact: true }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "New game", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Let’s get closer" }),
  ).toBeVisible();
});

test("safe-area spacing keeps primary controls inside the viewport", async ({
  page,
}) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Let’s get closer" }).click();
  // Simulate the computed insets of a notched phone, including landscape sides.
  await page.addStyleTag({
    content:
      ":root { --frame-top:47px; --frame-bottom:34px; --frame-left:44px; --frame-right:44px; }",
  });
  const box = await page
    .getByRole("button", { name: "Next question", exact: true })
    .boundingBox();
  expect(box!.y + box!.height).toBeLessThanOrEqual(
    page.viewportSize()!.height - 34,
  );
  expect(
    await page.evaluate(
      () => document.documentElement.scrollHeight <= window.innerHeight,
    ),
  ).toBe(true);
});
