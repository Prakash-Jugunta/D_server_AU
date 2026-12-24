
import { useState } from "react";
import "./SilkypinGreetingCard.css";

const kittens = [
  { id: 1, name: "Mochi", emoji: "🐱", message: "Mochi sends you tiny hugs! 💗" },
  { id: 2, name: "Mimi", emoji: "🐈", message: "Mimi caught a snowflake! ❄️" },
  { id: 3, name: "Snowy", emoji: "🐱", message: "Snowy wants to play with you! 🧶" },
];

export default function SilkypinGreetingCard() {
  const [opened, setOpened] = useState(false);
  const [reaction, setReaction] = useState("");

  return (
    <div className="silky-card">

      {/* Floating decorations */}
      <div className="silky-decorations" aria-hidden="true">
        {Array.from({ length: 18 }, (_, i) => (
          <span
            key={i}
            className={`silky-floating silky-float-${i % 4}`}
            style={{
              left: `${(i * 37) % 100}%`,
              animationDelay: `${(i % 7) * 0.8}s`,
            }}
          >
            {i % 3 === 0 ? "♡" : i % 3 === 1 ? "❄" : "✧"}
          </span>
        ))}
      </div>

      {/* Heading */}
      <header className="silky-heading">
        <span className="silky-eyebrow">
          ✧ A LITTLE CHRISTMAS MEOWGIC ✧
        </span>

        <h2>A Purr-fect Christmas!</h2>

        <p>
          A magical little winter wonderland, made just for you.
        </p>

        <div className="silky-stars">✦　♡　✦　♡　✦</div>
      </header>

      {/* Christmas village */}
      <section className="silky-village">

        <div className="silky-moon">☾</div>

        <div className="silky-cloud cloud-one">☁</div>
        <div className="silky-cloud cloud-two">☁</div>

        <div className="silky-house house-one">
          <span>🏠</span>
          <small>✦</small>
        </div>

        <div className="silky-house house-two">
          <span>🏡</span>
          <small>♡</small>
        </div>

        <div className="silky-village-tree tree-left">🎄</div>
        <div className="silky-village-tree tree-right">🎄</div>

        {/* Kittens */}
        <div className="silky-kitten-family">
          {kittens.map((kitten, index) => (
            <button
              key={kitten.id}
              className={`silky-kitten kitten-${index + 1}`}
              onClick={() => setReaction(kitten.message)}
              aria-label={`Play with ${kitten.name}`}
            >
              <span className="silky-kitten-emoji">
                {kitten.emoji}
              </span>
              <span className="silky-kitten-name">
                {kitten.name}
              </span>
            </button>
          ))}
        </div>

        <div className="silky-ground">
          <span>🐾</span>
          <span>🎁</span>
          <span>❄️</span>
          <span>🧶</span>
          <span>🐾</span>
        </div>
      </section>

      {/* Interactive kitten reaction */}
      {reaction && (
        <button
          className="silky-reaction"
          onClick={() => setReaction("")}
        >
          {reaction} ✕
        </button>
      )}

      {/* Christmas letter */}
      <section className={`silky-letter-scene ${opened ? "letter-opened" : ""}`}>

        <div className="silky-envelope">

          <div className="silky-letter">
            {!opened ? (
              <div className="silky-letter-closed">
                <span className="silky-letter-heart">♡</span>

                <h3>A little letter for you!</h3>

                <p>
                  The kittens have prepared a special surprise...
                </p>

                <button onClick={() => setOpened(true)}>
                  Open your Christmas letter 💌
                </button>
              </div>
            ) : (
              <div className="silky-letter-content">
                <span className="silky-letter-holiday">
                  ✧ MERRY CHRISTMAS ✧
                </span>

                <h3>Dear silkypin,</h3>

                <p>
                  May your Christmas be filled with happiness,
                  warm moments, little surprises and countless
                  reasons to smile.
                </p>

                <p>
                  The little kitten family has a special message:
                  you deserve all the love, joy and magic this
                  season can bring!
                </p>

                <div className="silky-letter-signature">
                  With love, your little Christmas corner ♡
                </div>

                <div className="silky-letter-kittens">
                  🐱 💗 🐱
                </div>
              </div>
            )}
          </div>

          <div className="silky-envelope-front">
            ♡
          </div>

        </div>
      </section>

      <footer className="silky-footer">
        Made with love, snowflakes and tiny paws 🐾
      </footer>

    </div>
  );
}
