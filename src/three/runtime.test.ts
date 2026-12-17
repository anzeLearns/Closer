import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { BoxGeometry, Group, Mesh, MeshStandardMaterial, Texture } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AnimationController, CROSS_FADE_SECONDS } from "./AnimationController";
import { animationForCard, defaultAnimation } from "./modelManifest";
import type { AnimationDefinition } from "../types/game";
const previewIdle: AnimationDefinition = {
  ...defaultAnimation,
  file: "runtime-preview.glb",
  id: "IDLE_COUPLE_STAND_01",
  clip: "IDLE_COUPLE_STAND_01",
};
const previewApproach: AnimationDefinition = {
  ...previewIdle,
  id: "preview-approach",
  clip: "STAND_APPROACH_FM_01",
  durationSeconds: 7,
};
import { disposeScene, loadPack, modelUrl } from "./preload";

const previewFile = "runtime-preview.glb";

async function previewBytes(): Promise<ArrayBuffer> {
  const bytes = await readFile(resolve("public/models", previewFile));
  return Uint8Array.from(bytes).buffer;
}

async function parsePreview() {
  return new GLTFLoader().parseAsync(await previewBytes(), "");
}

afterEach(() => vi.unstubAllGlobals());

describe("temporary runtime model", () => {
  it("resolves production actions and pack idle clips independently of the test fixture", () => {
    expect(defaultAnimation.file).toBe("standing-pack.glb");
    expect(
      animationForCard({ type: "action", animationId: "STAND_APPROACH_FM_01" })
        .file,
    ).toBe("standing-pack.glb");
    expect(animationForCard({ type: "question" }, "lying").clip).toBe(
      "IDLE_COUPLE_LYING_01",
    );
  });
  it("loads both mannequin roots and the two seamless preview clips", async () => {
    const { scene, animations } = await parsePreview();

    expect(scene.children.map(({ name }) => name)).toEqual([
      "FemalePreview",
      "MalePreview",
    ]);
    expect(animations.map(({ name, duration }) => [name, duration])).toEqual([
      ["IDLE_COUPLE_STAND_01", 8],
      ["STAND_APPROACH_FM_01", 7],
    ]);

    for (const clip of animations) {
      expect(clip.tracks.length).toBeGreaterThan(0);
      for (const track of clip.tracks) {
        const valueSize = track.getValueSize();
        expect(track.times[0]).toBe(0);
        expect(track.times.at(-1)).toBe(clip.duration);
        expect(track.values.slice(0, valueSize)).toEqual(
          track.values.slice(-valueSize),
        );
      }
    }
    disposeScene(scene);
  });

  it("moves the couple, crossfades clips, and returns to idle for questions", async () => {
    const { scene, animations } = await parsePreview();
    const controller = new AnimationController(scene, animations);
    const female = scene.getObjectByName("FemalePreview")!;
    const startX = female.position.x;
    const startRotation = female.quaternion.clone();
    const idle = controller.mixer.clipAction(animations[0]);
    const approach = controller.mixer.clipAction(animations[1]);

    controller.play(previewIdle);
    controller.update(0.1);
    expect(female.quaternion.toArray()).not.toEqual(startRotation.toArray());

    const elapsedIdle = idle.time;
    controller.play(previewIdle);
    expect(idle.time).toBe(elapsedIdle);

    controller.play(previewApproach);
    controller.update(CROSS_FADE_SECONDS / 4);
    controller.update(CROSS_FADE_SECONDS / 4);
    expect(idle.getEffectiveWeight()).toBeCloseTo(0.5);
    expect(approach.getEffectiveWeight()).toBeCloseTo(0.5);

    for (let frame = 0; frame < 10; frame++) controller.update(0.1);
    expect(idle.getEffectiveWeight()).toBe(0);
    expect(approach.getEffectiveWeight()).toBe(1);
    expect(female.position.x).toBeGreaterThan(startX);

    controller.play(previewIdle);
    for (let frame = 0; frame < 4; frame++) controller.update(0.1);
    expect(idle.getEffectiveWeight()).toBe(1);
    expect(approach.getEffectiveWeight()).toBe(0);
    expect(female.position.x).toBeCloseTo(startX);

    controller.dispose();
    expect(controller.mixer.existingAction(animations[0])).toBeNull();
    expect(controller.mixer.existingAction(animations[1])).toBeNull();
    disposeScene(scene);
  });

  it("reports a missing animation clip", () => {
    const controller = new AnimationController(new Group(), []);
    expect(() => controller.play(previewIdle)).toThrow(
      "Missing animation clip: IDLE_COUPLE_STAND_01",
    );
    controller.dispose();
  });

  it("preserves the current pose and weights when returning to idle mid-fade", async () => {
    const { scene, animations } = await parsePreview();
    const controller = new AnimationController(scene, animations);
    const female = scene.getObjectByName("FemalePreview")!;
    const startX = female.position.x;
    const idle = controller.mixer.clipAction(animations[0]);
    const approach = controller.mixer.clipAction(animations[1]);

    controller.play(previewIdle);
    controller.update(0.1);
    controller.play(previewApproach);
    controller.update(0.1);
    const blendedPosition = female.position.clone();
    const blendedOrientation = female.quaternion.clone();
    const idleWeight = idle.getEffectiveWeight();
    const approachWeight = approach.getEffectiveWeight();
    expect(approachWeight).toBeGreaterThan(0);
    expect(approachWeight).toBeLessThan(1);
    expect(blendedPosition.x).toBeGreaterThan(startX);

    controller.play(previewIdle);

    expect(idle.getEffectiveWeight()).toBeCloseTo(idleWeight);
    expect(approach.getEffectiveWeight()).toBeCloseTo(approachWeight);
    expect(female.position.distanceTo(blendedPosition)).toBeCloseTo(0, 7);
    expect(female.quaternion.angleTo(blendedOrientation)).toBeCloseTo(0, 5);

    for (let frame = 0; frame < 4; frame++) controller.update(0.1);
    expect(idle.getEffectiveWeight()).toBe(1);
    expect(approach.getEffectiveWeight()).toBe(0);
    expect(female.position.x).toBeCloseTo(startX);

    controller.dispose();
    disposeScene(scene);
  });

  it("settles on the current clip when reduced motion is enabled mid-fade", async () => {
    const { scene, animations } = await parsePreview();
    const controller = new AnimationController(scene, animations);
    const idle = controller.mixer.clipAction(animations[0]);
    const approach = controller.mixer.clipAction(animations[1]);
    const action = previewApproach;

    controller.play(previewIdle);
    controller.play(action);
    controller.update(0.1);
    expect(approach.getEffectiveWeight()).toBeGreaterThan(0);
    expect(approach.getEffectiveWeight()).toBeLessThan(1);
    const actionTime = approach.time;

    controller.play(action, true);

    expect(idle.getEffectiveWeight()).toBe(0);
    expect(approach.getEffectiveWeight()).toBe(1);
    expect(approach.time).toBe(actionTime);
    controller.update(0.1);
    expect(idle.getEffectiveWeight()).toBe(0);
    expect(approach.getEffectiveWeight()).toBe(1);

    controller.dispose();
    disposeScene(scene);
  });

  it("disposes each shared scene resource once", () => {
    const texture = new Texture();
    const material = new MeshStandardMaterial({ map: texture });
    const accent = new MeshStandardMaterial({ map: texture });
    const geometry = new BoxGeometry();
    const scene = new Group().add(
      new Mesh(geometry, material),
      new Mesh(geometry, [material, accent]),
    );
    const disposal = [texture, material, accent, geometry].map((resource) =>
      vi.spyOn(resource, "dispose"),
    );

    disposeScene(scene);

    for (const dispose of disposal) expect(dispose).toHaveBeenCalledOnce();
  });
});

