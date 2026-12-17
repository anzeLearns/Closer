import { useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { SRGBColorSpace, type Object3D } from "three";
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
    try {
      controller.current?.play(animation, reducedMotion);
      invalidate();
    } catch {
      onFailure();
    }
  }, [animation, reducedMotion, invalidate, onFailure]);
  useFrame((_, delta) => {
    if (!reducedMotion) controller.current?.update(delta);
    if (!rendered.current) {
      rendered.current = true;
      onReady();
    }
  });
  return <primitive object={gltf.scene as Object3D} dispose={null} />;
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
