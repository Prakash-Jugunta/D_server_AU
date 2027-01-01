import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Volume2, VolumeX, X } from "lucide-react";
import treeVideo from "../assets/jk/jk-tree.mp4";
import treePoster from "../assets/jk/jk-tree-poster.jpg";
import { CREW_BRANCHES } from "./jkTreeData";
import { getJkAudio, unlockJkAudio } from "./jkGreetingAudio";
import { JkPixelTreeStage } from "./JkPixelTreeStage";
import "./JkHeartGreetingCard.css";

type Phase = "cinematic" | "poster" | "tree";

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function crewCountAt(time: number) {
  if (time < 5.4) return 0;
  if (time >= 11.2) return CREW_BRANCHES.length;
  return Math.min(CREW_BRANCHES.length, Math.floor((time - 5.4) / 0.95) + 1);
}

export default function JkHeartGreetingCard({
  name,
  avatarUrl = null,
  onClose,
}: {
  name: string;
  avatarUrl?: string | null;
  onClose: () => void;
}) {
  const reduced = useMemo(() => prefersReducedMotion(), []);
  const [phase, setPhase] = useState<Phase>(reduced ? "poster" : "cinematic");
  const [time, setTime] = useState(0);
  const [muted, setMuted] = useState(false);
  const [needsPlay, setNeedsPlay] = useState(false);

  const closeRef = useRef<HTMLButtonElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const audio = useRef(getJkAudio());
  const finishedRef = useRef(false);

  const crewShown = crewCountAt(time);
  const showCaption = !reduced && phase === "cinematic" && time >= 0.4 && time < 5.2;
  const showTitle = reduced || phase === "poster" || (phase === "cinematic" && time >= 11.8);

  const finishCinematic = (immediate = false) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const video = videoRef.current;
    if (video) {
      video.pause();
    }
    if (immediate) {
      setPhase("tree");
      return;
    }
    setPhase("poster");
    window.setTimeout(() => setPhase("tree"), reduced ? 1800 : 1200);
  };

  const playVideo = async () => {
    const video = videoRef.current;
    if (!video || reduced) return;
    video.muted = true;
    try {
      await video.play();
      setNeedsPlay(false);
      await audio.current.unlock();
      audio.current.startScore();
    } catch {
      setNeedsPlay(true);
    }
  };

  useLayoutEffect(() => {
    if (reduced) return;
    void playVideo();
  }, [reduced]);

  useEffect(() => {
    audio.current = getJkAudio();
    closeRef.current?.focus();
    unlockJkAudio();
    return () => {
      audio.current.stop();
    };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    if (phase !== "cinematic") return;
    let frame = 0;
    const tick = () => {
      const video = videoRef.current;
      if (video) {
        setTime(video.currentTime);
        audio.current.syncTo(video.currentTime);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [phase]);

  const toggleMute = async () => {
    await audio.current.unlock();
    const next = !muted;
    setMuted(next);
    audio.current.setMuted(next);
  };

  return (
    <div className="jk-heart-overlay" onClick={onClose}>
      <div
        className="jk-heart-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="jk-heart-title"
        data-jk-phase={phase}
        data-jk-time={time.toFixed(2)}
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="jk-heart-title" className="jk-sr-only">
          The Water of The Lobby, {name}
        </h2>

        <div className="jk-toolbar">
          <button
            type="button"
            className="jk-icon-btn"
            onClick={() => void toggleMute()}
            aria-label={muted ? "Unmute greeting sounds" : "Mute greeting sounds"}
            aria-pressed={muted}
          >
            {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>

          {phase === "cinematic" && (
            <button
              type="button"
              className="jk-skip-btn"
              onClick={() => finishCinematic(true)}
            >
              Skip
            </button>
          )}

          <button
            ref={closeRef}
            type="button"
            className="jk-icon-btn"
            onClick={onClose}
            aria-label="Close greeting"
          >
            <X size={18} />
          </button>
        </div>

        {phase !== "tree" && (
          <div className={`jk-cinematic phase-${phase}`}>
            {phase === "cinematic" ? (
              <video
                ref={videoRef}
                className="jk-video"
                src={treeVideo}
                poster={treePoster}
                playsInline
                muted
                preload="auto"
                onEnded={() => finishCinematic(false)}
              />
            ) : (
              <img
                className="jk-video"
                src={treePoster}
                alt="The Lobby pixel-art tree glowing under New Year fireworks"
              />
            )}

            <div className="jk-vignette" aria-hidden="true" />

            {showCaption && (
              <p className="jk-caption">
                Every tree needs someone who keeps it alive.
              </p>
            )}

            {crewShown > 0 && time < 11.8 && phase === "cinematic" && (
              <ol className="jk-crew-pills" aria-label="Branches lighting up">
                {CREW_BRANCHES.slice(0, crewShown).map((member) => (
                  <li key={member.id} style={{ borderColor: member.color, color: member.color }}>
                    {member.name}
                  </li>
                ))}
              </ol>
            )}

            {showTitle && (
              <div className="jk-titlecard">
                <span className="jk-kicker">The Water of The Lobby</span>
                <p className="jk-display-title">{name}</p>
                <p className="jk-title-line">
                  we&apos;re the branches — you&apos;re the reason we bloom
                </p>
              </div>
            )}

            {needsPlay && (
              <button
                type="button"
                className="jk-action-btn"
                onClick={() => void playVideo()}
              >
                Play Greeting
              </button>
            )}

            {reduced && phase === "poster" && (
              <button
                type="button"
                className="jk-action-btn"
                onClick={() => setPhase("tree")}
              >
                Water the tree
              </button>
            )}
          </div>
        )}

        {phase === "tree" && (
          <JkPixelTreeStage
            avatarUrl={avatarUrl}
            reducedMotion={reduced}
            onWaterTap={(step) => {
              void audio.current.unlock();
              audio.current.waterDrip(step);
            }}
            onBranchBloom={(index) => audio.current.branchBloom(index)}
            onFullBloom={() => audio.current.fullBloom()}
          />
        )}
      </div>
    </div>
  );
}
