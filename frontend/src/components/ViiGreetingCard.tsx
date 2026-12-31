import { seasonal } from "../season";

import { useState } from "react";
import "./ViiGreetingCard.css";

const bracelets = ["V", "I", "I", "♡", "13", "★"];

export default function ViiGreetingCard() {
  const [opened, setOpened] = useState(false);
  const [reaction, setReaction] = useState("");

  return (
    <div className="vii-card">

      {/* Floating sparkles */}
      <div className="vii-sparkles" aria-hidden="true">
        {Array.from({ length: 22 }, (_, i) => (
          <span
            key={i}
            style={{
              left: `${(i * 37) % 100}%`,
              animationDelay: `${(i % 8) * 0.7}s`,
            }}
          >
            {i % 3 === 0 ? "✦" : i % 3 === 1 ? "♡" : "✨"}
          </span>
        ))}
      </div>

      {/* Header */}
      <header className="vii-header">
        <span>{seasonal("✧ A LITTLE CHRISTMAS MAGIC ✧")}</span>
        <h2>{seasonal("A Christmas in Your Era")}</h2>
        <p>A little sparkle, a little magic, and lots of love.</p>
      </header>

      {/* Winter stage */}
      <section className="vii-stage">

        <div className="vii-moon">☾</div>
        <div className="vii-star star-one">✦</div>
        <div className="vii-star star-two">✧</div>
        <div className="vii-star star-three">★</div>

        {/* Decorative Taylor-inspired illustration */}
        <div className="vii-portrait">
          <div className="vii-portrait-frame">
            <div className="vii-portrait-art">
              <div className="vii-hair">〰</div>
              <div className="vii-face">
                <span className="vii-eyes">•　•</span>
                <span className="vii-smile">⌣</span>
              </div>
              <div className="vii-outfit">✦</div>
            </div>
            <span className="vii-portrait-label">
              THE SWIFTIE CORNER
            </span>
          </div>
        </div>

        <div className="vii-stage-decor">
          <span>{seasonal("🎄")}</span>
          <span>🎁</span>
          <span>🕯️</span>
        </div>

        <div className="vii-stage-ground">
          {seasonal("✧ ❄ ✧ ❄ ✧")}
        </div>
      </section>

      {/* Friendship bracelets */}
      <section className="vii-bracelet-section">
        <span className="vii-small-heading">
          A LITTLE FRIENDSHIP BRACELET
        </span>

        <div className="vii-bracelets">
          {bracelets.map((letter, index) => (
            <button
              key={index}
              className="vii-bead"
              onClick={() =>
                setReaction(
                  letter === "13"
                    ? "A little lucky number! ✨"
                    : `A little ${letter} magic! 💜`
                )
              }
            >
              {letter}
            </button>
          ))}
        </div>
      </section>

      {reaction && (
        <button
          className="vii-reaction"
          onClick={() => setReaction("")}
        >
          {reaction} ✕
        </button>
      )}

      {/* Christmas gift and letter */}
      <section className={`vii-gift ${opened ? "vii-opened" : ""}`}>
        {!opened ? (
          <>
            <div className="vii-gift-icon">🎁</div>
            <h3>A surprise for you, vii!</h3>
            <p>{seasonal("Your Christmas surprise is waiting...")}</p>

            <button onClick={() => setOpened(true)}>
              {seasonal("Reveal your Christmas magic ✨")}
            </button>
          </>
        ) : (
          <div className="vii-letter">
            <span>{seasonal("✧ MERRY CHRISTMAS ✧")}</span>
            <h3>Dear vii,</h3>

            <p>
              {seasonal("May your Christmas sparkle with happiness,")}
              beautiful memories and unexpected little joys.
            </p>

            <p>
              Keep shining in your own era. May every new
              chapter bring you something wonderful!
            </p>

            <div className="vii-signature">
              With love, your community 💜
            </div>

            <div className="vii-letter-decoration">
              {seasonal("✨ ♡ 🎄 ♡ ✨")}
            </div>
          </div>
        )}
      </section>

      <footer className="vii-footer">
        {seasonal("Made with starlight, friendship and Christmas magic 💜")}
      </footer>

    </div>
  );
}
