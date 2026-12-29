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
    <div>
      <div className="page-hero">
        <span className="lobby-kicker">CONNECT FOUR</span>
        <h1>Leaderboard</h1>
        <p>Wins are worth 3 points. Draws are worth 1. The board lives in the database.</p>
      </div>
      {error && <div className="banner">{error}</div>}
      <section className="panel">
        <table className="table">
          <thead>
            <tr>
              <th>Rank</th>
              <th>Player</th>
              <th>Wins</th>
              <th>Losses</th>
              <th>Draws</th>
              <th>Score</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.discordId}>
                <td>{row.rank}</td>
                <td>
                  <div className="author-row">
                    {row.avatarUrl ? (
                      <img src={row.avatarUrl} alt="" />
                    ) : (
                      <div className="avatar-fallback">✦</div>
                    )}
                    {row.displayName}
                  </div>
                </td>
                <td>{row.wins}</td>
                <td>{row.losses}</td>
                <td>{row.draws}</td>
                <td>{row.score}</td>
              </tr>
            ))}
            {rows.length === 0 && !error && (
              <tr>
                <td colSpan={6} className="muted">
                  No finished matches yet. Play a game to take the top spot.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}
