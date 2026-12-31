import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Volume2, VolumeX, X } from "lucide-react";
import { seasonal } from "../season";
import climbVideo from "../assets/leader/leader-climb.mp4";
import climbPoster from "../assets/leader/leader-climb-poster.jpg";
import tanjiroPortrait from "../assets/leader/tanjiro.jpg";
import erenPortrait from "../assets/leader/eren.jpg";
import lightPortrait from "../assets/leader/light.jpg";
import { getLeaderAudio, unlockLeaderAudio } from "./leaderGreetingAudio";
import "./LeaderGreetingCard.css";

type Phase = "cinematic" | "poster" | "buttons" | "character";
type AnimeId = "tanjiro" | "eren" | "light";

const CREW = ["silkypin", "tree", "vii", "roxx", "ru", "jk"] as const;

const ANIMES: {
  id: AnimeId;
  title: string;
  character: string;
  portrait: string;
  line: string;
}[] = [
  {
    id: "tanjiro",
    title: "Demon Slayer",
    character: "Tanjiro Kamado",
    portrait: tanjiroPortrait,
    line: "You climbed first, then turned around for everyone else. That kindness is real strength. Keep leading this crew the way you always have — they will follow you into any dawn.",
  },
  {
    id: "eren",
    title: "Attack on Titan",
    character: "Eren Yeager",
    portrait: erenPortrait,
    line: "You didn't wait for someone else to open the path. You took the wall, planted the flag, and pulled your friends up after you. Keep moving forward. The Lobby is counting on its leader.",
  },
  {
    id: "light",
    title: "Death Note",
    character: "Light Yagami",
    portrait: lightPortrait,
    line: "A founder sees three moves ahead and still leaves a seat for the people who believed first. Write the next chapter with that same clarity. Your crew already chose you.",
  },
];

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function crewCountAt(time: number) {
  if (time < 10.5) return 0;
  if (time >= 16.5) return CREW.length;
  return Math.min(CREW.length, Math.floor((time - 10.5) / 1) + 1);
}

