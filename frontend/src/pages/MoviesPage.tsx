import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { Heart } from "lucide-react";
import {
  createMovie,
  likeMovie,
  listMovies,
  previewImport,
  type MovieView,
} from "../services/lobbyApi";

const GENRES = [
  "Action",
  "Animation",
  "Comedy",
  "Drama",
  "Horror",
  "Mystery",
  "Romance",
  "Sci-Fi",
  "Thriller",
];

function Thumb({ src, title }: { src?: string | null; title: string }) {
  if (src) {
    return <img className="rec-thumb" src={src} alt="" />;
  }
  return <div className="rec-thumb rec-thumb-fallback">{title.slice(0, 1)}</div>;
}

function MovieRow({
  movie,
  onLike,
}: {
  movie: MovieView;
  onLike: (movie: MovieView) => void;
}) {
  const image = movie.imageUrl || movie.posterUrl;
  const title = movie.sourceUrl ? (
    <a href={movie.sourceUrl} target="_blank" rel="noreferrer">
      {movie.title}
    </a>
  ) : (
    movie.title
  );

  return (
    <li className="rec-row">
      <Thumb src={image} title={movie.title} />
      <div className="rec-copy">
        <strong>{title}</strong>
        <div className="rec-badges">
          <button
            type="button"
            className={`rec-chip rec-chip-like${movie.likedByMe ? " is-on" : ""}`}
            onClick={() => onLike(movie)}
          >
            <Heart size={12} fill={movie.likedByMe ? "currentColor" : "none"} />
            {movie.likes}
          </button>
          <span className="rec-chip rec-chip-genre">{movie.genre}</span>
          {movie.year ? <span className="rec-chip rec-chip-year">{movie.year}</span> : null}
          <span className="rec-type">• {movie.mediaType || "MOVIE"}</span>
        </div>
      </div>
    </li>
  );
}

