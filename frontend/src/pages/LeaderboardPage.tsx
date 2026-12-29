import { useEffect, useState } from "react";
import { getLeaderboard, type LeaderboardRow } from "../services/lobbyApi";

export default function LeaderboardPage() {
  const [rows, setRows] = useState<LeaderboardRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getLeaderboard()
      .then(setRows)
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : "Unable to load the leaderboard.")
      );
  }, []);

  return (
    <div className="dashboard-feature">
      <span className="dashboard-eyebrow">✦ CONNECT FOUR ✦</span>
      <h1>Leaderboard</h1>
      <p>Wins are worth 3 points. Draws are worth 1.</p>
      {error && <p className="dashboard-feature-error">{error}</p>}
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
          <li className="is-empty">No finished matches yet.</li>
        )}
      </ul>
    </div>
  );
}
