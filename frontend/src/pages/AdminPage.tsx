import { useEffect, useState } from "react";
import {
  closeAdminRoom,
  deleteAdminGame,
  deleteAdminMovie,
  getAdminGames,
  getAdminMovies,
  getAdminRooms,
  getAdminStats,
  getAdminUsers,
  type AdminStats,
  type AdminUser,
  type GameRecommendationView,
  type MovieView,
  type RoomState,
} from "../services/lobbyApi";

export default function AdminPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [movies, setMovies] = useState<MovieView[]>([]);
  const [games, setGames] = useState<GameRecommendationView[]>([]);
  const [rooms, setRooms] = useState<RoomState[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    try {
      const [nextStats, nextUsers, nextMovies, nextGames, nextRooms] =
        await Promise.all([
          getAdminStats(),
          getAdminUsers().catch(() => []),
          getAdminMovies().catch(() => []),
          getAdminGames().catch(() => []),
          getAdminRooms(),
        ]);
      setStats(nextStats);
      setUsers(nextUsers);
      setMovies(nextMovies);
      setGames(nextGames);
      setRooms(nextRooms);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Admin portal unavailable.");
    }
  }

  useEffect(() => {
    void load();
  }, []);

  return (
    <div>
      <div className="page-hero">
        <span className="lobby-kicker">SERVER OWNER ONLY</span>
        <h1>Admin portal</h1>
        <p>Manage members, recommendations, and live Connect Four rooms.</p>
      </div>
      {error && <div className="banner">{error}</div>}

      {stats && (
        <div className="card-grid" style={{ marginBottom: 18 }}>
          {[
            ["Members", stats.users],
            ["Movies", stats.movies],
            ["Games", stats.games],
            ["Matches", stats.matches],
            ["Open rooms", stats.openRooms],
          ].map(([label, value]) => (
            <article className="lobby-card" key={String(label)}>
              <span className="muted">{label}</span>
              <h2>{value}</h2>
            </article>
          ))}
        </div>
      )}

      <div className="admin-layout">
        <section className="panel">
          <h2>Members</h2>
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Discord ID</th>
                <th>Last seen</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.discordId}>
                  <td>{user.displayName}</td>
                  <td>{user.discordId}</td>
                  <td>{new Date(user.lastSeenAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="panel">
          <h2>Live rooms</h2>
          {rooms.map((room) => (
            <div className="author-row" key={room.code} style={{ marginBottom: 10 }}>
              <strong>{room.code}</strong>
              <span className="muted">{room.status}</span>
              <button
                className="btn-danger"
                type="button"
                onClick={() =>
                  void closeAdminRoom(room.code).then(() => load())
                }
              >
                Close
              </button>
            </div>
          ))}
          {rooms.length === 0 && <p className="muted">No open rooms.</p>}
        </section>
      </div>

      <section className="panel" style={{ marginTop: 18 }}>
        <h2>Movie moderation</h2>
        {movies.map((movie) => (
          <div className="author-row" key={movie.id} style={{ marginBottom: 10 }}>
            <strong>{movie.title}</strong>
            <span className="muted">{movie.author.displayName}</span>
            <button
              className="btn-danger"
              type="button"
              onClick={() => void deleteAdminMovie(movie.id).then(() => load())}
            >
              Delete
            </button>
          </div>
        ))}
      </section>

      <section className="panel" style={{ marginTop: 18 }}>
        <h2>Game recommendation moderation</h2>
        {games.map((game) => (
          <div className="author-row" key={game.id} style={{ marginBottom: 10 }}>
            <strong>{game.gameName}</strong>
            <span className="muted">{game.author.displayName}</span>
            <button
              className="btn-danger"
              type="button"
              onClick={() => void deleteAdminGame(game.id).then(() => load())}
            >
              Delete
            </button>
          </div>
        ))}
      </section>
    </div>
  );
}
