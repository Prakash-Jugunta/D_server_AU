import { useEffect, useMemo, useRef, useState } from "react";
import { Volume2, VolumeX, X } from "lucide-react";
import { seasonal } from "../season";
import LeaderClimbScene, { CREW } from "./LeaderClimbScene";
import { ErenPortrait, LightPortrait, TanjiroPortrait } from "./LeaderAnimePortraits";
import { getLeaderAudio, unlockLeaderAudio } from "./leaderGreetingAudio";
import "./LeaderGreetingCard.css";

type Phase = "intro" | "climb" | "summit" | "pull" | "finale" | "buttons" | "character";
type AnimeId = "tanjiro" | "eren" | "light";

const ANIMES: {
  id: AnimeId;
  title: string;
  character: string;
  Portrait: typeof TanjiroPortrait;
  line: string;
}[] = [
  {
    id: "tanjiro",
    title: "Demon Slayer",
    character: "Tanjiro Kamado",
    Portrait: TanjiroPortrait,
    line: "You climbed first, then turned around for everyone else. That kindness is real strength. Keep leading this crew the way you always have — they will follow you into any dawn.",
  },
  {
    id: "eren",
    title: "Attack on Titan",
    character: "Eren Yeager",
    Portrait: ErenPortrait,
    line: "You didn't wait for someone else to open the path. You took the wall, planted the flag, and pulled your friends up after you. Keep moving forward. The Lobby is counting on its leader.",
  },
  {
    id: "light",
    title: "Death Note",
    character: "Light Yagami",
    Portrait: LightPortrait,
    line: "A founder sees three moves ahead and still leaves a seat for the people who believed first. Write the next chapter with that same clarity. Your crew already chose you.",
  },
];

const TIMING = {
  intro: 1400,
  climb: 5800,
  summit: 1400,
  pullEach: 780,
  finale: 1600,
};

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export default function LeaderGreetingCard({
  name,
  onClose,
}: {
  name: string;
  onClose: () => void;
}) {
  const reduced = useMemo(() => prefersReducedMotion(), []);
  const [phase, setPhase] = useState<Phase>(reduced ? "finale" : "intro");
  const [climbT, setClimbT] = useState(reduced ? 1 : 0);
  const [bannerUp, setBannerUp] = useState(reduced);
  const [pulled, setPulled] = useState(reduced ? CREW.length : 0);
  const [pulling, setPulling] = useState<number | null>(null);
  const [pullT, setPullT] = useState(0);
  const [muted, setMuted] = useState(false);
  const [anime, setAnime] = useState<AnimeId | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const audio = useRef(getLeaderAudio());
  const scrapeTimer = useRef<number | null>(null);
  const skippedRef = useRef(false);

  const showButtons = phase === "buttons" || phase === "character";
  const selected = ANIMES.find((item) => item.id === anime) ?? null;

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
    if (reduced) {
      const id = window.setTimeout(() => setPhase("buttons"), 1800);
      return () => window.clearTimeout(id);
    }

    let cancelled = false;
    const stopped = () => cancelled || skippedRef.current;
    const timers: number[] = [];
    const wait = (ms: number) =>
      new Promise<void>((resolve) => {
        timers.push(window.setTimeout(resolve, ms));
      });

    const run = async () => {
      await audio.current.unlock();
      if (stopped()) return;
      audio.current.startWind();

      await wait(TIMING.intro);
      if (stopped()) return;
      setPhase("climb");

      const climbStart = performance.now();
      scrapeTimer.current = window.setInterval(() => {
        audio.current.climbScrape();
      }, 420);

      await new Promise<void>((resolve) => {
        const tick = (now: number) => {
          if (stopped()) {
            resolve();
            return;
          }
          const t = Math.min(1, (now - climbStart) / TIMING.climb);
          setClimbT(t);
          if (t < 1) requestAnimationFrame(tick);
          else resolve();
        };
        requestAnimationFrame(tick);
      });
      if (scrapeTimer.current) window.clearInterval(scrapeTimer.current);
      if (stopped()) return;

      setPhase("summit");
      setBannerUp(true);
      audio.current.fanfare();
      await wait(TIMING.summit);
      if (stopped()) return;

      setPhase("pull");
      for (let i = 0; i < CREW.length; i += 1) {
        if (stopped()) return;
        setPulling(i);
        audio.current.pullWhoosh();
        const pullStart = performance.now();
        await new Promise<void>((resolve) => {
          const tick = (now: number) => {
            if (stopped()) {
              resolve();
              return;
            }
            const t = Math.min(1, (now - pullStart) / (TIMING.pullEach - 80));
            setPullT(t);
            if (t < 1) requestAnimationFrame(tick);
            else resolve();
          };
          requestAnimationFrame(tick);
        });
        setPulled(i + 1);
        setPulling(null);
        setPullT(0);
        await wait(80);
      }
      if (stopped()) return;

      setPhase("finale");
      audio.current.fanfare();
      await wait(TIMING.finale);
      if (stopped()) return;
      setPhase("buttons");
    };

    void run();
    return () => {
      cancelled = true;
      timers.forEach((id) => window.clearTimeout(id));
      if (scrapeTimer.current) window.clearInterval(scrapeTimer.current);
    };
  }, [reduced]);

  const skip = () => {
    skippedRef.current = true;
    if (scrapeTimer.current) window.clearInterval(scrapeTimer.current);
    setClimbT(1);
    setBannerUp(true);
    setPulled(CREW.length);
    setPulling(null);
    setPhase("buttons");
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
        data-leader-climb={climbT.toFixed(2)}
        data-leader-pulled={pulled}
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
          {!showButtons && (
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
            <LeaderClimbScene
              name={name}
              climbT={climbT}
              bannerUp={bannerUp}
              pulled={pulled}
              pulling={pulling}
              pullT={pullT}
              finale={phase === "finale" || reduced}
              reducedMotion={reduced}
            />
            <div className="leader-letterbox leader-letterbox-top" />
            <div className="leader-letterbox leader-letterbox-bottom" />
            {(phase === "intro" || reduced) && (
              <div className="leader-titlecard">
                <span className="leader-kicker">The Founder</span>
                <p className="leader-display-title">Leader of The Lobby</p>
                <p>{name}</p>
              </div>
            )}
            {phase === "finale" && (
              <div className="leader-finale-banner">
                <span className="leader-kicker">The Founder</span>
                <strong>Leader of The Lobby</strong>
                <span>{name} brought everyone to the top.</span>
              </div>
            )}
            {phase === "climb" && (
              <p className="leader-caption">He climbs first, so no one is left below.</p>
            )}
            {phase === "summit" && (
              <p className="leader-caption">The summit is his. The banner goes up.</p>
            )}
            {phase === "pull" && pulling !== null && (
              <p className="leader-caption">Pulling {CREW[pulling].label} to the top.</p>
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
              {ANIMES.map(({ id, title, character, Portrait }) => (
                <button
                  key={id}
                  type="button"
                  className={`leader-anime-btn anime-${id}`}
                  onClick={() => void openAnime(id)}
                >
                  <Portrait className="leader-anime-art" />
                  <strong>{character}</strong>
                  <span>{title}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {selected && (
          <div className={`leader-character anime-${selected.id}`} role="dialog" aria-labelledby="leader-character-name">
            <div className={`leader-fx fx-${selected.id}`} aria-hidden="true" />
            <selected.Portrait className="leader-character-art" />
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
