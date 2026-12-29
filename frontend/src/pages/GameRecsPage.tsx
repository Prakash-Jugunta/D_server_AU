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
    <div className="dashboard-feature">
      <span className="dashboard-eyebrow">✦ GAME NIGHT ✦</span>
      <h1>Game recommendations</h1>
      {error && <p className="dashboard-feature-error">{error}</p>}

      <form className="dashboard-feature-form" onSubmit={(event) => void onSubmit(event)}>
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
          required
          maxLength={800}
          placeholder="Why should the squad play this?"
          value={form.whyRecommend}
          onChange={(event) =>
            setForm({ ...form, whyRecommend: event.target.value })
          }
        />
        <button type="submit">Submit recommendation</button>
      </form>

      <div className="dashboard-feature-toolbar">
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
        <button type="button" onClick={() => void load()}>
          Search
        </button>
      </div>

      <ul className="dashboard-feature-list">
        {games.map((game) => (
          <li key={game.id}>
            <div>
              <strong>{game.gameName}</strong>
              <span>
                {game.platform} · {game.genre} · {game.difficulty} · {game.playtime} · {game.rating}/10
              </span>
              <p>{game.whyRecommend}</p>
              <span>{game.author.displayName}</span>
            </div>
          </li>
        ))}
        {games.length === 0 && !error && <li className="is-empty">No game recommendations yet.</li>}
      </ul>
    </div>
  );
}
