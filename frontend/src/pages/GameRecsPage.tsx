import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import {
  createGameRec,
  listGameRecs,
  previewImport,
  type GameRecommendationView,
} from "../services/lobbyApi";

const PLATFORMS = ["PC", "PlayStation", "Xbox", "Switch", "Mobile", "Cross-play"];
const GENRES = ["Co-op", "Horror", "FPS", "RPG", "Roguelike", "Party", "Strategy", "Action"];
const DIFFICULTIES = ["Easy", "Medium", "Hard", "Soulslike"];

function Thumb({ src, title }: { src?: string | null; title: string }) {
  if (src) {
    return <img className="rec-thumb" src={src} alt="" />;
  }
  return <div className="rec-thumb rec-thumb-fallback">{title.slice(0, 1)}</div>;
}

function GameRow({ game }: { game: GameRecommendationView }) {
  const title = game.sourceUrl ? (
    <a href={game.sourceUrl} target="_blank" rel="noreferrer">
      {game.gameName}
    </a>
  ) : (
    game.gameName
  );

  return (
    <li className="rec-row">
      <Thumb src={game.imageUrl} title={game.gameName} />
      <div className="rec-copy">
        <strong>{title}</strong>
        <div className="rec-badges">
          <span className="rec-chip rec-chip-genre">{game.platform}</span>
          <span className="rec-chip rec-chip-like">{game.genre}</span>
          {game.year ? <span className="rec-chip rec-chip-year">{game.year}</span> : null}
          <span className="rec-type">• GAME</span>
        </div>
      </div>
    </li>
  );
}

export default function GameRecsPage() {
  const [games, setGames] = useState<GameRecommendationView[]>([]);
  const [genre, setGenre] = useState("");
  const [platform, setPlatform] = useState("");
  const [query, setQuery] = useState("");
  const [link, setLink] = useState("");
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    gameName: "",
    platform: "PC",
    genre: "Co-op",
    whyRecommend: "",
    difficulty: "Medium",
    playtime: "",
    rating: 8,
    imageUrl: "",
    sourceUrl: "",
    year: "",
  });

  async function load() {
    try {
      setGames(
        await listGameRecs(genre || undefined, platform || undefined, query || undefined)
      );
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load game recommendations.");
    }
  }

  useEffect(() => {
    void load();
  }, [genre, platform]);

  const latest = useMemo(
    () => [...games].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [games]
  );
  const topRated = useMemo(
    () => [...games].sort((a, b) => b.rating - a.rating || a.gameName.localeCompare(b.gameName)),
    [games]
  );

  async function importLink() {
    if (!link.trim()) return;
    setImporting(true);
    try {
      const preview = await previewImport(link.trim());
      setForm((current) => ({
        ...current,
        gameName: preview.title || current.gameName,
        genre: preview.genre && GENRES.includes(preview.genre) ? preview.genre : current.genre,
        whyRecommend: preview.description || current.whyRecommend,
        imageUrl: preview.imageUrl || current.imageUrl,
        sourceUrl: preview.sourceUrl,
        year: preview.year ? String(preview.year) : current.year,
        playtime: current.playtime || "Varies",
        platform: preview.sourceUrl.includes("steampowered.com") ? "PC" : current.platform,
      }));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to read that link.");
    } finally {
      setImporting(false);
    }
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    try {
      await createGameRec({
        gameName: form.gameName,
        platform: form.platform,
        genre: form.genre,
        whyRecommend: form.whyRecommend,
        difficulty: form.difficulty,
        playtime: form.playtime,
        rating: form.rating,
        imageUrl: form.imageUrl || undefined,
        sourceUrl: form.sourceUrl || undefined,
        year: form.year ? Number(form.year) : undefined,
      });
      setForm({
        gameName: "",
        platform: "PC",
        genre: "Co-op",
        whyRecommend: "",
        difficulty: "Medium",
        playtime: "",
        rating: 8,
        imageUrl: "",
        sourceUrl: "",
        year: "",
      });
      setLink("");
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
          className="full"
          placeholder="Paste a link"
          value={link}
          onChange={(event) => setLink(event.target.value)}
        />
        <button type="button" onClick={() => void importLink()} disabled={importing}>
          {importing ? "Reading..." : "Import link"}
        </button>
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
          onChange={(event) => setForm({ ...form, rating: Number(event.target.value) })}
        />
        <textarea
          required
          maxLength={800}
          placeholder="Why should the squad play this?"
          value={form.whyRecommend}
          onChange={(event) => setForm({ ...form, whyRecommend: event.target.value })}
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
        <select value={platform} onChange={(event) => setPlatform(event.target.value)}>
          <option value="">All platforms</option>
          {PLATFORMS.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
        <button type="button" onClick={() => void load()}>
          Search
        </button>
      </div>

      {games.length === 0 && !error ? (
        <p className="rec-empty">No game recommendations yet.</p>
      ) : (
        <div className="rec-columns">
          <section>
            <h2 className="rec-heading">Top Rated</h2>
            <ul className="rec-list">
              {topRated.map((game) => (
                <GameRow key={`rated-${game.id}`} game={game} />
              ))}
            </ul>
          </section>
          <section>
            <h2 className="rec-heading">Latest Added</h2>
            <ul className="rec-list">
              {latest.map((game) => (
                <GameRow key={`latest-${game.id}`} game={game} />
              ))}
            </ul>
          </section>
        </div>
      )}
    </div>
  );
}
