import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  Clapperboard,
  Gamepad2,
  Home,
  LogOut,
  Shield,
  Swords,
  Trophy,
} from "lucide-react";
import {
  API_BASE_URL,
  devLogin,
  getCurrentUser,
  logout,
  type DiscordUser,
} from "../services/authApi";
import { getHealth, type HealthStatus } from "../services/api";
import "../styles/lobby.css";

const SERVER_ICON =
  "https://cdn.discordapp.com/icons/1493643162210668644/f3683c3547d0047e82c3aec62b2abd1b.webp?size=1280";

export default function DashboardLayout() {
  const navigate = useNavigate();
  const [user, setUser] = useState<DiscordUser | null>(null);
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const [profile, status] = await Promise.all([
          getCurrentUser(),
          getHealth().catch(() => null),
        ]);
        if (!active) return;
        setUser(profile);
        setHealth(status);
      } catch (err) {
        if (err instanceof Error && err.message === "UNAUTHENTICATED") {
          if (import.meta.env.DEV) {
            try {
              await devLogin("admin");
              const profile = await getCurrentUser();
              if (active) {
                setUser(profile);
                setError(null);
              }
              return;
            } catch {
              // Fall through to Discord login when the local backend is not in dev mode.
            }
          }
          const status = await getHealth().catch(() => null);
          window.location.href = status?.idLoginEnabled
            ? "/#id-login"
            : `${API_BASE_URL}/oauth2/authorization/discord`;
          return;
        }
        if (active) {
          setError("Unable to load your Discord profile.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, []);

  async function handleLogout() {
    if (!window.confirm("Are you sure you want to log out?")) return;
    try {
      await logout();
      navigate("/");
    } catch {
      window.alert("Unable to log out right now. Please try again.");
    }
  }

  if (loading) {
    return (
      <div className="lobby-shell">
        <main className="lobby-main">
          <p className="muted">Opening the lobby...</p>
        </main>
      </div>
    );
  }

  return (
    <div className="lobby-shell">
      <aside className="lobby-sidebar">
        <a className="lobby-brand" href="/">
          <img src={SERVER_ICON} alt="The Lobby server icon" />
          <span>
            <strong>THE LOBBY</strong>
            <small>ANYTHING BUT AMONG US</small>
          </span>
        </a>

        <nav className="lobby-nav" aria-label="Dashboard">
          <NavLink to="/dashboard" end>
            <Home size={18} /> Home
          </NavLink>
          <NavLink to="/dashboard/movies">
            <Clapperboard size={18} /> Movies
          </NavLink>
          <NavLink to="/dashboard/games">
            <Gamepad2 size={18} /> Game recs
          </NavLink>
          <NavLink to="/dashboard/play">
            <Swords size={18} /> Connect Four
          </NavLink>
          <NavLink to="/dashboard/leaderboard">
            <Trophy size={18} /> Leaderboard
          </NavLink>
          {user?.admin && (
            <NavLink to="/dashboard/admin">
              <Shield size={18} /> Admin
            </NavLink>
          )}
          <button type="button" onClick={() => void handleLogout()}>
            <LogOut size={18} /> Log out
          </button>
        </nav>

        <div className="lobby-userchip">
          {user?.avatarUrl ? (
            <img src={user.avatarUrl} alt="" />
          ) : (
            <div className="avatar-fallback">✦</div>
          )}
          <div>
            <strong>{user?.globalName || user?.username || "Member"}</strong>
            <div className="muted">@{user?.username || "discord"}</div>
          </div>
        </div>
      </aside>

      <main className="lobby-main">
        <p>
          <Link to="/dashboard">Back to dashboard</Link>
        </p>
        {health && !health.databaseReachable && (
          <div className="banner">{health.message}</div>
        )}
        {error && <div className="banner">{error}</div>}
        <Outlet context={{ user }} />
      </main>
    </div>
  );
}
