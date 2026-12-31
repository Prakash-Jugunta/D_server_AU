import { useState } from "react";
import SnakeGame from "./SnakeGame";
import MultiplayerSnake from "./MultiplayerSnake";
import "./SnakeHub.css";

type Mode = "choose" | "single" | "multi";

export default function SnakeHub({ avatarUrl }: { avatarUrl?: string }) {
  const [mode, setMode] = useState<Mode>("choose");

  if (mode === "single") {
    return (
      <div className="snake-hub">
        <button type="button" className="snake-hub__back" onClick={() => setMode("choose")}>
          ← Game modes
        </button>
        <SnakeGame avatarUrl={avatarUrl} />
      </div>
    );
  }

  if (mode === "multi") {
    return (
      <div className="snake-hub">
        <button type="button" className="snake-hub__back" onClick={() => setMode("choose")}>
          ← Game modes
        </button>
        <MultiplayerSnake />
      </div>
    );
  }

  return (
    <div className="snake-hub">
      <p className="snake-hub__eyebrow">✦ SNAKE ✦</p>
      <h2>Choose a mode</h2>
      <p className="snake-hub__copy">
        Play the classic board alone, or open a room for the Discord and race on a shared grid.
      </p>
      <div className="snake-hub__choices">
        <button type="button" onClick={() => setMode("single")}>
          <strong>Single player</strong>
          <span>The original local game, with your best score saved in this browser.</span>
        </button>
        <button type="button" onClick={() => setMode("multi")}>
          <strong>Multiplayer</strong>
          <span>Create a room, join with a code, or quick-join a public lobby. Up to 8 players.</span>
        </button>
      </div>
    </div>
  );
}
