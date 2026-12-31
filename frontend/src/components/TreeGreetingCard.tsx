import { seasonal } from "../season";

import { useState } from "react";
import "./TreeGreetingCard.css";

const dogs = [
  { id: 1, name: "Buddy", emoji: "🐶", message: "Buddy wants to play fetch! 🦴" },
  { id: 2, name: "Cookie", emoji: "🐕", message: seasonal("Cookie wishes you Merry Christmas! 🎄") },
  { id: 3, name: "Max", emoji: "🐩", message: seasonal("Max found a Christmas bone! 🦴") },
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
            {seasonal("❄")}
          </span>
        ))}
      </div>

      {/* Heading */}
      <header className="tree-header">
        <span>{seasonal("🎮 CHRISTMAS ADVENTURE 🎮")}</span>
        <h2>{seasonal("Welcome to the Winter Forest!")}</h2>
        <p>{seasonal("A little Christmas quest awaits you...")}</p>
      </header>

      {/* Forest */}
      <div className="tree-forest">
        <span className="forest-tree tree-one">{seasonal("🎄")}</span>
        <span className="forest-tree tree-two">{seasonal("🌲")}</span>
        <span className="forest-tree tree-three">{seasonal("🎄")}</span>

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
            <p>{seasonal("Complete your Christmas quest to unlock it.")}</p>
            <button onClick={() => setOpened(true)}>
              OPEN YOUR GIFT 🎮
            </button>
          </>
        ) : (
          <div className="tree-letter">
            <span>✨ QUEST COMPLETED ✨</span>
            <h3>{seasonal("Merry Christmas, tree!")}</h3>

            <p>
              {seasonal("Hope your Christmas is filled with happiness,")}
              laughter, awesome adventures and unforgettable
              memories.
            </p>

            <p>
              May you unlock new adventures, collect legendary
              memories and always have a loyal dog by your side!
            </p>

            <div className="tree-signature">
              {seasonal("Your community wishes you a Merry Christmas! ❤️")}
            </div>

            <div className="tree-reward">
              {seasonal("🏆 CHRISTMAS LEGEND UNLOCKED")}
            </div>
          </div>
        )}
      </div>

      <footer className="tree-footer">
        {seasonal("🌲 Made with trees, dogs and Christmas magic 🐾")}
      </footer>
    </div>
  );
}
