import { test, expect, type Page } from "@playwright/test";
import { reachGate } from "./helpers";
import { SESSION_STORAGE_KEY } from "../../src/engine/session";

async function restoreCard(page: Page, cardId: string) {
  await page.evaluate(({ key, id }) => {
    const saved = JSON.parse(localStorage.getItem(key)!);
    saved.state.currentCardId = id;
    saved.state.seenCardIds.push(id);
    localStorage.setItem(key, JSON.stringify(saved));
  }, { key: SESSION_STORAGE_KEY, id: cardId });
  await page.reload();
  await expect(page.getByTestId("question")).toHaveAttribute("data-card-id", cardId);
}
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
test("the floor loop stays mounted across questions and also plays for A0613", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", r => {
    if (/\.(mp4|glb|webp)$/.test(r.url())) requests.push(r.url());
  });
  await reachGate(page, "en");
  expect(requests).toEqual([]);
  await acceptDark(page);
  const stage = page.getByTestId("animation-stage");
  await expect(stage).toHaveAttribute("data-render-state", "ready");
  const video = stage.locator("video");
  await expect(video).toHaveAttribute("src", "/Closer/media/closer-seated.mp4");
  await expect.poll(() => video.evaluate(el => (el as HTMLVideoElement).currentTime)).toBeGreaterThan(0);
  expect(await video.evaluate(el => {
    const player = el as HTMLVideoElement;
    return player.muted && player.loop && player.playsInline;
  })).toBe(true);
  expect(await video.evaluate(el => getComputedStyle(el).objectFit)).toBe("contain");
  const original = await video.elementHandle();
  await page.getByRole("button", { name: "Next question", exact: true }).click();
  expect(await original!.evaluate(el => el.isConnected)).toBe(true);
  await restoreCard(page, "A0613");
  await expect(stage).toHaveAttribute("data-render-state", "ready");
  await expect(video).toBeVisible();
  expect(requests.some(url => url.endsWith(".glb"))).toBe(false);
  await restoreCard(page, "A0609");
  await expect(stage.locator("canvas")).toBeVisible();
  await expect(stage).toHaveAttribute("data-render-state", "ready");
  expect(requests.some(url => url.endsWith("seated-pack.glb"))).toBe(true);
});

test("a missing video leaves the seated poster and controls usable", async ({ page }) => {
  await page.route("**/media/*.mp4", route => route.abort());
  await enterDark(page);
  const stage = page.getByTestId("animation-stage");
  await expect(stage.locator("img")).toHaveAttribute("src", "/Closer/media/closer-seated.webp");
  await expect(stage).toHaveAttribute("data-render-state", "ready");
  await page.getByRole("button", { name: "Next question", exact: true }).click();
  await expect(page.getByTestId("question")).toBeVisible();
});

test("a standing action animates on a transparent capped-DPR canvas", async ({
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
  await restoreCard(page, "A0601");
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
  await restoreCard(page, "A0601");
  const stage = page.getByTestId("animation-stage");
  await expect(stage).toHaveAttribute("data-render-state", "fallback");
  await expect(stage.locator(".connection-art")).toBeVisible();
  await expect(stage).toHaveAccessibleName("A little closer. Just the two of you.");
  await page.getByRole("button", { name: "Switch to Slovenian" }).click();
  await expect(stage).toHaveAccessibleName("Še malo bližje. Samo vidva.");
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
  await restoreCard(page, "A0601");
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
  await expect(stage.locator("img.seated-loop")).toBeVisible();
  await expect(stage.locator("video")).toHaveCount(0);
  await restoreCard(page, "A0601");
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
  await restoreCard(page, "A0601");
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
  const canvas = stage.locator("video");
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
