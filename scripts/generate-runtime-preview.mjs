import { writeFile } from "node:fs/promises";
import {
  AnimationClip,
  Euler,
  Group,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  QuaternionKeyframeTrack,
  Scene,
  SphereGeometry,
  VectorKeyframeTrack,
} from "three";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";

// GLTFExporter uses the browser FileReader API to read the binary Blob.
globalThis.FileReader ??= class {
  async readAsArrayBuffer(blob) {
    try {
      this.result = await blob.arrayBuffer();
    } finally {
      this.onloadend?.();
    }
  }
};

const sphere = new SphereGeometry(1, 16, 12);
const scene = new Scene();
scene.name = "RuntimePreview";

function addPart(parent, name, material, position, scale, tilt = 0) {
  const part = new Mesh(sphere, material);
  part.name = name;
  part.position.set(...position);
  part.scale.set(...scale);
  part.rotation.z = tilt;
  parent.add(part);
}

function addMannequin(name, x, yaw, color, accentColor, width) {
  const figure = new Group();
  figure.name = name;
  figure.position.x = x;
  figure.rotation.y = yaw;
  scene.add(figure);

  const main = new MeshStandardMaterial({ color, roughness: 0.77 });
  const accent = new MeshStandardMaterial({ color: accentColor, roughness: 0.77 });

  addPart(figure, "Head", accent, [0, 1.585, 0], [0.105, 0.128, 0.096]);
  addPart(figure, "Neck", main, [0, 1.46, 0], [0.059, 0.076, 0.058]);
  addPart(figure, "Torso", main, [0, 1.22, 0], [0.178 * width, 0.275, 0.104]);
  addPart(figure, "Hips", main, [0, 0.96, 0], [0.153, 0.12, 0.105]);

  for (const [side, sign] of [["Left", -1], ["Right", 1]]) {
    addPart(figure, side + " Upper Arm", main, [sign * 0.19 * width, 1.218, 0], [0.055, 0.147, 0.054], sign * 0.12);
    addPart(figure, side + " Forearm", main, [sign * 0.219 * width, 1.015, 0.027], [0.043, 0.132, 0.045], sign * 0.05);
    addPart(figure, side + " Hand", accent, [sign * 0.227 * width, 0.89, 0.049], [0.039, 0.059, 0.037]);
    addPart(figure, side + " Thigh", main, [sign * 0.078, 0.746, 0], [0.074, 0.259, 0.075], sign * 0.025);
    addPart(figure, side + " Shin", main, [sign * 0.087, 0.283, 0], [0.055, 0.242, 0.057], sign * 0.015);
    addPart(figure, side + " Foot", accent, [sign * 0.094, 0.063, 0.055], [0.06, 0.063, 0.111]);
  }

  return figure;
}

const female = addMannequin("FemalePreview", -0.5, 0.18, "#CC6794", "#F5AAC9", 0.96);
const male = addMannequin("MalePreview", 0.5, -0.18, "#5788AA", "#A8CEED", 1.08);

function rotationTrack(figure, times, yawOffsets, rollOffsets) {
  const values = yawOffsets.flatMap((yawOffset, index) =>
    new Quaternion().setFromEuler(new Euler(0, figure.rotation.y + yawOffset, rollOffsets[index])).toArray(),
  );
  return new QuaternionKeyframeTrack(figure.name + ".quaternion", times, values);
}

function positionTrack(figure, times, xOffsets) {
  const values = xOffsets.flatMap((offset) => [figure.position.x + offset, 0, 0]);
  return new VectorKeyframeTrack(figure.name + ".position", times, values);
}

const idleTimes = [0, 2, 4, 6, 8];
const approachTimes = [0, 1.75, 3.5, 5.25, 7];
const animations = [
  new AnimationClip("IDLE_COUPLE_STAND_01", 8, [
    rotationTrack(female, idleTimes, [0, 0.032, 0, -0.032, 0], [0, 0.02, 0, -0.02, 0]),
    rotationTrack(male, idleTimes, [0, 0.025, 0, -0.025, 0], [0, 0.016, 0, -0.016, 0]),
  ]),
  new AnimationClip("STAND_APPROACH_FM_01", 7, [
    positionTrack(female, approachTimes, [0, 0.075, 0.18, 0.075, 0]),
    positionTrack(male, approachTimes, [0, -0.015, -0.04, -0.015, 0]),
    rotationTrack(female, approachTimes, [0, 0.14, 0.32, 0.14, 0], [0, -0.02, -0.05, -0.02, 0]),
    rotationTrack(male, approachTimes, [0, -0.1, -0.23, -0.1, 0], [0, 0.015, 0.03, 0.015, 0]),
  ]),
];

const glb = await new GLTFExporter().parseAsync(scene, { binary: true, animations });
await writeFile(new URL("../public/models/runtime-preview.glb", import.meta.url), new Uint8Array(glb));
