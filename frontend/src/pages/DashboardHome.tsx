import { Link, useOutletContext } from "react-router-dom";
import type { DiscordUser } from "../services/authApi";
import DashBoard from "./DashBoard";

export default function DashboardHome() {
  const { user } = useOutletContext<{ user: DiscordUser | null }>();

  return (
    <div>
      <div className="page-hero">
        <span className="lobby-kicker">MEMBER DASHBOARD</span>
        <h1>Welcome back{user ? `, ${user.globalName || user.username}` : ""}.</h1>
        <p>
          Movies, game nights, Connect Four, and the original lobby greeting all
          live here now.
        </p>
      </div>

      <div className="home-grid" style={{ marginBottom: 22 }}>
        <section className="panel">
          <h2>Tonight in the lobby</h2>
          <p className="muted">
            Jump into a live Connect Four room, drop a movie the squad should
            watch, or recommend the next game night.
          </p>
          <div className="quick-links" style={{ marginTop: 16 }}>
            <Link to="/dashboard/play">Create or join a Connect Four room</Link>
            <Link to="/dashboard/movies">Browse movie recommendations</Link>
            <Link to="/dashboard/games">Open the game recommendation board</Link>
          </div>
        </section>
        <section className="panel">
          <h2>Your Discord card</h2>
          <div className="author-row" style={{ marginTop: 12 }}>
            {user?.avatarUrl ? (
              <img src={user.avatarUrl} alt="" />
            ) : (
              <div className="avatar-fallback">✦</div>
            )}
            <div>
              <strong>{user?.globalName || user?.username}</strong>
              <div className="muted">{user?.id}</div>
            </div>
          </div>
        </section>
      </div>

      <div className="legacy-home">
        <DashBoard embedded />
      </div>
    </div>
  );
}
