
import { useEffect, useState } from "react";
import "./DashBoard.css";
import { getCurrentUser, type DiscordUser } from "../services/authApi";

const snowflakes = Array.from({ length: 55 }, (_, i) => ({
  id: i,
  left: `${(i * 37) % 100}%`,
  delay: `${(i * 0.37) % 12}s`,
  duration: `${8 + (i % 9)}s`,
  size: `${3 + (i % 4)}px`,
}));

function DashBoard() {
  const [user, setUser] = useState<DiscordUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadProfile() {
      try {
        const data = await getCurrentUser();
        setUser(data);
      } 
catch (err) {
    if (err instanceof Error && err.message === "UNAUTHENTICATED") {
        window.location.href =
            "http://localhost:8080/oauth2/authorization/discord";
        return;
    }

    setError("Unable to load your Discord profile.");
    console.error(err);
}
      finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, []);

  return (
    <div className="member-dashboard">

      {/* Falling snow */}
      <div className="dashboard-snow" aria-hidden="true">
        {snowflakes.map((snow) => (
          <span
            key={snow.id}
            className="dashboard-snowflake"
            style={{
              left: snow.left,
              animationDelay: snow.delay,
              animationDuration: snow.duration,
              width: snow.size,
              height: snow.size,
            }}
          />
        ))}
      </div>

      {/* Christmas lights */}
      <div className="christmas-lights" aria-hidden="true">
        {Array.from({ length: 18 }, (_, i) => (
          <span key={i} className={`light light-${i % 4}`} />
        ))}
      </div>

      {/* Pine decorations */}
      <div className="pine-decoration pine-left">🌲</div>
      <div className="pine-decoration pine-right">🌲</div>

      <div className="dashboard-layout">

        <section className="dashboard-main">

          {/* Navigation */}
          <nav className="dashboard-nav">
            <a href="/">Home</a>
            <a href="/past-events">Past Events</a>
            <a href="/community">Community</a>
            <a href="/game">Game</a>
          </nav>

          {/* Greeting */}
          <main className="dashboard-greeting">

            <div className="christmas-ornaments" aria-hidden="true">
              <span>✦</span>
              <span>❄</span>
              <span>✧</span>
              <span>✦</span>
              <span>❄</span>
              <span>✧</span>
            </div>

            <div className="greeting-content">
              <span className="dashboard-eyebrow">
                ✦ YOUR COMMUNITY SPACE ✦
              </span>

              <h1>
                {loading
                  ? "Greetings!"
                  : user
                    ? `Welcome, ${user.globalName || user.username}!`
                    : "Greetings!"}
              </h1>

              <p>
                Welcome to our little corner of the internet.
              </p>

              <span className="greeting-decoration">❄</span>

              <div className="greeting-christmas-message">
                <span>🎄</span>
                <span>May your days be merry and bright</span>
                <span>🎁</span>
              </div>
            </div>

          </main>

        </section>

        {/* Discord profile */}
        <aside className="dashboard-profile">

          <div className="profile-content">

            {loading ? (
              <p>Loading your profile...</p>
            ) : error ? (
              <p>{error}</p>
            ) : user ? (
              <>
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt="Discord avatar"
                    className="discord-avatar"
                  />
                ) : (
                  <div className="profile-avatar-placeholder">
                    ✦
                  </div>
                )}

                <span className="dashboard-eyebrow">
                  VERIFIED MEMBER
                </span>

                <h2>{user.globalName || user.username}</h2>

                <p>@{user.username}</p>

                <div className="profile-details">
                  <p>Discord ID</p>
                  <span>{user.id}</span>
                </div>

                {user.email && (
                  <div className="profile-details">
                    <p>Email</p>
                    <span>{user.email}</span>
                  </div>
                )}
              </>
            ) : (
              <p>Profile information unavailable.</p>
            )}

            <div className="mini-christmas-tree">🎄</div>

            <p className="christmas-message">
              Wishing you a magical Christmas!
            </p>

            <div className="profile-decoration">
              ✨ ❄ ✨
            </div>

          </div>

        </aside>

      </div>
    </div>
  );
}

export default DashBoard;
