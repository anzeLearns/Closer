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
  await expect(video).toHaveAttribute("src", "/Closer/media/closer-seated-kiss.mp4");
  await expect(stage).toHaveAttribute("data-render-state", "ready");
  await expect(stage.locator("canvas")).toHaveCount(0);
  expect(requests.some(url => url.endsWith(".glb"))).toBe(false);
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

test("a standing action loads its own video and poster on demand", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", r => {
    if (/\.(mp4|glb|webp)$/.test(r.url())) requests.push(r.url());
  });
  await enterDark(page);
  expect(requests.every(url => url.includes("closer-seated."))).toBe(true);
  await restoreCard(page, "A0601");
  const stage = page.getByTestId("animation-stage");
  const video = stage.locator("video");
  await expect(video).toHaveAttribute("src", "/Closer/media/closer-approach.mp4");
  await expect(video).toHaveAttribute("poster", "/Closer/media/closer-approach.webp");
  await expect(stage).toHaveAttribute("data-render-state", "ready");
  expect(await video.evaluate(v => (v as HTMLVideoElement).duration)).toBeGreaterThanOrEqual(10);
  expect(requests.every(url => /closer-(seated|approach)\./.test(url))).toBe(true);
});

test("missing video and poster keeps localized silhouettes and controls usable", async ({
  page,
}) => {
  await page.route("**/media/closer-approach.*", (route) =>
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
test("blocked autoplay falls back to the poster without stopping the game", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLMediaElement.prototype.play = () =>
      Promise.reject(new DOMException("Autoplay blocked", "NotAllowedError"));
  });
  await enterDark(page);
  await restoreCard(page, "A0602");
  const stage = page.getByTestId("animation-stage");
  await expect(stage.locator("img")).toHaveAttribute("src", "/Closer/media/closer-hug.webp");
  await expect(stage).toHaveAttribute("data-render-state", "ready");
  await page.getByRole("button", { name: "Next question", exact: true }).click();
  await expect(page.getByTestId("question")).toBeVisible();
});

test("reduced motion presents the right still without requesting video", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", r => {
    if (r.url().endsWith(".mp4")) requests.push(r.url());
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await enterDark(page);
  const stage = page.getByTestId("animation-stage");
  await expect(stage.locator("img.pose-loop")).toBeVisible();
  await restoreCard(page, "A0601");
  await expect(stage.locator("img")).toHaveAttribute("src", "/Closer/media/closer-approach.webp");
  await expect(stage).toHaveAttribute("data-render-state", "ready");
  expect(requests).toEqual([]);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(stage.locator("video")).toBeVisible();
});

test("video actions and controls work without WebGL", async ({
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
    "ready",
  );
  await expect(page.locator("video.pose-loop")).toBeVisible();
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
  const video = stage.locator("video");
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", {
      configurable: true,
      get: () => true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await video.screenshot();
  const paused = await video.screenshot();
  expect((await video.screenshot()).equals(paused)).toBe(true);
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", {
      configurable: true,
      get: () => false,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect
    .poll(async () => !(await video.screenshot()).equals(paused))
    .toBe(true);
});
