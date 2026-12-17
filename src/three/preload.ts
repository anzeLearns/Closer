import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { Material, Mesh, Texture, type Object3D } from "three";

// No eager preloading or global cache: only the mounted After Dark stage calls this.
export function modelUrl(file: string): string {
  return `${import.meta.env.BASE_URL}models/${file}`;
}
export function disposeScene(root: Object3D): void {
  const geometries = new Set<Mesh["geometry"]>();
  const materials = new Set<Material>();
  const textures = new Set<Texture>();
  root.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    geometries.add(object.geometry);
    for (const material of Array.isArray(object.material)
      ? object.material
      : [object.material])
      materials.add(material);
  });
  for (const material of materials) {
    for (const value of Object.values(material))
      if (value instanceof Texture) textures.add(value);
    material.dispose();
  }
  for (const geometry of geometries) geometry.dispose();
  for (const texture of textures) {
    texture.dispose();
    const image = texture.source?.data;
    if (typeof ImageBitmap !== "undefined" && image instanceof ImageBitmap)
      image.close();
  }
}
export async function loadPack(
  file: string,
  signal: AbortSignal,
): Promise<GLTF> {
  const url = modelUrl(file);
  const response = await fetch(url, { signal });
  if (!response.ok)
    throw new Error(`Model request failed (${response.status})`);
  const data = await response.arrayBuffer();
  signal.throwIfAborted();
  // The runtime uses self-contained GLBs; external resources remain base-path aware.
  const gltf = await new GLTFLoader().parseAsync(
    data,
    url.slice(0, url.lastIndexOf("/") + 1),
  );
  if (signal.aborted) {
    disposeScene(gltf.scene);
    signal.throwIfAborted();
  }
  return gltf;
}
