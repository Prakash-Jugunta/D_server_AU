import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX, X } from "lucide-react";
import { seasonal } from "../season";
import kanaoPortrait from "../assets/leader/kanao.jpg";
import mikasaPortrait from "../assets/leader/mikasa.jpg";
import misaPortrait from "../assets/leader/misa.jpg";
import { AnimePortraitStage, type PortraitCard } from "./AnimePortraitStage";
import { getLeaderAudio, unlockLeaderAudio } from "./leaderGreetingAudio";
import "./LeaderGreetingCard.css";

const HEROINES: PortraitCard[] = [
  {
    id: "kanao",
    title: "Demon Slayer",
    character: "Kanao Tsuyuri",
    portrait: kanaoPortrait,
    line: "You do not have to wait for a coin to tell you what matters. Follow the quiet voice in your heart. The people who love you will meet you there, and you will not have to walk alone.",
  },
  {
    id: "mikasa",
    title: "Attack on Titan",
    character: "Mikasa Ackerman",
    portrait: mikasaPortrait,
    line: "Protect the people you love, and let them stand beside you too. A scarf is only cloth until someone wraps it around you and means it. You are that warmth for this lobby.",
  },
  {
    id: "misa",
    title: "Death Note",
    character: "Misa Amane",
    portrait: misaPortrait,
    line: "Love with your whole heart — the bright kind, the loyal kind, the kind that stays. And just between us? Prakash is very lucky. Make sure he remembers to say it.",
  },
];

export default function QueenGreetingCard({
  name,
  onClose,
}: {
  name: string;
  onClose: () => void;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const audio = useRef(getLeaderAudio());

  useEffect(() => {
    audio.current = getLeaderAudio();
    closeRef.current?.focus();
    unlockLeaderAudio();
    void audio.current.unlock().then(() => audio.current.chime());
    return () => {
      audio.current.stop();
    };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (selectedId) {
        setSelectedId(null);
        return;
      }
      onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [selectedId, onClose]);

  const toggleMute = async () => {
    await audio.current.unlock();
    const next = !muted;
    setMuted(next);
    audio.current.setMuted(next);
  };

  const openHeroine = async (id: string) => {
    await audio.current.unlock();
    setSelectedId(id);
    if (id === "kanao") audio.current.kanao();
    if (id === "mikasa") audio.current.mikasa();
    if (id === "misa") audio.current.misa();
  };

  return (
    <div className="leader-overlay" onClick={onClose}>
      <div
        className="leader-modal queen-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="queen-title"
        data-queen-phase={selectedId ? "character" : "cards"}
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="queen-title" className="leader-sr-only">
          A greeting for {name}
        </h2>
        <div className="queen-ambience" aria-hidden="true">
          {Array.from({ length: 14 }, (_, i) => (
            <span key={i} className={`queen-petal petal-${i % 4}`} style={{ left: `${6 + i * 7}%`, animationDelay: `${i * 0.45}s` }} />
          ))}
        </div>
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

        <AnimePortraitStage
          eyebrow="The Heart of the Lobby"
          headline={`${seasonal("Merry Christmas")}, ${name}`}
          copy="You stand beside the one who built this place, and the lobby is warmer because you are here. Three heroines have a gentle word for you."
          cards={HEROINES}
          selectedId={selectedId}
          onSelect={(id) => void openHeroine(id)}
          onBack={() => setSelectedId(null)}
          backLabel="Back to the greetings"
          renderFx={(id) => (
            <>
              {id === "kanao" && (
                <>
                  <span className="fx-butterfly fly-a" />
                  <span className="fx-butterfly fly-b" />
                  <span className="fx-butterfly fly-c" />
                </>
              )}
              {id === "mikasa" && <span className="fx-scarf" />}
              {id === "misa" && (
                <>
                  <span className="fx-heart heart-a" />
                  <span className="fx-heart heart-b" />
                  <span className="fx-heart heart-c" />
                </>
              )}
            </>
          )}
        />
      </div>
    </div>
  );
}
