import { test, expect, type Page } from "@playwright/test";
import { reachGate } from "./helpers";
async function enterDark(page: Page) {
  await reachGate(page, "en");
  await acceptDark(page);
}
async function acceptDark(page: Page) {
  await page.getByRole("button", { name: "I’M IN", exact: true }).click();
  const portrait = page.getByRole("button", {
    name: "Continue portrait",
    exact: true,
  });
  if (await portrait.isVisible()) await portrait.click();
  // Isolate WebGL pixels from the surrounding theme/layout CSS transitions.
  await page.addStyleTag({
    content:
      "*,*::before,*::after { transition:none!important; animation:none!important; }",
  });
}
test("standing pack loads on acceptance and animates on a transparent capped-DPR canvas", async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const models: string[] = [];
  page.on("request", (r) => {
    if (r.url().endsWith(".glb")) models.push(r.url());
  });
  await reachGate(page, "en");
  expect(models).toEqual([]);
  await acceptDark(page);
  const stage = page.getByTestId("animation-stage");
  await expect(stage).toHaveAttribute("data-render-state", "ready");
  expect(models.map((url) => new URL(url).pathname.split("/").at(-1))).toEqual([
    "standing-pack.glb",
  ]);
  const canvas = stage.locator("canvas");
  await expect(canvas).toBeVisible();
  const settings = await canvas.evaluate((element) => {
    const canvas = element as HTMLCanvasElement;
    const gl = canvas.getContext("webgl2")!;
    return {
      alpha: gl.getContextAttributes()!.alpha,
      dpr: canvas.width / canvas.clientWidth,
      transparent: gl.getParameter(gl.COLOR_CLEAR_VALUE)[3],
    };
  });
  expect(settings.alpha).toBe(true);
  expect(settings.transparent).toBe(0);
  expect(settings.dpr).toBeLessThanOrEqual(1.76);
  const first = await canvas.screenshot();
  await expect
    .poll(async () => !(await canvas.screenshot()).equals(first))
    .toBe(true);
  await page.screenshot({
    path: `test-results/${testInfo.project.name}-runtime.png`,
    animations: "disabled",
  });
  const requests = models.length;
  await page
    .getByRole("button", { name: "Next question", exact: true })
    .click();
  await expect(stage).toHaveAttribute("data-render-state", "ready");
  expect(models.length).toBe(requests);
  expect(errors).toEqual([]);
});
test("failed GLB keeps localized silhouettes and controls usable", async ({
  page,
}) => {
  await page.route("**/models/*.glb", (route) =>
    route.fulfill({ status: 404, body: "missing" }),
  );
  await enterDark(page);
  const stage = page.getByTestId("animation-stage");
  await expect(stage).toHaveAttribute("data-render-state", "fallback");
  await expect(stage.locator(".connection-art")).toBeVisible();
  await expect(stage).toContainText("Stay close. Keep the conversation going.");
  await page.getByRole("button", { name: "Switch to Slovenian" }).click();
  await expect(stage).toContainText("Ostanita blizu. Naj pogovor teče naprej.");
  await page
    .getByRole("button", { name: "Naslednje vprašanje", exact: true })
    .click();
  await expect(page.getByTestId("question")).toBeVisible();
  await page
    .getByRole("button", { name: "Izhod iz After Dark", exact: true })
    .click();
  await expect(stage).not.toBeVisible();
});
test("lost WebGL context safely falls back without stopping the game", async ({
  page,
}) => {
  await enterDark(page);
  const stage = page.getByTestId("animation-stage");
  await expect(stage).toHaveAttribute("data-render-state", "ready");
  await stage
    .locator("canvas")
    .evaluate((canvas) =>
      canvas.dispatchEvent(new Event("webglcontextlost", { cancelable: true })),
    );
  await expect(stage).toHaveAttribute("data-render-state", "fallback");
  await page
    .getByRole("button", { name: "Next question", exact: true })
    .click();
  await expect(page.getByTestId("question")).toBeVisible();
});
test("reduced motion presents a stable rendered pose", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await enterDark(page);
  const stage = page.getByTestId("animation-stage");
  await expect(stage).toHaveAttribute("data-render-state", "ready");
  const canvas = stage.locator("canvas");
  // Flush layout frames before comparing two compositor captures.
  await canvas.screenshot();
  const first = await canvas.screenshot();
  expect((await canvas.screenshot()).equals(first)).toBe(true);
});

test("unavailable WebGL preserves the silhouette and question controls", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      type: string,
      ...args: unknown[]
    ) {
      if (
        type === "webgl" ||
        type === "webgl2" ||
        type === "experimental-webgl"
      )
        return null;
      return Reflect.apply(original, this, [type, ...args]);
    } as typeof original;
  });
  await enterDark(page);
  await expect(page.getByTestId("animation-stage")).toHaveAttribute(
    "data-render-state",
    "fallback",
  );
  await expect(page.locator(".connection-art")).toBeVisible();
  await page
    .getByRole("button", { name: "Next question", exact: true })
    .click();
  await expect(page.getByTestId("question")).toBeVisible();
});
test("hidden documents pause the loop and resume on visibility", async ({
  page,
}) => {
  await enterDark(page);
  const stage = page.getByTestId("animation-stage");
  await expect(stage).toHaveAttribute("data-render-state", "ready");
  const canvas = stage.locator("canvas");
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", {
      configurable: true,
      get: () => true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await canvas.screenshot();
  const paused = await canvas.screenshot();
  expect((await canvas.screenshot()).equals(paused)).toBe(true);
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", {
      configurable: true,
      get: () => false,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect
    .poll(async () => !(await canvas.screenshot()).equals(paused))
    .toBe(true);
});
