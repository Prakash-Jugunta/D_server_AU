import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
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

type AdminTab = "movies" | "games" | "users" | "rooms";

function Thumb({ src, label }: { src?: string | null; label: string }) {
  if (src) {
    return <img className="rec-thumb" src={src} alt="" />;
  }
  return <div className="rec-thumb rec-thumb-fallback">{label.slice(0, 1)}</div>;
}

export default function AdminPage() {
  const [tab, setTab] = useState<AdminTab>("movies");
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [movies, setMovies] = useState<MovieView[]>([]);
  const [games, setGames] = useState<GameRecommendationView[]>([]);
  const [rooms, setRooms] = useState<RoomState[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    try {
      const [nextStats, nextUsers, nextMovies, nextGames, nextRooms] = await Promise.all([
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

  function confirmDelete(label: string, action: () => Promise<void>) {
    if (!window.confirm(`Delete ${label}?`)) return;
    void action().then(() => load());
  }

  return (
    <div className="dashboard-feature">
      <span className="dashboard-eyebrow">✦ SERVER ADMINS ONLY ✦</span>
      <h1>Admin</h1>
      {error && <p className="dashboard-feature-error">{error}</p>}
      {stats && (
        <p className="admin-counts">
          {stats.movies} movies · {stats.games} games · {stats.users} users · {stats.openRooms} rooms
        </p>
      )}

      <div className="admin-tabs" role="tablist" aria-label="Admin sections">
        {(
          [
            ["movies", "Movies"],
            ["games", "Games"],
            ["users", "Users"],
            ["rooms", "Rooms"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className={tab === id ? "active" : ""}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "movies" && (
        <ul className="rec-list">
          {movies.map((movie) => (
            <li className="rec-row" key={movie.id}>
              <Thumb src={movie.imageUrl || movie.posterUrl} label={movie.title} />
              <div className="rec-copy">
                <strong>{movie.title}</strong>
                <div className="rec-badges">
                  <span className="rec-chip rec-chip-genre">{movie.genre}</span>
                  <span className="rec-type">{movie.author.displayName}</span>
                </div>
              </div>
              <button
                type="button"
                className="admin-icon-button"
                aria-label={`Delete ${movie.title}`}
                title="Delete"
                onClick={() => confirmDelete(movie.title, () => deleteAdminMovie(movie.id))}
              >
                <Trash2 size={15} />
              </button>
            </li>
          ))}
          {movies.length === 0 && <li className="rec-empty">No movies.</li>}
        </ul>
      )}

      {tab === "games" && (
        <ul className="rec-list">
          {games.map((game) => (
            <li className="rec-row" key={game.id}>
              <Thumb src={game.imageUrl} label={game.gameName} />
              <div className="rec-copy">
                <strong>{game.gameName}</strong>
                <div className="rec-badges">
                  <span className="rec-chip rec-chip-genre">{game.platform}</span>
                  <span className="rec-type">{game.author.displayName}</span>
                </div>
              </div>
              <button
                type="button"
                className="admin-icon-button"
                aria-label={`Delete ${game.gameName}`}
                title="Delete"
                onClick={() => confirmDelete(game.gameName, () => deleteAdminGame(game.id))}
              >
                <Trash2 size={15} />
              </button>
            </li>
          ))}
          {games.length === 0 && <li className="rec-empty">No games.</li>}
        </ul>
      )}

      {tab === "users" && (
        <ul className="rec-list">
          {users.map((user) => (
            <li className="rec-row" key={user.discordId}>
              <Thumb src={user.avatarUrl} label={user.displayName} />
              <div className="rec-copy">
                <strong>{user.displayName}</strong>
                <div className="rec-badges">
                  <span className="rec-type">{user.discordId}</span>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {tab === "rooms" && (
        <ul className="rec-list">
          {rooms.map((room) => (
            <li className="rec-row" key={room.code}>
              <div className="rec-thumb rec-thumb-fallback">{room.code.slice(0, 1)}</div>
              <div className="rec-copy">
                <strong>{room.code}</strong>
                <div className="rec-badges">
                  <span className="rec-chip rec-chip-year">{room.status}</span>
                  {"game" in room && typeof (room as { game?: string }).game === "string" ? (
                    <span className="rec-type">{(room as { game?: string }).game}</span>
                  ) : null}
                </div>
              </div>
              <button
                type="button"
                className="admin-icon-button"
                aria-label={`Close room ${room.code}`}
                title="Close"
                onClick={() => confirmDelete(`room ${room.code}`, () => closeAdminRoom(room.code))}
              >
                <Trash2 size={15} />
              </button>
            </li>
          ))}
          {rooms.length === 0 && <li className="rec-empty">No open rooms.</li>}
        </ul>
      )}
    </div>
  );
}
