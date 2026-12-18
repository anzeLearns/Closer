import { expect, test } from "@playwright/test";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { build } from "vite";
import { modelManifest } from "../../src/three/modelManifest";

test.describe("Blender animation packs", () => {
  test.describe.configure({ mode: "default", timeout: 120_000 });
  test.skip(
    ({ isMobile }) => !isMobile,
    "Use the phone viewport for the clip suite",
  );

  let fixtureScript: string;

  test.beforeAll(async ({ baseURL }) => {
    const result = await build({
      configFile: false,
      base: new URL(baseURL!).pathname,
      plugins: [react()],
      define: { "process.env.NODE_ENV": JSON.stringify("production") },
      logLevel: "error",
      build: {
        write: false,
        lib: {
          entry: fileURLToPath(
            new URL("./animation-fixture.tsx", import.meta.url),
          ),
          name: "CloserAnimationFixture",
          formats: ["iife"],
        },
      },
    });
    const bundle = Array.isArray(result) ? result[0] : result;
    if (!bundle || !("output" in bundle))
      throw new Error("Expected one browser fixture bundle");
    const entry = bundle.output.find(
      (file) => file.type === "chunk" && file.isEntry,
    );
    if (entry?.type !== "chunk") throw new Error("Missing browser fixture entry");
    fixtureScript = entry.code;
  });

  const packs = [
    { pack: "standing", count: 11 },
    { pack: "seated", count: 8 },
    { pack: "lying", count: 4 },
  ] as const;

  for (const { pack, count } of packs) {
    test(`every ${pack} clip renders both characters and animates`, async ({
      baseURL,
      page,
    }) => {
      const entries = modelManifest.filter(
        (animation) => animation.pack === pack,
      );
      expect(entries).toHaveLength(count);
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));

      // Serve the fixture on the site origin so the normal GLB requests use its real base path.
      const fixtureUrl = new URL("__animation-test.html", baseURL!);
      await page.route(fixtureUrl.href, (route) =>
        route.fulfill({
          contentType: "text/html",
          body: `<!doctype html>
            <meta name="viewport" content="width=device-width, initial-scale=1">
            <style>
              body { margin: 0; background: #100a12; color: white; }
              .stage-visual { position: relative; width: 100%; height: 300px; }
              .stage-canvas { position: absolute; inset: 0; }
            </style>
            <div id="root"></div>`,
        }),
      );
      await page.goto(fixtureUrl.href);
      await page.addScriptTag({ content: fixtureScript });
      expect(errors).toEqual([]);
      const clipPicker = page.getByLabel("Clip");
      await expect(clipPicker).toBeVisible();
      if (pack === "standing")
        await page.getByRole("button", { name: "English" }).click();

      const stage = page.getByTestId("animation-stage");
      const canvas = stage.locator("canvas");
      for (const animation of entries) {
        await test.step(animation.clip, async () => {
          if (animation.clip === "IDLE_COUPLE_FLOOR_LOTUS_01") {
            await clipPicker.selectOption(animation.clip);
            await expect(stage).toHaveAttribute("data-render-state", "ready");
            await expect(stage.locator(".seated-loop")).toBeVisible();
            await expect(canvas).toHaveCount(0);
            return;
          }
          const packUrl = new URL(`models/${pack}-pack.glb`, baseURL!);
          const [response] = await Promise.all([
            page.waitForResponse((response) => response.url() === packUrl.href, {
              timeout: 10_000,
            }),
            clipPicker.selectOption(animation.clip),
          ]);
          expect(response.ok()).toBe(true);
          await expect(stage).toHaveAttribute("data-render-state", "ready");
          await expect(stage).toHaveAttribute(
            "aria-label",
            pack === "standing"
              ? "A little closer. Just the two of you."
              : "Še malo bližje. Samo vidva.",
          );
          const firstFrame = await canvas.screenshot({ scale: "css" });
          const colours = await page.evaluate(async (png) => {
            const bitmap = await createImageBitmap(
              await (await fetch(`data:image/png;base64,${png}`)).blob(),
            );
            const pixels = new OffscreenCanvas(bitmap.width, bitmap.height);
            const ctx = pixels.getContext("2d")!;
            ctx.drawImage(bitmap, 0, 0);
            bitmap.close();
            const { data } = ctx.getImageData(0, 0, pixels.width, pixels.height);
            const counts = { pink: 0, blue: 0 };
            for (let i = 0; i < data.length; i += 4) {
              const red = data[i];
              const green = data[i + 1];
              const blue = data[i + 2];
              if (red > 100 && red > green + 25 && red > blue + 15) counts.pink++;
              if (blue > 100 && blue > red + 25 && blue > green + 15) counts.blue++;
            }
            return counts;
          }, firstFrame.toString("base64"));
          expect(colours.pink).toBeGreaterThan(50);
          expect(colours.blue).toBeGreaterThan(50);
          await expect
            .poll(
              async () =>
                !(await canvas.screenshot({ scale: "css" })).equals(firstFrame),
            )
            .toBe(true);
        });
      }
      expect(errors).toEqual([]);
    });
  }
});
