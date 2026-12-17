import { test, expect } from "@playwright/test";
import { reachGate } from "./helpers";
import { allContent } from "../../src/app/gameReducer";

for (const language of ["en", "sl"] as const) {
  test(`After Dark acceptance, orientation, recovery and exit in ${language}`, async ({
    page,
  }, testInfo) => {
    const models: string[] = [];
    page.on("request", (r) => {
      if (/\.glb(?:\?|$)/.test(r.url())) models.push(r.url());
    });
    const classic = await reachGate(page, language);
    expect(models).toEqual([]);
    await page.reload();
    await expect(
      page.getByRole("heading", { name: "AFTER DARK?", exact: true }),
    ).toBeVisible();
    await page
      .getByRole("button", {
        name: language === "en" ? "I’M IN" : "GREMO",
        exact: true,
      })
      .click();
    const portrait = page.viewportSize()!.height > page.viewportSize()!.width;
    const continueButton = page.getByRole("button", {
      name: language === "en" ? "Continue portrait" : "Nadaljuj pokončno",
      exact: true,
    });
    if (portrait) {
      await expect(continueButton).toBeVisible();
      const original = page.viewportSize()!;
      await page.setViewportSize({ width: 844, height: 390 });
      await expect(continueButton).not.toBeVisible();
      await page.setViewportSize(original);
      await expect(continueButton).toBeVisible();
      await page.screenshot({
        path: `test-results/${testInfo.project.name}-${language}-rotation.png`,
        animations: "disabled",
      });
      await continueButton.click();
    } else await expect(continueButton).not.toBeVisible();
    const stage = page.getByTestId("animation-stage");
    await expect(stage).toHaveAttribute("data-render-state", "ready");
    await expect(stage.locator(".stage-names span")).toHaveText(
      language === "en" ? ["HER", "HIM"] : ["ONA", "ON"],
    );
    const standingPack = new URL("models/standing-pack.glb", page.url());
    expect(models).toEqual([standingPack.href]);
    await page.waitForTimeout(100);
    const firstId = (await page
      .getByTestId("question")
      .getAttribute("data-card-id"))!;
    expect(classic.has(firstId)).toBe(false);
    await expect(page.getByTestId("question")).toHaveText(
      allContent.find((q) => q.id === firstId)!.text[language],
    );
    await page.reload();
    await expect(page.getByTestId("question")).toHaveAttribute(
      "data-card-id",
      firstId,
    );
    await expect(continueButton).not.toBeVisible();
    const next = page.getByRole("button", {
      name: language === "en" ? "Next question" : "Naslednje vprašanje",
      exact: true,
    });
    const initial = await next.boundingBox();
    expect(initial!.y + initial!.height).toBeLessThanOrEqual(
      page.viewportSize()!.height,
    );
    await page.screenshot({
      path: `test-results/${testInfo.project.name}-${language}-after-dark.png`,
      animations: "disabled",
    });
    const darkSeen = new Set([firstId]);
    for (let i = 0; i < 5; i++) {
      await next.click();
      const id = (await page
        .getByTestId("question")
        .getAttribute("data-card-id"))!;
      expect(darkSeen.has(id)).toBe(false);
      darkSeen.add(id);
      expect((await next.boundingBox())!.y).toBeCloseTo(initial!.y, 0);
    }
    await page
      .getByRole("button", {
        name: language === "en" ? "Exit After Dark" : "Izhod iz After Dark",
        exact: true,
      })
      .click();
    await page.waitForTimeout(100);
    await expect(page.locator(".shell")).not.toHaveClass(/dark-shell/);
    const returned = (await page
      .getByTestId("question")
      .getAttribute("data-card-id"))!;
    expect(classic.has(returned)).toBe(false);
    expect(returned.startsWith("Q0")).toBe(true);
    await page.reload();
    if (await page.getByTestId("question").isVisible()) {
      await expect(page.getByTestId("question")).toHaveAttribute(
        "data-card-id",
        returned,
      );
      await expect(page.getByTestId("animation-stage")).not.toBeVisible();
    } else {
      await expect(
        page.getByRole("heading", { name: /A little closer\.|Še malo bližje\./ }).or(
          page.getByRole("button", { name: /Let’s get closer|Zbližajmo se/ }),
        ),
      ).toBeVisible();
    }
  });
  test(`declining After Dark remains final after reload in ${language}`, async ({
    page,
  }) => {
    const seen = await reachGate(page, language);
    await page
      .getByRole("button", {
        name: language === "en" ? "NOT NOW" : "NE",
        exact: true,
      })
      .click();
    await page.reload();
    while (await page.getByTestId("question").isVisible()) {
      const id = (await page
        .getByTestId("question")
        .getAttribute("data-card-id"))!;
      expect(seen.has(id)).toBe(false);
      seen.add(id);
      await page
        .getByRole("button", {
          name: language === "en" ? "Next question" : "Naslednje vprašanje",
          exact: true,
        })
        .click();
    }
    expect(seen.size).toBe(46);
    await expect(
      page.getByRole("heading", { name: "AFTER DARK?", exact: true }),
    ).not.toBeVisible();
  });
}
