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

  const mostLiked = useMemo(
    () => [...movies].sort((a, b) => b.likes - a.likes || a.title.localeCompare(b.title)),
    [movies]
  );
  const latest = useMemo(
    () => [...movies].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [movies]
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
      <h1>Movies</h1>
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
          placeholder="Movie title"
          value={form.title}
          onChange={(event) => setForm({ ...form, title: event.target.value })}
        />
        <select
          value={form.genre}
          onChange={(event) => setForm({ ...form, genre: event.target.value })}
        >
          {GENRES.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
        <input
          type="number"
          min={1}
          max={10}
          value={form.rating}
          onChange={(event) => setForm({ ...form, rating: Number(event.target.value) })}
        />
        <input
          placeholder="Optional poster URL"
          value={form.posterUrl}
          onChange={(event) => setForm({ ...form, posterUrl: event.target.value })}
        />
        <textarea
          required
          maxLength={800}
          placeholder="Short review"
          value={form.review}
          onChange={(event) => setForm({ ...form, review: event.target.value })}
        />
        <button type="submit" disabled={saving}>
          {saving ? "Posting..." : "Post recommendation"}
        </button>
      </form>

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
        <div className="rec-columns">
          <section>
            <h2 className="rec-heading">Most Liked</h2>
            <ul className="rec-list">
              {mostLiked.map((movie) => (
                <MovieRow key={`liked-${movie.id}`} movie={movie} onLike={onLike} />
              ))}
            </ul>
          </section>
          <section>
            <h2 className="rec-heading">Latest Added</h2>
            <ul className="rec-list">
              {latest.map((movie) => (
                <MovieRow key={`latest-${movie.id}`} movie={movie} onLike={onLike} />
              ))}
            </ul>
          </section>
        </div>
      )}
    </div>
  );
}
