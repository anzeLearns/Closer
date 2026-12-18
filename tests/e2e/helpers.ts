import { expect, type Page } from "@playwright/test";
export async function selectEnglish(page: Page) {
  await page.getByRole("button", { name: "Preklopi v angleščino" }).click();
}
export async function reachGate(page: Page, language: "en" | "sl") {
  await page.goto("./");
  if (language === "en") await selectEnglish(page);
  await page.getByRole("switch").check();
  await page
    .getByRole("button", {
      name: language === "en" ? "Let’s get closer" : "Zbližajmo se",
    })
    .click();
  const seen = new Set<string>();
  let attractions = 0;
  for (let i = 0; i < 46; i++) {
    if (
      await page
        .getByRole("heading", { name: "AFTER DARK?", exact: true })
        .isVisible()
    )
      break;
    const id = (await page
      .getByTestId("question")
      .getAttribute("data-card-id"))!;
    expect(seen.has(id)).toBe(false);
    seen.add(id);
    if (id.startsWith("Q03")) attractions++;
    await page
      .getByRole("button", {
        name: language === "en" ? "Next question" : "Naslednje vprašanje",
        exact: true,
      })
      .click();
  }
  await expect(
    page.getByRole("heading", { name: "AFTER DARK?", exact: true }),
  ).toBeVisible();
  expect(seen.size).toBeGreaterThanOrEqual(15);
  expect(attractions).toBeGreaterThanOrEqual(3);
  return seen;
}
