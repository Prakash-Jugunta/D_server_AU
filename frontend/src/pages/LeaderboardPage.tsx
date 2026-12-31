import { useEffect, useState } from "react";
import {
  getLeaderboard,
  getSnakeLeaderboard,
  getUnoLeaderboard,
  type LeaderboardRow,
  type SnakeLeaderboardRow,
} from "../services/lobbyApi";

export default function LeaderboardPage() {
  const [rows, setRows] = useState<LeaderboardRow[]>([]);
  const [snakeRows, setSnakeRows] = useState<SnakeLeaderboardRow[]>([]);
  const [unoRows, setUnoRows] = useState<LeaderboardRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([getLeaderboard(), getSnakeLeaderboard(), getUnoLeaderboard()])
      .then(([connectFour, snake, uno]) => {
        setRows(connectFour);
        setSnakeRows(snake);
        setUnoRows(uno);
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

      <h2>UNO</h2>
      <p>Wins are worth 3 points. Round scores use official card values.</p>
      <ul className="dashboard-feature-list">
        {unoRows.map((row) => (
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
        {unoRows.length === 0 && !error && (
          <li className="is-empty">No finished UNO matches yet.</li>
        )}
      </ul>
    </div>
  );
}