export default function LeaderGreetingCard({
  name,
  onClose,
}: {
  name: string;
  onClose: () => void;
}) {
  const reduced = useMemo(() => prefersReducedMotion(), []);
  const [phase, setPhase] = useState<Phase>(reduced ? "poster" : "cinematic");
  const [time, setTime] = useState(0);
  const [muted, setMuted] = useState(false);
  const [anime, setAnime] = useState<AnimeId | null>(null);
  const [needsPlay, setNeedsPlay] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const audio = useRef(getLeaderAudio());
  const finishedRef = useRef(false);

  const showButtons = phase === "buttons" || phase === "character";
  const selected = ANIMES.find((item) => item.id === anime) ?? null;
  const crewShown = crewCountAt(time);
  const showCaption = !reduced && phase === "cinematic" && time >= 0.5 && time < 9.2;
  const showTitle = reduced || phase === "poster" || (phase === "cinematic" && time >= 17.5);

  const finishCinematic = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const video = videoRef.current;
    if (video) {
      video.pause();
    }
    setPhase("poster");
    window.setTimeout(() => setPhase("buttons"), reduced ? 2200 : 900);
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
    audio.current = getLeaderAudio();
    closeRef.current?.focus();
    unlockLeaderAudio();
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (anime) {
        setAnime(null);
        setPhase("buttons");
        return;
      }
      onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      audio.current.stop();
    };
  }, [anime, onClose]);

  useEffect(() => {
    if (!reduced) return;
    const id = window.setTimeout(() => setPhase("buttons"), 2800);
    return () => window.clearTimeout(id);
  }, [reduced]);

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

  const skip = () => {
    finishCinematic();
  };

  const toggleMute = async () => {
    await audio.current.unlock();
    const next = !muted;
    setMuted(next);
    audio.current.setMuted(next);
  };

  const openAnime = async (id: AnimeId) => {
    await audio.current.unlock();
    setAnime(id);
    setPhase("character");
    if (id === "tanjiro") audio.current.tanjiro();
    if (id === "eren") audio.current.eren();
    if (id === "light") audio.current.light();
  };

  const backToButtons = () => {
    setAnime(null);
    setPhase("buttons");
  };

  return (
    <div className="leader-overlay" onClick={onClose}>
      <div
        className="leader-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="leader-title"
        data-leader-phase={phase}
        data-leader-time={time.toFixed(2)}
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="leader-title" className="leader-sr-only">
          Leader of The Lobby, {name}
        </h2>
        <div className="leader-toolbar">
          <button
            type="button"
            className="leader-icon-btn"
            onClick={() => void toggleMute()}
            aria-label={muted ? "Unmute greeting sounds" : "Mute greeting sounds"}
            aria-pressed={muted}
          >
            {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>
          {!showButtons && phase === "cinematic" && (
            <button type="button" className="leader-skip" onClick={skip}>
              Skip
            </button>
          )}
          <button
            ref={closeRef}
            type="button"
            className="leader-icon-btn"
            onClick={onClose}
            aria-label="Close greeting"
          >
            <X size={18} />
          </button>
        </div>

        {!showButtons && (
          <div className={`leader-cinematic phase-${phase}`}>
            {phase === "cinematic" ? (
              <video
                ref={videoRef}
                className="leader-video"
                src={climbVideo}
                poster={climbPoster}
                playsInline
                muted
                preload="auto"
                onEnded={finishCinematic}
              />
            ) : (
              <img className="leader-video" src={climbPoster} alt="The founder and crew standing on the summit at sunrise" />
            )}
            <div className="leader-vignette" aria-hidden="true" />

            {showCaption && (
              <p className="leader-caption">He climbs first, so no one is left below.</p>
            )}

            {crewShown > 0 && time < 17.5 && phase === "cinematic" && (
              <ol className="leader-crew" aria-label="Crew pulled to the summit">
                {CREW.slice(0, crewShown).map((member) => (
                  <li key={member}>{member}</li>
                ))}
              </ol>
            )}

            {showTitle && (
              <div className="leader-titlecard">
                <span className="leader-kicker">The Founder</span>
                <p className="leader-display-title">Leader of The Lobby</p>
                <p className="leader-title-name">{name}</p>
                <p className="leader-title-line">brought every one of us to the top</p>
              </div>
            )}

            {needsPlay && (
              <button type="button" className="leader-play" onClick={() => void playVideo()}>
                Play the climb
              </button>
            )}

            {reduced && phase === "poster" && (
              <button type="button" className="leader-play" onClick={() => setPhase("buttons")}>
                Continue
              </button>
            )}
          </div>
        )}

        {showButtons && !selected && (
          <div className="leader-after">
            <span className="leader-kicker">The Founder</span>
            <p className="leader-display-title">{seasonal("Merry Christmas")}, {name}</p>
            <p className="leader-after-copy">
              You built this lobby, climbed first, and brought everyone with you.
              Three allies from the stories you love have a word for their leader.
            </p>
            <div className="leader-anime-grid">
              {ANIMES.map(({ id, title, character, portrait }) => (
                <button
                  key={id}
                  type="button"
                  className={`leader-anime-btn anime-${id}`}
                  onClick={() => void openAnime(id)}
                >
                  <img className="leader-anime-art" src={portrait} alt="" />
                  <strong>{character}</strong>
                  <span>{title}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {selected && (
          <div className={`leader-character anime-${selected.id}`} role="dialog" aria-labelledby="leader-character-name">
            <div className={`leader-fx fx-${selected.id}`} aria-hidden="true">
              {selected.id === "tanjiro" && <span className="fx-ripple" />}
              {selected.id === "eren" && <span className="fx-dash" />}
              {selected.id === "light" && (
                <>
                  <span className="fx-page page-a" />
                  <span className="fx-page page-b" />
                  <span className="fx-page page-c" />
                </>
              )}
            </div>
            <img
              className="leader-character-art"
              src={selected.portrait}
              alt={`Portrait of ${selected.character}`}
            />
            <div className="leader-speech">
              <h3 id="leader-character-name">{selected.character}</h3>
              <p>{selected.line}</p>
            </div>
            <button type="button" className="leader-back" onClick={backToButtons}>
              Back to the crew's greetings
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
