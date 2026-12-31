import { useState } from "react";
import SnakeHub from "./SnakeHub";
import MultiplayerUno from "./MultiplayerUno";
import "./SnakeHub.css";

type GameChoice = "choose" | "snake" | "uno";

export default function GamesHub({ avatarUrl }: { avatarUrl?: string }) {
  const [choice, setChoice] = useState<GameChoice>("choose");

  if (choice === "snake") {
    return (
      <div className="snake-hub">
        <button type="button" className="snake-hub__back" onClick={() => setChoice("choose")}>
          ← Games
        </button>
        <SnakeHub avatarUrl={avatarUrl} />
      </div>
    );
  }

  if (choice === "uno") {
    return (
      <div className="snake-hub">
        <button type="button" className="snake-hub__back" onClick={() => setChoice("choose")}>
          ← Games
        </button>
        <MultiplayerUno />
      </div>
    );
  }

  return (
    <div className="snake-hub">
      <p className="snake-hub__eyebrow">✦ GAMES ✦</p>
      <h2>Pick a table</h2>
      <p className="snake-hub__copy">
        Play Snake alone or in a room, or sit down for a live UNO match with the server.
      </p>
      <div className="snake-hub__choices">
        <button type="button" data-testid="open-snake" onClick={() => setChoice("snake")}>
          <strong>Snake</strong>
          <span>The original board, plus shared-grid multiplayer rooms.</span>
        </button>
        <button type="button" data-testid="open-uno" onClick={() => setChoice("uno")}>
          <strong>UNO</strong>
          <span>Official 108-card rules. 2 to 10 players, room codes, and a live table.</span>
        </button>
      </div>
    </div>
  );
}
