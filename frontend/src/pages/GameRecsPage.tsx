import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import {
  createGameRec,
  listGameRecs,
  type GameRecommendationView,
} from "../services/lobbyApi";

const PLATFORMS = ["PC", "PlayStation", "Xbox", "Switch", "Mobile", "Cross-play"];
const GENRES = ["Co-op", "Horror", "FPS", "RPG", "Roguelike", "Party", "Strategy"];
const DIFFICULTIES = ["Easy", "Medium", "Hard", "Soulslike"];

export default function GameRecsPage() {
  const [games, setGames] = useState<GameRecommendationView[]>([]);
  const [genre, setGenre] = useState("");
  const [platform, setPlatform] = useState("");
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    gameName: "",
    platform: "PC",
    genre: "Co-op",
    whyRecommend: "",
    difficulty: "Medium",
    playtime: "",
    rating: 8,
  });

  async function load() {
    try {
      setGames(
        await listGameRecs(
          genre || undefined,
          platform || undefined,
          query || undefined
        )
      );
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load game recommendations.");
    }
  }

  useEffect(() => {
    void load();
  }, [genre, platform]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    try {
      await createGameRec(form);
      setForm({
        gameName: "",
        platform: "PC",
        genre: "Co-op",
        whyRecommend: "",
        difficulty: "Medium",
        playtime: "",
        rating: 8,
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save that recommendation.");
    }
  }

  return (
    <div>
      <div className="page-hero">
        <span className="lobby-kicker">GAME NIGHT BOARD</span>
        <h1>Game recommendations</h1>
        <p>Every card uses the same template so the squad can compare picks quickly.</p>
      </div>

      {error && <div className="banner">{error}</div>}

      <form className="panel form-grid" onSubmit={(event) => void onSubmit(event)}>
        <input
          required
          maxLength={160}
          placeholder="Game name"
          value={form.gameName}
          onChange={(event) => setForm({ ...form, gameName: event.target.value })}
        />
        <select
          value={form.platform}
          onChange={(event) => setForm({ ...form, platform: event.target.value })}
        >
          {PLATFORMS.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
        <select
          value={form.genre}
          onChange={(event) => setForm({ ...form, genre: event.target.value })}
        >
          {GENRES.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
        <select
          value={form.difficulty}
          onChange={(event) => setForm({ ...form, difficulty: event.target.value })}
        >
          {DIFFICULTIES.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
        <input
          required
          placeholder="Playtime, e.g. 12 hours"
          value={form.playtime}
          onChange={(event) => setForm({ ...form, playtime: event.target.value })}
        />
        <input
          type="number"
          min={1}
          max={10}
          value={form.rating}
          onChange={(event) =>
            setForm({ ...form, rating: Number(event.target.value) })
          }
        />
        <textarea
          className="full"
          required
          maxLength={800}
          placeholder="Why should the squad play this?"
          value={form.whyRecommend}
          onChange={(event) =>
            setForm({ ...form, whyRecommend: event.target.value })
          }
        />
        <button className="btn" type="submit">
          Submit recommendation
        </button>
      </form>

      <div className="toolbar">
        <input
          placeholder="Search games"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <select value={genre} onChange={(event) => setGenre(event.target.value)}>
          <option value="">All genres</option>
          {GENRES.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
        <select
          value={platform}
          onChange={(event) => setPlatform(event.target.value)}
        >
          <option value="">All platforms</option>
          {PLATFORMS.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
        <button className="btn-secondary" type="button" onClick={() => void load()}>
          Search
        </button>
      </div>

      <div className="card-grid">
        {games.map((game) => (
          <article className="lobby-card" key={game.id}>
            <div className="meta-row">
              <span className="pill">{game.platform}</span>
              <span className="pill">{game.genre}</span>
              <span className="pill">{game.difficulty}</span>
            </div>
            <h3>{game.gameName}</h3>
            <p className="muted">{game.whyRecommend}</p>
            <div className="stat-pills">
              <span className="pill">{game.playtime}</span>
              <span className="pill">{game.rating}/10</span>
            </div>
            <div className="author-row" style={{ marginTop: 12 }}>
              {game.author.avatarUrl ? (
                <img src={game.author.avatarUrl} alt="" />
              ) : (
                <div className="avatar-fallback">✦</div>
              )}
              <span>{game.author.displayName}</span>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
