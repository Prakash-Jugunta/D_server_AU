
import { useState } from "react";
import "./TreeGreetingCard.css";

const dogs = [
  { id: 1, name: "Buddy", emoji: "🐶", message: "Buddy wants to play fetch! 🦴" },
  { id: 2, name: "Cookie", emoji: "🐕", message: "Cookie wishes you Merry Christmas! 🎄" },
  { id: 3, name: "Max", emoji: "🐩", message: "Max found a Christmas bone! 🦴" },
];

export default function TreeGreetingCard() {
  const [opened, setOpened] = useState(false);
  const [reaction, setReaction] = useState("");

  return (
    <div className="tree-card">

      {/* Snowfall */}
      <div className="tree-snow" aria-hidden="true">
        {Array.from({ length: 30 }, (_, i) => (
          <span
            key={i}
            style={{
              left: `${(i * 37) % 100}%`,
              animationDelay: `${(i % 8) * 0.7}s`,
            }}
          >
            ❄
          </span>
        ))}
      </div>

      {/* Heading */}
      <header className="tree-header">
        <span>🎮 CHRISTMAS ADVENTURE 🎮</span>
        <h2>Welcome to the Winter Forest!</h2>
        <p>A little Christmas quest awaits you...</p>
      </header>

      {/* Forest */}
      <div className="tree-forest">
        <span className="forest-tree tree-one">🎄</span>
        <span className="forest-tree tree-two">🌲</span>
        <span className="forest-tree tree-three">🎄</span>

        <div className="tree-game-badges">
          <span>⭐ +100 XP</span>
          <span>🎁 SPECIAL GIFT</span>
        </div>

        {/* Dogs */}
        <div className="tree-dogs">
          {dogs.map((dog) => (
            <button
              key={dog.id}
              className="tree-dog"
              onClick={() => setReaction(dog.message)}
              aria-label={`Interact with ${dog.name}`}
            >
              <span className="dog-character">{dog.emoji}</span>
              <span className="dog-name">{dog.name}</span>
            </button>
          ))}
        </div>

        <div className="forest-ground">
          <span>🧊</span>
          <span>🎁</span>
          <span>🦴</span>
          <span>🎁</span>
          <span>🧊</span>
        </div>
      </div>

      {/* Dog interaction */}
      {reaction && (
        <button
          className="tree-reaction"
          onClick={() => setReaction("")}
        >
          {reaction} ✕
        </button>
      )}

      {/* Present */}
      <div className={`tree-present ${opened ? "present-open" : ""}`}>
        {!opened ? (
          <>
            <div className="present-emoji">🎁</div>
            <h3>A mystery gift has appeared!</h3>
            <p>Complete your Christmas quest to unlock it.</p>
            <button onClick={() => setOpened(true)}>
              OPEN YOUR GIFT 🎮
            </button>
          </>
        ) : (
          <div className="tree-letter">
            <span>✨ QUEST COMPLETED ✨</span>
            <h3>Merry Christmas, tree!</h3>

            <p>
              Hope your Christmas is filled with happiness,
              laughter, awesome adventures and unforgettable
              memories.
            </p>

            <p>
              May you unlock new adventures, collect legendary
              memories and always have a loyal dog by your side!
            </p>

            <div className="tree-signature">
              Your community wishes you a Merry Christmas! ❤️
            </div>

            <div className="tree-reward">
              🏆 CHRISTMAS LEGEND UNLOCKED
            </div>
          </div>
        )}
      </div>

      <footer className="tree-footer">
        🌲 Made with trees, dogs and Christmas magic 🐾
      </footer>
    </div>
  );
}