export default function MoviesPage() {
  const [movies, setMovies] = useState<MovieView[]>([]);
  const [genre, setGenre] = useState("");
  const [query, setQuery] = useState("");
  const [link, setLink] = useState("");
  const [importing, setImporting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [sort, setSort] = useState<"latest" | "liked">("latest");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: "",
    genre: "Sci-Fi",
    rating: 8,
    review: "",
    posterUrl: "",
    sourceUrl: "",
    year: "",
    mediaType: "MOVIE",
  });

  async function load() {
    try {
      setMovies(await listMovies(genre || undefined, query || undefined));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load movies.");
    }
  }

  useEffect(() => {
    void load();
  }, [genre]);

  const sortedMovies = useMemo(
    () =>
      [...movies].sort((a, b) =>
        sort === "liked"
          ? b.likes - a.likes || a.title.localeCompare(b.title)
          : b.createdAt.localeCompare(a.createdAt)
      ),
    [movies, sort]
  );

  async function importLink() {
    if (!link.trim()) return;
    setImporting(true);
    try {
      const preview = await previewImport(link.trim());
      setForm((current) => ({
        ...current,
        title: preview.title || current.title,
        genre: preview.genre && GENRES.includes(preview.genre) ? preview.genre : current.genre,
        review: preview.description || current.review,
        posterUrl: preview.imageUrl || current.posterUrl,
        sourceUrl: preview.sourceUrl,
        year: preview.year ? String(preview.year) : current.year,
        mediaType: preview.type === "SERIES" ? "SERIES" : "MOVIE",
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
    setSaving(true);
    try {
      await createMovie({
        title: form.title,
        genre: form.genre,
        rating: form.rating,
        review: form.review,
        posterUrl: form.posterUrl || undefined,
        imageUrl: form.posterUrl || undefined,
        sourceUrl: form.sourceUrl || undefined,
        year: form.year ? Number(form.year) : undefined,
        mediaType: form.mediaType,
      });
      setForm({
        title: "",
        genre: "Sci-Fi",
        rating: 8,
        review: "",
        posterUrl: "",
        sourceUrl: "",
        year: "",
        mediaType: "MOVIE",
      });
      setLink("");
      setShowForm(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save that movie.");
    } finally {
      setSaving(false);
    }
  }

  function onLike(movie: MovieView) {
    void likeMovie(movie.id).then((updated) =>
      setMovies((current) => current.map((item) => (item.id === updated.id ? updated : item)))
    );
  }

  return (
    <div className="dashboard-feature">
      <span className="dashboard-eyebrow">✦ WATCH LIST ✦</span>
      <div className="dashboard-feature-header">
        <h1>Movies</h1>
        <button
          type="button"
          className="dashboard-feature-recommend"
          aria-expanded={showForm}
          aria-controls="movie-recommendation-form"
          onClick={() => setShowForm((current) => !current)}
        >
          {showForm ? "Close" : "Recommend"}
        </button>
      </div>
      {error && <p className="dashboard-feature-error">{error}</p>}

      <form id="movie-recommendation-form" className="dashboard-feature-form rec-form" hidden={!showForm} onSubmit={(event) => void onSubmit(event)}>
        <div>
          <h2 className="rec-form-title">Recommend a movie</h2>
          <p className="rec-form-hint">Start with a link or fill in the details yourself, then click Post recommendation.</p>
        </div>

        <div className="rec-form-section">
          <h3 className="rec-form-subtitle"><label htmlFor="movie-link">Quick add from a link</label></h3>
          <p className="rec-form-hint" id="movie-link-hint">
            Find the movie on{" "}<a className="rec-form-link" href="https://letterboxd.com/" target="_blank" rel="noopener noreferrer">Letterboxd</a>, copy its page link, paste it here and click Import link. The fields below fill in, and you can edit them before posting.
          </p>
          <div className="rec-form-import">
            <input
              id="movie-link"
              aria-describedby="movie-link-hint"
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
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
            />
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
            <span>Rating (1–10)</span>
            <input
              type="number"
              min={1}
              max={10}
              value={form.rating}
              onChange={(event) => setForm({ ...form, rating: Number(event.target.value) })}
            />
          </label>
          <label className="rec-field">
            <span>Poster image URL (optional)</span>
            <input
              placeholder="https://..."
              value={form.posterUrl}
              onChange={(event) => setForm({ ...form, posterUrl: event.target.value })}
            />
          </label>
          <label className="rec-field rec-field-full">
            <span>Your short review</span>
            <textarea
              required
              maxLength={800}
              placeholder="Tell the community what you thought of it."
              value={form.review}
              onChange={(event) => setForm({ ...form, review: event.target.value })}
            />
          </label>
        </div>

        <div className="rec-form-actions">
          <button type="button" className="dashboard-feature-cancel" onClick={() => setShowForm(false)}>
            Cancel
          </button>
          <button type="submit" className="rec-form-submit" disabled={saving}>
            {saving ? "Posting..." : "Post recommendation"}
          </button>
        </div>
      </form>

      {!showForm && (
        <>
          <div className="dashboard-feature-toolbar">
            <input
              placeholder="Search titles or reviews"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <select value={genre} onChange={(event) => setGenre(event.target.value)}>
              <option value="">All genres</option>
              {GENRES.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
            <button type="button" onClick={() => void load()}>
              Search
            </button>
          </div>

          {movies.length === 0 && !error ? (
            <p className="rec-empty">No movie recommendations yet.</p>
          ) : (
            <section className="rec-single-list">
              <div className="rec-list-header">
                <h2 className="rec-heading">Recommendations</h2>
                <div className="rec-sort" role="group" aria-label="Sort movies">
                  <button type="button" className={sort === "latest" ? "is-on" : ""} aria-pressed={sort === "latest"} onClick={() => setSort("latest")}>
                    Latest
                  </button>
                  <button type="button" className={sort === "liked" ? "is-on" : ""} aria-pressed={sort === "liked"} onClick={() => setSort("liked")}>
                    Most liked
                  </button>
                </div>
              </div>
              <ul className="rec-list">
                {sortedMovies.map((movie) => (
                  <MovieRow key={movie.id} movie={movie} onLike={onLike} />
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
