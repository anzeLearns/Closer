import { useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  SRGBColorSpace,
  PerspectiveCamera,
  Vector3,
  type Object3D,
} from "three";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import type { AnimationDefinition } from "../types/game";
import { AnimationController } from "./AnimationController";
import { disposeScene, loadPack } from "./preload";

interface SceneProps {
  animation: AnimationDefinition;
  onReady: () => void;
  onFailure: () => void;
}
function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(
    () => window.matchMedia(query).matches,
  );
  useEffect(() => {
    const media = window.matchMedia(query);
    const change = () => setMatches(media.matches);
    media.addEventListener("change", change);
    return () => media.removeEventListener("change", change);
  }, [query]);
  return matches;
}
function usePageVisible() {
  const [visible, setVisible] = useState(() => !document.hidden);
  useEffect(() => {
    const change = () => setVisible(!document.hidden);
    document.addEventListener("visibilitychange", change);
    return () => document.removeEventListener("visibilitychange", change);
  }, []);
  return visible;
}
function AnimatedPack({
  gltf,
  animation,
  reducedMotion,
  onReady,
  onFailure,
}: SceneProps & { gltf: GLTF; reducedMotion: boolean }) {
  const controller = useRef<AnimationController | null>(null);
  const rendered = useRef(false);
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    const playback = new AnimationController(gltf.scene, gltf.animations);
    controller.current = playback;
    return () => {
      playback.dispose();
      controller.current = null;
    };
  }, [gltf]);
  useEffect(() => {
    // All props share a pack; display only the furniture named by the active clip.
    gltf.scene.traverse((node) => {
      const name = node.name.toUpperCase();
      if (name.startsWith("PROP_CHAIR") || name.startsWith("CHAIR_BACK"))
        node.visible = animation.prop === "chair";
      else if (name.startsWith("PROP_COUCH") || name.startsWith("COUCH_BACK"))
        node.visible = animation.prop === "couch-edge";
      else if (name.startsWith("PROP_BED"))
        node.visible = animation.prop === "bed-edge";
      else if (name.startsWith("PROP_WALL"))
        node.visible = animation.prop === "wall";
    });
    try {
      controller.current?.play(animation, reducedMotion);
      invalidate();
    } catch {
      onFailure();
    }
  }, [animation, reducedMotion, invalidate, onFailure, gltf]);
  useFrame((_, delta) => {
    if (!reducedMotion) controller.current?.update(delta);
    if (!rendered.current) {
      rendered.current = true;
      onReady();
    }
  });
  return <primitive object={gltf.scene as Object3D} dispose={null} />;
}
// Fixed, pack-aware viewpoints. Resize changes distance only to avoid cropping on phones.
function PackCamera({ animation }: { animation: AnimationDefinition }) {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    if (!(camera instanceof PerspectiveCamera)) return;
    const aspect = size.width / Math.max(size.height, 1);
    const target = new Vector3(
      0,
      animation.pack === "standing"
        ? 0.9
        : animation.pack === "seated"
          ? 0.8
          : 0.45,
      0,
    );
    const direction =
      animation.pack === "lying"
        ? new Vector3(0, 0.72, 0.7).normalize()
        : animation.pack === "seated"
          ? new Vector3(2.4, 1, 4.6).normalize()
          : new Vector3(0, 0.08, 1).normalize();
    const halfWidth = animation.pack === "standing" ? 1.3 : 1.2;
    const halfHeight =
      animation.pack === "standing"
        ? 1.1
        : animation.pack === "lying"
          ? 1.15
          : 0.9;
    const margin =
      animation.cameraPreset === "wide"
        ? 1.15
        : animation.cameraPreset === "medium"
          ? 1.08
          : 1.02;
    const tangent = Math.tan((camera.fov * Math.PI) / 360);
    const distance =
      Math.max(halfHeight / tangent, halfWidth / (tangent * aspect)) * margin +
      0.65;
    camera.position.copy(target).addScaledVector(direction, distance);
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    invalidate();
  }, [
    animation.pack,
    animation.cameraPreset,
    camera,
    size.width,
    size.height,
    invalidate,
  ]);
  return null;
}
function ContextGuard({ onFailure }: { onFailure: () => void }) {
  const gl = useThree((state) => state.gl);
  useEffect(() => {
    const lost = (event: Event) => {
      event.preventDefault();
      onFailure();
    };
    gl.domElement.addEventListener("webglcontextlost", lost);
    return () => gl.domElement.removeEventListener("webglcontextlost", lost);
  }, [gl, onFailure]);
  return null;
}
export default function CoupleScene({
  animation,
  onReady,
  onFailure,
}: SceneProps) {
  const [gltf, setGltf] = useState<GLTF | null>(null);
  const visible = usePageVisible();
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  useEffect(() => {
    const abort = new AbortController();
    let loaded: GLTF | undefined;
    loadPack(animation.file, abort.signal)
      .then((result) => {
        loaded = result;
        setGltf(result);
      })
      .catch(() => {
        if (!abort.signal.aborted) onFailure();
      });
    return () => {
      abort.abort();
      if (loaded) disposeScene(loaded.scene);
    };
  }, [animation.file, onFailure]);
  return (
    <Canvas
      gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
      dpr={[1, 1.75]}
      frameloop={!visible ? "never" : reducedMotion ? "demand" : "always"}
      camera={{ position: [0, 1.05, 4.7], fov: 34, near: 0.1, far: 30 }}
      onCreated={({ gl, camera }) => {
        gl.outputColorSpace = SRGBColorSpace;
        gl.setClearColor(0x000000, 0);
        camera.lookAt(0, 0.9, 0);
      }}
      aria-hidden="true"
    >
      <PackCamera animation={animation} />
      <ContextGuard onFailure={onFailure} />
      <hemisphereLight args={["#fff2f8", "#30213c", 2.4]} />
      <directionalLight position={[2, 4, 3]} intensity={3} />
      {gltf && (
        <AnimatedPack
          key={animation.file}
          gltf={gltf}
          animation={animation}
          reducedMotion={reducedMotion}
          onReady={onReady}
          onFailure={onFailure}
        />
      )}
    </Canvas>
  );
}
