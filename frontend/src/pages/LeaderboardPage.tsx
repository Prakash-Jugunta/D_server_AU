import { useEffect, useState } from "react";
import {
  getLeaderboard,
  getSnakeLeaderboard,
  type LeaderboardRow,
  type SnakeLeaderboardRow,
} from "../services/lobbyApi";

export default function LeaderboardPage() {
  const [rows, setRows] = useState<LeaderboardRow[]>([]);
  const [snakeRows, setSnakeRows] = useState<SnakeLeaderboardRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([getLeaderboard(), getSnakeLeaderboard()])
      .then(([connectFour, snake]) => {
        setRows(connectFour);
        setSnakeRows(snake);
      })
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : "Unable to load the leaderboard.")
      );
  }, []);

  return (
    <div className="dashboard-feature">
      <span className="dashboard-eyebrow">✦ LEADERBOARD ✦</span>
      <h1>Leaderboard</h1>
      {error && <p className="dashboard-feature-error">{error}</p>}

      <h2>Connect Four</h2>
      <p>Wins are worth 3 points. Draws are worth 1.</p>
      <ul className="dashboard-feature-list">
        {rows.map((row) => (
          <li key={row.discordId}>
            <div>
              <strong>
                #{row.rank} {row.displayName}
              </strong>
              <span>
                {row.wins} wins · {row.losses} losses · {row.draws} draws · {row.score} pts
              </span>
            </div>
          </li>
        ))}
        {rows.length === 0 && !error && (
          <li className="is-empty">No finished Connect Four matches yet.</li>
        )}
      </ul>

      <h2>Snake</h2>
      <p>Wins are worth 3 points. Draws are worth 1. High score is the best in-match score.</p>
      <ul className="dashboard-feature-list">
        {snakeRows.map((row) => (
          <li key={row.discordId}>
            <div>
              <strong>
                #{row.rank} {row.displayName}
              </strong>
              <span>
                {row.wins} wins · {row.losses} losses · {row.draws} draws · {row.score} pts · high score {row.highScore}
              </span>
            </div>
          </li>
        ))}
        {snakeRows.length === 0 && !error && (
          <li className="is-empty">No finished Snake matches yet.</li>
        )}
      </ul>
    </div>
  );
}
