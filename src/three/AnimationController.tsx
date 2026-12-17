import {
  AnimationMixer,
  LoopOnce,
  LoopRepeat,
  type AnimationAction,
  type AnimationClip,
  type Object3D,
} from "three";
import type { AnimationDefinition } from "../types/game";

export const CROSS_FADE_SECONDS = 0.3;
// One mixer owns the complete two-character root, keeping contacts synchronized.
export class AnimationController {
  readonly mixer: AnimationMixer;
  private current: AnimationAction | null = null;
  private actions = new Set<AnimationAction>();
  private transition: {
    elapsed: number;
    from: Map<AnimationAction, number>;
  } | null = null;
  constructor(
    private root: Object3D,
    private clips: readonly AnimationClip[],
  ) {
    this.mixer = new AnimationMixer(root);
  }
  play(definition: AnimationDefinition, reducedMotion = false): void {
    const clip = this.clips.find((item) => item.name === definition.clip);
    if (!clip) throw new Error(`Missing animation clip: ${definition.clip}`);
    const next = this.mixer.clipAction(clip);
    if (next === this.current && !reducedMotion) return;
    const previous = this.current;
    const from = new Map(
      [...this.actions].map((action) => [action, action.getEffectiveWeight()]),
    );
    const continuing = this.actions.has(next) && next.isRunning();
    if (!continuing) next.reset();
    next.setEffectiveTimeScale(1);
    next.setLoop(
      definition.loop ? LoopRepeat : LoopOnce,
      definition.loop ? Infinity : 1,
    );
    next.clampWhenFinished = !definition.loop;
    next.play();
    this.actions.add(next);
    if (!from.has(next)) from.set(next, 0);
    this.current = next;
    if (previous && !reducedMotion) {
      // Preserve current blend weights on interrupted transitions to avoid a pose snap.
      for (const [action, weight] of from) action.setEffectiveWeight(weight);
      this.transition = { elapsed: 0, from };
    } else {
      this.transition = null;
      for (const action of this.actions) {
        action.setEffectiveWeight(action === next ? 1 : 0);
        if (action !== next) action.stop();
      }
    }
    this.mixer.update(0);
  }
  update(delta: number): void {
    const step = Math.min(delta, 0.1);
    if (this.transition) {
      this.transition.elapsed += step;
      const progress = Math.min(
        this.transition.elapsed / CROSS_FADE_SECONDS,
        1,
      );
      for (const [action, weight] of this.transition.from) {
        action.setEffectiveWeight(
          weight + ((action === this.current ? 1 : 0) - weight) * progress,
        );
      }
      if (progress === 1) {
        for (const action of this.actions)
          if (action !== this.current) action.stop();
        this.transition = null;
      }
    }
    this.mixer.update(step);
  }
  dispose(): void {
    this.mixer.stopAllAction();
    this.mixer.uncacheRoot(this.root);
    this.current = null;
    this.transition = null;
    this.actions.clear();
  }
}
