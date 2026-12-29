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
    <div className="dashboard-feature">
      <span className="dashboard-eyebrow">✦ SERVER OWNER ONLY ✦</span>
      <h1>Admin</h1>
      {error && <p className="dashboard-feature-error">{error}</p>}
      {stats && (
        <p>
          {stats.users} members · {stats.movies} movies · {stats.games} games · {stats.matches} matches · {stats.openRooms} open rooms
        </p>
      )}

      <h2>Members</h2>
      <ul className="dashboard-feature-list">
        {users.map((user) => (
          <li key={user.discordId}>
            <div>
              <strong>{user.displayName}</strong>
              <span>{user.discordId}</span>
            </div>
          </li>
        ))}
      </ul>

      <h2>Live rooms</h2>
      <ul className="dashboard-feature-list">
        {rooms.map((room) => (
          <li key={room.code}>
            <div>
              <strong>{room.code}</strong>
              <span>{room.status}</span>
            </div>
            <button type="button" onClick={() => void closeAdminRoom(room.code).then(() => load())}>
              Close
            </button>
          </li>
        ))}
        {rooms.length === 0 && <li className="is-empty">No open rooms.</li>}
      </ul>

      <h2>Movies</h2>
      <ul className="dashboard-feature-list">
        {movies.map((movie) => (
          <li key={movie.id}>
            <div>
              <strong>{movie.title}</strong>
              <span>{movie.author.displayName}</span>
            </div>
            <button type="button" onClick={() => void deleteAdminMovie(movie.id).then(() => load())}>
              Delete
            </button>
          </li>
        ))}
      </ul>

      <h2>Game recommendations</h2>
      <ul className="dashboard-feature-list">
        {games.map((game) => (
          <li key={game.id}>
            <div>
              <strong>{game.gameName}</strong>
              <span>{game.author.displayName}</span>
            </div>
            <button type="button" onClick={() => void deleteAdminGame(game.id).then(() => load())}>
              Delete
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
