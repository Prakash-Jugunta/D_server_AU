import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import {
  createMovie,
  likeMovie,
  listMovies,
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

export default function MoviesPage() {
  const [movies, setMovies] = useState<MovieView[]>([]);
  const [genre, setGenre] = useState("");
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: "",
    genre: "Sci-Fi",
    rating: 8,
    review: "",
    posterUrl: "",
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

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      await createMovie({
        ...form,
        posterUrl: form.posterUrl || undefined,
      });
      setForm({ title: "", genre: "Sci-Fi", rating: 8, review: "", posterUrl: "" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save that movie.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="dashboard-feature">
      <span className="dashboard-eyebrow">✦ WATCH LIST ✦</span>
      <h1>Movies</h1>
      {error && <p className="dashboard-feature-error">{error}</p>}

      <form className="dashboard-feature-form" onSubmit={(event) => void onSubmit(event)}>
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
          onChange={(event) =>
            setForm({ ...form, rating: Number(event.target.value) })
          }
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

      <ul className="dashboard-feature-list">
        {movies.map((movie) => (
          <li key={movie.id}>
            <div>
              <strong>{movie.title}</strong>
              <span>
                {movie.genre} · {movie.rating}/10 · {movie.author.displayName}
              </span>
              <p>{movie.review}</p>
            </div>
            <button
              type="button"
              onClick={() =>
                void likeMovie(movie.id).then((updated) =>
                  setMovies((current) =>
                    current.map((item) => (item.id === updated.id ? updated : item))
                  )
                )
              }
            >
              {movie.likedByMe ? "Liked" : "Like"} · {movie.likes}
            </button>
          </li>
        ))}
        {movies.length === 0 && !error && <li className="is-empty">No movie recommendations yet.</li>}
      </ul>
    </div>
  );
}
