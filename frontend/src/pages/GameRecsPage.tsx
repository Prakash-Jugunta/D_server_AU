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
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [sort, setSort] = useState<"latest" | "rated">("latest");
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

  const sortedGames = useMemo(
    () =>
      [...games].sort((a, b) =>
        sort === "rated"
          ? b.rating - a.rating || a.gameName.localeCompare(b.gameName)
          : b.createdAt.localeCompare(a.createdAt)
      ),
    [games, sort]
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
    if (saving) return;
    setSaving(true);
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
      setShowForm(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save that recommendation.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="dashboard-feature">
      <span className="dashboard-eyebrow">✦ GAME NIGHT ✦</span>
      <div className="dashboard-feature-header">
        <h1>Game recommendations</h1>
        <button
          type="button"
          className="dashboard-feature-recommend"
          aria-expanded={showForm}
          aria-controls="game-recommendation-form"
          onClick={() => setShowForm((current) => !current)}
        >
          {showForm ? "Close" : "Recommend"}
        </button>
      </div>
      {error && <p className="dashboard-feature-error">{error}</p>}

      <form id="game-recommendation-form" className="dashboard-feature-form rec-form" hidden={!showForm} onSubmit={(event) => void onSubmit(event)}>
        <div>
          <h2 className="rec-form-title">Recommend a game</h2>
          <p className="rec-form-hint">Start with a link or fill in the details yourself, then click Post recommendation.</p>
        </div>

        <div className="rec-form-section">
          <h3 className="rec-form-subtitle"><label htmlFor="game-link">Quick add from a link</label></h3>
          <p className="rec-form-hint" id="game-link-hint">
            Use a Steam game link starting with https:// (Letterboxd and TMDB also work). Click Import link to fill in the fields below; you can edit them before posting.
          </p>
          <div className="rec-form-import">
            <input
              id="game-link"
              aria-describedby="game-link-hint"
              placeholder="Paste a link"
              value={link}
              onChange={(event) => setLink(event.target.value)}
            />
            <button type="button" onClick={() => void importLink()} disabled={importing}>
              {importing ? "Reading..." : "Import link"}
            </button>
          </div>
        </div>

        <div className="rec-form-divider"><span>or fill in manually</span></div>

        <div className="rec-form-grid">
          <label className="rec-field">
            <span>Title</span>
            <input
              required
              maxLength={160}
              value={form.gameName}
              onChange={(event) => setForm({ ...form, gameName: event.target.value })}
            />
          </label>
          <label className="rec-field">
            <span>Platform</span>
            <select
              value={form.platform}
              onChange={(event) => setForm({ ...form, platform: event.target.value })}
            >
              {PLATFORMS.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <label className="rec-field">
            <span>Genre</span>
            <select
              value={form.genre}
              onChange={(event) => setForm({ ...form, genre: event.target.value })}
            >
              {GENRES.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <label className="rec-field">
            <span>Difficulty</span>
            <select
              value={form.difficulty}
              onChange={(event) => setForm({ ...form, difficulty: event.target.value })}
            >
              {DIFFICULTIES.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <label className="rec-field">
            <span>Playtime</span>
            <input
              required
              placeholder="e.g. 12 hours"
              value={form.playtime}
              onChange={(event) => setForm({ ...form, playtime: event.target.value })}
            />
          </label>
          <label className="rec-field">
            <span>Rating (1–10)</span>
            <input
              type="number"
              min={1}
              max={10}
              value={form.rating}
              onChange={(event) => setForm({ ...form, rating: Number(event.target.value) })}
            />
          </label>
          <label className="rec-field rec-field-full">
            <span>Cover image URL (optional)</span>
            <input
              placeholder="https://..."
              value={form.imageUrl}
              onChange={(event) => setForm({ ...form, imageUrl: event.target.value })}
            />
          </label>
          <label className="rec-field rec-field-full">
            <span>Why do you recommend it?</span>
            <textarea
              required
              maxLength={800}
              placeholder="Tell the community why they should play it."
              value={form.whyRecommend}
              onChange={(event) => setForm({ ...form, whyRecommend: event.target.value })}
            />
          </label>
        </div>

        <div className="rec-form-actions">
          <button type="button" className="dashboard-feature-cancel" onClick={() => setShowForm(false)}>
            Cancel
          </button>
          <button type="submit" className="rec-form-submit" disabled={saving}>{saving ? "Posting..." : "Post recommendation"}</button>
        </div>
      </form>

      {!showForm && (
        <>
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
            <section className="rec-single-list">
              <div className="rec-list-header">
                <h2 className="rec-heading">Recommendations</h2>
                <div className="rec-sort" role="group" aria-label="Sort games">
                  <button type="button" className={sort === "latest" ? "is-on" : ""} aria-pressed={sort === "latest"} onClick={() => setSort("latest")}>
                    Latest
                  </button>
                  <button type="button" className={sort === "rated" ? "is-on" : ""} aria-pressed={sort === "rated"} onClick={() => setSort("rated")}>
                    Top rated
                  </button>
                </div>
              </div>
              <ul className="rec-list">
                {sortedGames.map((game) => (
                  <GameRow key={game.id} game={game} />
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
