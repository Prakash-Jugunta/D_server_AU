import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { Heart } from "lucide-react";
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

  const visible = useMemo(() => movies, [movies]);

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
    <div>
      <div className="page-hero">
        <span className="lobby-kicker">WATCH LIST</span>
        <h1>Movie recommendations</h1>
        <p>Post a film, search the board, and upvote the ones the squad should queue next.</p>
      </div>

      {error && <div className="banner">{error}</div>}

      <form className="panel form-grid" onSubmit={(event) => void onSubmit(event)}>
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
          className="full"
          required
          maxLength={800}
          placeholder="Short review"
          value={form.review}
          onChange={(event) => setForm({ ...form, review: event.target.value })}
        />
        <button className="btn" disabled={saving} type="submit">
          {saving ? "Posting..." : "Post recommendation"}
        </button>
      </form>

      <div className="toolbar">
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
        <button className="btn-secondary" type="button" onClick={() => void load()}>
          Search
        </button>
      </div>

      <div className="card-grid">
        {visible.map((movie) => (
          <article className="lobby-card" key={movie.id}>
            <div
              className="movie-poster"
              style={
                movie.posterUrl
                  ? { backgroundImage: `url(${movie.posterUrl})` }
                  : undefined
              }
            >
              {!movie.posterUrl && <span>{movie.title}</span>}
            </div>
            <div className="meta-row">
              <span className="pill">{movie.genre}</span>
              <span className="pill">{movie.rating}/10</span>
            </div>
            <h3>{movie.title}</h3>
            <p className="muted">{movie.review}</p>
            <div className="author-row">
              {movie.author.avatarUrl ? (
                <img src={movie.author.avatarUrl} alt="" />
              ) : (
                <div className="avatar-fallback">✦</div>
              )}
              <span>{movie.author.displayName}</span>
              <button
                className="btn-secondary"
                type="button"
                onClick={() =>
                  void likeMovie(movie.id).then((updated) =>
                    setMovies((current) =>
                      current.map((item) => (item.id === updated.id ? updated : item))
                    )
                  )
                }
              >
                <Heart size={15} fill={movie.likedByMe ? "currentColor" : "none"} />
                {movie.likes}
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
