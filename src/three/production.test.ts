import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import {
  AnimationMixer,
  Mesh,
  SkinnedMesh,
  type BufferAttribute,
  type InterleavedBufferAttribute,
} from "three";
import { describe, expect, it } from "vitest";
import { modelManifest } from "./modelManifest";
import { disposeScene } from "./preload";

interface Node {
  name?: string;
  mesh?: number;
  skin?: number;
  children?: number[];
}
interface Document {
  nodes: Node[];
  skins: Array<{ joints: number[] }>;
  meshes: Array<{
    primitives: Array<{
      indices?: number;
      attributes: { POSITION: number };
      material?: number;
    }>;
  }>;
  accessors: Array<{ count: number }>;
  cameras?: unknown[];
  animations: Array<{ name: string }>;
}
const bones = [
  "Root",
  "Hips",
  "Spine",
  "Spine1",
  "Chest",
  "Neck",
  "Head",
  ...["L", "R"].flatMap((side) =>
    [
      "Clavicle",
      "UpperArm",
      "LowerArm",
      "Hand",
      "UpperLeg",
      "LowerLeg",
      "Foot",
      "Toe",
    ].map((name) => `${name}.${side}`),
  ),
];
// Blender/glTF suffixes repeated node names; compare the underlying rig conventions.
const boneName = (name: string) =>
  name.replace(/(?:\.\d{3}|_\d+)$/, "").replace(/[.]/g, "");
async function readPack(pack: string) {
  const bytes = Uint8Array.from(
    await readFile(resolve("public/models", `${pack}-pack.glb`)),
  );
  const view = new DataView(bytes.buffer);
  expect(view.getUint32(0, true)).toBe(0x46546c67);
  expect(view.getUint32(4, true)).toBe(2);
  expect(view.getUint32(8, true)).toBe(bytes.length);
  const document = JSON.parse(
    new TextDecoder()
      .decode(bytes.slice(20, 20 + view.getUint32(12, true)))
      .trim(),
  ) as Document;
  return { bytes, document };
}

describe("Blender production packs", () => {
  it("ships exactly three small binary packs with all 23 named clips", async () => {
    let total = 0;
    expect(modelManifest).toHaveLength(23);
    expect(new Set(modelManifest.map((entry) => entry.id)).size).toBe(23);
    for (const pack of ["standing", "seated", "lying"]) {
      const { bytes, document } = await readPack(pack);
      total += bytes.length;
      expect(bytes.length).toBeLessThan(8_000_000);
      expect(document.animations.map((clip) => clip.name).sort()).toEqual(
        modelManifest
          .filter((entry) => entry.pack === pack)
          .map((entry) => entry.clip)
          .sort(),
      );
      expect(document.cameras ?? []).toHaveLength(0);
    }
    expect(total).toBeLessThan(20_000_000);
  });

  for (const pack of ["standing", "seated", "lying"]) {
    it(`${pack}: exports matching deform rigs, skinned characters and geometry/material budgets`, async () => {
      const { document } = await readPack(pack);
      expect(document.skins.length).toBe(2);
      const parents = new Map<number, number>();
      document.nodes.forEach((node, index) =>
        node.children?.forEach((child) => parents.set(child, index)),
      );
      const hierarchies = document.skins.map((skin) => {
        const names = skin.joints.map((index) =>
          boneName(document.nodes[index].name ?? ""),
        );
        expect(new Set(names)).toEqual(new Set(bones.map(boneName)));
        return skin.joints
          .map((index) => {
            const parent = parents.get(index);
            return `${boneName(document.nodes[index].name ?? "")}:${parent !== undefined && skin.joints.includes(parent) ? boneName(document.nodes[parent].name ?? "") : "-"}`;
          })
          .sort();
      });
      expect(hierarchies[0]).toEqual(hierarchies[1]);
      document.skins.forEach((_, skinIndex) => {
        const nodes = document.nodes.filter(
          (node) => node.skin === skinIndex && node.mesh !== undefined,
        );
        expect(nodes.length).toBeGreaterThan(0);
        let triangles = 0;
        const materials = new Set<number>();
        for (const node of nodes)
          for (const primitive of document.meshes[node.mesh!].primitives) {
            triangles +=
              document.accessors[
                primitive.indices ?? primitive.attributes.POSITION
              ].count / 3;
            if (primitive.material !== undefined)
              materials.add(primitive.material);
          }
        expect(triangles).toBeLessThanOrEqual(25_000);
        expect(materials.size).toBeLessThanOrEqual(2);
      });
      for (const node of document.nodes.filter(
        (node) => node.name?.startsWith("PROP_") && node.mesh !== undefined,
      )) {
        const triangles = document.meshes[node.mesh!].primitives.reduce(
          (sum, p) =>
            sum +
            document.accessors[p.indices ?? p.attributes.POSITION].count / 3,
          0,
        );
        expect(triangles).toBeLessThanOrEqual(5_000);
      }
    });

    it(`${pack}: every real clip binds, moves the skinned rig and closes its loop`, async () => {
      const { bytes } = await readPack(pack);
      const { scene, animations } = await new GLTFLoader().parseAsync(
        bytes.buffer,
        "",
      );
      const skinned: SkinnedMesh[] = [];
      scene.traverse((node) => {
        if (node instanceof Mesh) {
          for (const attribute of Object.values(
            node.geometry.attributes,
          ) as Array<BufferAttribute | InterleavedBufferAttribute>) {
            let finite = true;
            for (let index = 0; index < attribute.count; index++)
              for (
                let component = 0;
                component < attribute.itemSize;
                component++
              )
                finite &&= Number.isFinite(
                  attribute.getComponent(index, component),
                );
            expect(finite).toBe(true);
          }
        }
        if (node instanceof SkinnedMesh) skinned.push(node);
      });
      expect(skinned.length).toBeGreaterThanOrEqual(2);
      const mixer = new AnimationMixer(scene);
      for (const clip of animations) {
        const definition = modelManifest.find(
          (entry) => entry.clip === clip.name,
        )!;
        expect(clip.duration).toBeCloseTo(definition.durationSeconds, 1);
        expect(clip.tracks.length).toBeGreaterThan(0);
        for (const track of clip.tracks) {
          const size = track.getValueSize();
          const first = Array.from(track.values.slice(0, size));
          const last = Array.from(track.values.slice(-size));
          // Quaternion q and -q describe the same rotation.
          const sign =
            track.name.endsWith("quaternion") &&
            first.reduce((sum, v, i) => sum + v * last[i], 0) < 0
              ? -1
              : 1;
          first.forEach((v, i) => expect(v).toBeCloseTo(last[i] * sign, 4));
        }
        mixer.stopAllAction();
        const action = mixer.clipAction(clip).play();
        const snapshots: number[][] = [];
        for (const time of [0, clip.duration * 0.25, clip.duration * 0.5]) {
          mixer.setTime(time);
          scene.updateMatrixWorld(true);
          snapshots.push(
            skinned.flatMap((mesh) =>
              mesh.skeleton.bones.flatMap((bone) => bone.matrixWorld.toArray()),
            ),
          );
        }
        expect(snapshots.every((sample) => sample.every(Number.isFinite))).toBe(
          true,
        );
        expect(
          snapshots.some((sample) =>
            sample.some(
              (value, index) => Math.abs(value - snapshots[0][index]) > 1e-5,
            ),
          ),
        ).toBe(true);
        action.stop();
      }
      mixer.stopAllAction();
      mixer.uncacheRoot(scene);
      disposeScene(scene);
    });
  }
});
