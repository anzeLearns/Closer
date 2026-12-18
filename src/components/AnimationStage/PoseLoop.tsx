import { useEffect, useRef, useState } from "react";

const motionQuery = "(prefers-reduced-motion: reduce)";

export function PoseLoop({
  media,
  onReady,
  onFailure,
}: {
  media: string;
  onReady: () => void;
  onFailure: () => void;
}) {
  const poster = `${media}.webp`;
  const video = useRef<HTMLVideoElement>(null);
  const [reducedMotion, setReducedMotion] = useState(
    () => window.matchMedia(motionQuery).matches,
  );
  const [playbackFailed, setPlaybackFailed] = useState(false);
  const still = reducedMotion || playbackFailed;

  useEffect(() => {
    const preference = window.matchMedia(motionQuery);
    const change = () => setReducedMotion(preference.matches);
    preference.addEventListener("change", change);
    return () => preference.removeEventListener("change", change);
  }, []);

  useEffect(() => {
    const player = video.current;
    if (!player || still) return;
    let active = true;
    function syncPlayback() {
      if (!player) return;
      if (document.hidden) {
        player.pause();
        return;
      }
      // Some mobile browsers block autoplay even for muted inline media.
      player.play().catch((error: DOMException) => {
        if (active && !document.hidden && error.name !== "AbortError")
          setPlaybackFailed(true);
      });
    }
    syncPlayback();
    document.addEventListener("visibilitychange", syncPlayback);
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", syncPlayback);
      player.pause();
    };
  }, [still]);

  if (still)
    return (
      <img
        className="pose-loop"
        src={poster}
        alt=""
        onLoad={onReady}
        onError={onFailure}
      />
    );

  return (
    <video
      ref={video}
      className="pose-loop"
      aria-hidden="true"
      src={`${media}.mp4`}
      poster={poster}
      autoPlay
      muted
      loop
      playsInline
      onPlaying={onReady}
      onError={() => setPlaybackFailed(true)}
    />
  );
}
