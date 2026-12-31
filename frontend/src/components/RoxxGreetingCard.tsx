import { seasonal } from "../season";

import { useState } from "react";
import {
  Play,
  Pause,
  Film,
  Scissors,
  Sparkles,
  Gift,
  Crown,
  Volume2,
} from "lucide-react";

import "./RoxxGreetingCard.css";

function RoxxGreetingCard() {
  const [isPlaying, setIsPlaying] = useState(true);
  const [giftOpened, setGiftOpened] = useState(false);
  const [activeTool, setActiveTool] = useState("CUT");

  const tools = ["CUT", "TRIM", "FX", "COLOR"];

  return (
    <div className="roxx-card">

      {/* Background effects */}
      <div className="roxx-background">
        {Array.from({ length: 24 }, (_, i) => (
          <span
            key={i}
            className="roxx-particle"
            style={{
              left: `${(i * 37) % 100}%`,
              animationDelay: `${(i * 0.6) % 8}s`,
              animationDuration: `${7 + (i % 6)}s`,
            }}
          />
        ))}
      </div>

      {/* Header */}
      <header className="roxx-header">
        <div className="roxx-brand">
          <div className="roxx-brand-icon">
            <Film size={20} />
          </div>
          <div>
            <span className="roxx-brand-name">ROXX STUDIO</span>
            <span className="roxx-brand-subtitle">
              CREATIVE DEPARTMENT
            </span>
          </div>
        </div>

        <div className="roxx-status">
          <span className="roxx-status-dot" />
          {seasonal("CHRISTMAS SPECIAL")}
        </div>
      </header>

      {/* Main title */}
      <section className="roxx-intro">
        <span className="roxx-eyebrow">
          {seasonal("✦ A SPECIAL CHRISTMAS PRODUCTION ✦")}
        </span>

        <h1>
          THE ART
          <br />
          OF <span>CREATION.</span>
        </h1>

        <p>
          Every frame tells a story.
          Every cut creates a masterpiece.
        </p>
      </section>

      {/* Editing workstation */}
      <section className="roxx-workstation">

        <div className="roxx-screen-top">
          <span>
            <span className="roxx-live-dot" />
            PREVIEW WINDOW
          </span>
          <span>PROJECT_25_FINAL.mp4</span>
        </div>

        {/* Preview */}
        <div className="roxx-preview">

          <div className="roxx-preview-grid" />

          <div className="roxx-preview-glow" />

          <div className="roxx-preview-content">
            <span className="roxx-preview-small">
              ROXX PRESENTS
            </span>

            <h2>
              {seasonal("WINTER")}
              <br />
              <span>REMASTERED</span>
            </h2>

            <div className="roxx-preview-line" />

            <p>{seasonal("THE CHRISTMAS EDITION")}</p>
          </div>

          <div className="roxx-preview-corner top-left">REC</div>
          <div className="roxx-preview-corner bottom-right">
            4K · 60 FPS
          </div>

          <div className="roxx-preview-snow">
            {seasonal("❄　✦　❄　✧　❄")}
          </div>
        </div>

        {/* Playback controls */}
        <div className="roxx-playback">
          <button
            className="roxx-play-button"
            onClick={() => setIsPlaying(!isPlaying)}
            aria-label={isPlaying ? "Pause preview" : "Play preview"}
          >
            {isPlaying ? <Pause size={17} /> : <Play size={17} />}
          </button>

          <div className="roxx-playback-track">
            <div
              className={`roxx-playback-progress ${
                isPlaying ? "playing" : ""
              }`}
            />
          </div>

          <Volume2 size={17} />
          <span>00:24 / 01:30</span>
        </div>

        {/* Editing timeline */}
        <div className="roxx-timeline">

          <div className="roxx-timeline-heading">
            <span>EDITING TIMELINE</span>
            <span>24 FPS</span>
          </div>

          <div className="roxx-ruler">
            {["00:00", "00:05", "00:10", "00:15", "00:20", "00:25"].map(
              (time) => (
                <span key={time}>{time}</span>
              )
            )}
          </div>

          <div className="roxx-track">
            <span className="roxx-track-label">V1</span>
            <div className="roxx-clip roxx-clip-one">
              <Film size={13} />
              {seasonal("WINTER_SCENE")}
            </div>
            <div className="roxx-clip roxx-clip-two">
              <Sparkles size={13} />
              EFFECTS
            </div>
          </div>

          <div className="roxx-track">
            <span className="roxx-track-label">V2</span>
            <div className="roxx-clip roxx-clip-three">
              COLOR_GRADE
            </div>
            <div className="roxx-clip roxx-clip-four">
              TRANSITION
            </div>
          </div>

          <div className="roxx-track">
            <span className="roxx-track-label">A1</span>
            <div className="roxx-audio-clip">
              {seasonal("♫ CHRISTMAS_SOUNDTRACK")}
            </div>
          </div>

          <div className={`roxx-timeline-playhead ${
            isPlaying ? "playhead-moving" : ""
          }`} />
        </div>

        {/* Editing tools */}
        <div className="roxx-tools">
          <div className="roxx-tools-heading">
            YOUR TOOLKIT
          </div>

          <div className="roxx-tool-buttons">
            {tools.map((tool) => (
              <button
                key={tool}
                className={activeTool === tool ? "active" : ""}
                onClick={() => setActiveTool(tool)}
              >
                {tool === "CUT" && <Scissors size={15} />}
                {tool === "TRIM" && <Film size={15} />}
                {tool === "FX" && <Sparkles size={15} />}
                {tool === "COLOR" && <span className="roxx-color-icon" />}
                {tool}
              </button>
            ))}
          </div>

          <p className="roxx-tool-feedback">
            {activeTool === "CUT" && "Precision cuts. Perfect timing."}
            {activeTool === "TRIM" && "Keep only the best moments."}
            {activeTool === "FX" && "Add a little cinematic magic."}
            {activeTool === "COLOR" && "Give every frame its own mood."}
          </p>
        </div>
      </section>

      {/* Chess easter egg */}
      <div className="roxx-chess-detail">
        <Crown size={19} />
        <span>MASTER YOUR CRAFT. MAKE YOUR MOVE.</span>
        <span className="roxx-chess-piece">♟</span>
      </div>

      {/* Christmas message */}
      <section className="roxx-message">
        <div className="roxx-message-decoration">
          ✦ ✧ ✦
        </div>

        <span className="roxx-message-eyebrow">
          A MESSAGE JUST FOR YOU
        </span>

        <h2>
          {seasonal("Merry Christmas,")}
          <br />
          <span>Roxx!</span>
        </h2>

        <p>
          May your cuts be perfect, your transitions seamless,
          and every frame tell a story.
        </p>

        <p>
          Keep creating, keep experimenting, and make every
          moment your masterpiece. Here's to a new year full
          of creativity, inspiration and unforgettable edits!
        </p>

        <div className="roxx-signature">
          MADE WITH ♥ BY YOUR COMMUNITY
        </div>
      </section>

      {/* Mystery gift */}
      <section className="roxx-gift-section">
        {!giftOpened ? (
          <>
            <div className="roxx-gift-icon">
              <Gift size={34} />
            </div>

            <h3>ONE LAST SURPRISE</h3>

            <p>
              Every great project deserves a special ending.
            </p>

            <button
              className="roxx-gift-button"
              onClick={() => setGiftOpened(true)}
            >
              Reveal your surprise <Sparkles size={16} />
            </button>
          </>
        ) : (
          <div className="roxx-gift-revealed">
            <Sparkles size={30} />

            <h3>PROJECT COMPLETED!</h3>

            <p>
              +100 CREATIVE XP
            </p>

            <span>
              Your next masterpiece is waiting to be created. 🎬
            </span>
          </div>
        )}
      </section>

      <footer className="roxx-footer">
        <span>END OF TIMELINE</span>
        <span>{seasonal("🎄 MADE WITH LOVE")}</span>
      </footer>

    </div>
  );
}

export default RoxxGreetingCard;