describe("model loading", () => {
  it("fetches and parses a GLB from the configured Vite base path", async () => {
    expect(modelUrl(previewFile)).toBe(
      `${import.meta.env.BASE_URL}models/${previewFile}`,
    );
    const fetch = vi.fn().mockResolvedValue(new Response(await previewBytes()));
    vi.stubGlobal("fetch", fetch);
    const { signal } = new AbortController();

    const { scene, animations } = await loadPack(previewFile, signal);

    expect(fetch).toHaveBeenCalledOnce();
    expect(fetch).toHaveBeenCalledWith(modelUrl(previewFile), { signal });
    expect(animations).toHaveLength(2);
    disposeScene(scene);
  });

  it("reports the HTTP status when the asset request fails", async () => {
    const response = new Response(null, { status: 404 });
    const readBody = vi.spyOn(response, "arrayBuffer");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response));

    await expect(
      loadPack(previewFile, new AbortController().signal),
    ).rejects.toThrow("Model request failed (404)");
    expect(readBody).not.toHaveBeenCalled();
  });

  it("stops loading if the signal aborts while the response body is read", async () => {
    const controller = new AbortController();
    const response = new Response();
    vi.spyOn(response, "arrayBuffer").mockImplementation(async () => {
      controller.abort();
      return new ArrayBuffer(0);
    });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response));

    await expect(
      loadPack(previewFile, controller.signal),
    ).rejects.toMatchObject({
      name: "AbortError",
    });
  });
});
