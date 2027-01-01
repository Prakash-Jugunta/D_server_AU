import NewYearScene from "../components/NewYearScene";
import NewYearGreeting from "../components/NewYearGreeting";
import { isNewYear, seasonal } from "../season";

import { useEffect, useRef, useState } from "react";
import type { PointerEvent } from "react";
import { ArrowLeft, Bell, ChevronRight, LogOut, MoreVertical, Shield, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import "./DashBoard.css";
import MoviesPage from "./MoviesPage";
import GameRecsPage from "./GameRecsPage";
import PlayPage from "./PlayPage";
import LeaderboardPage from "./LeaderboardPage";
import AdminPage from "./AdminPage";

import {
  devLogin,
  getCurrentUser,
  logout,
  API_BASE_URL,
  type DiscordUser,
} from "../services/authApi";
import { getHealth } from "../services/api";

import SilkypinGreetingCard from "../components/SilkypinGreetingCard";
import TreeGreetingCard from "../components/TreeGreetingCard";
import ViiGreetingCard from "../components/ViiGreetingCard";
import RoxxGreetingCard from "../components/RoxxGreetingCard";
import RuGreetingCard from "../components/RuGreetingCard";
import JkGreetingCard from "../components/JkGreetingCard";
import GamesHub from "../components/games/GamesHub";
import PortraitReveal from "../components/portraitReveal/PortraitReveal";
import GameErrorBoundary from "../components/games/GameErrorBoundary";
import LeaderGreetingCard from "../components/LeaderGreetingCard";
import QueenGreetingCard from "../components/QueenGreetingCard";
import { unlockLeaderAudio } from "../components/leaderGreetingAudio";
import JkHeartGreetingCard from "../components/JkHeartGreetingCard";
import { unlockJkAudio } from "../components/jkGreetingAudio";

const SILKYPIN_DISCORD_ID = "1474366921859399722";
const TREE_DISCORD_ID = "1113772343207141406";
const VII_DISCORD_ID = "839900141900922911";
const ROXX_DISCORD_ID = "1495085350710939670";
const RU_DISCORD_ID = "1387064264552087673";
const JK_DISCORD_ID = "863071631961620500";
const LEADER_DISCORD_ID = "1165706196729221301";
const QUEEN_DISCORD_ID = "1523702523305656370";
const LEADER_NAME = "Prakash";
const QUEEN_NAME = "Mikasa";
const JK_NAME = "JK";

const DEV_GREET_TARGETS = ["leader", "queen", "silkypin", "tree", "vii", "roxx", "ru", "jk"] as const;
type DevGreetTarget = (typeof DEV_GREET_TARGETS)[number];

function readDevGreet(): DevGreetTarget | null {
  if (!import.meta.env.DEV) return null;
  const value = new URLSearchParams(window.location.search).get("greet");
  return DEV_GREET_TARGETS.find((target) => target === value) ?? null;
}

type DashboardSection =
  | "home"
  | "events"
  | "community"
  | "game"
  | "movies"
  | "games"
  | "play"
  | "leaderboard";

function readHandoffSection(): DashboardSection {
  const stored = sessionStorage.getItem("lobby-dashboard-section");
  sessionStorage.removeItem("lobby-dashboard-section");
  if (
    stored === "movies" ||
    stored === "games" ||
    stored === "play" ||
    stored === "leaderboard"
  ) {
    return stored;
  }
  return "home";
}

const snowflakes = Array.from({ length: 55 }, (_, i) => ({
  id: i,
  left: `${(i * 37) % 100}%`,
  delay: `${(i * 0.37) % 12}s`,
  duration: `${8 + (i % 9)}s`,
  size: `${3 + (i % 4)}px`,
}));

function DashBoard({ adminRoute = false }: { adminRoute?: boolean }) {
  const [user, setUser] = useState<DiscordUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const [section, setSection] = useState<DashboardSection>(readHandoffSection);
  const activeSection = adminRoute ? "admin" : section;
  function setActiveSection(next: DashboardSection) {
    setSection(next);
    if (adminRoute) navigate("/dashboard");
  }
  const [loggingOut, setLoggingOut] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [selectedCommunityNotification, setSelectedCommunityNotification] = useState<"notification-1" | "notification-2" | null>(null);

  // Greeting popup
  const [greetingOpen, setGreetingOpen] = useState(false);
  const [cardOpened, setCardOpened] = useState(false);

  // Draggable letter for the default greeting
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const dragStartY = useRef(0);
  const currentDragOffset = useRef(0);
  const moreMenuRef = useRef<HTMLDivElement | null>(null);

  // Identify the logged-in member. DEV ?greet= overrides the greeting only.
  const devGreet = readDevGreet();
  const isLeader = devGreet ? devGreet === "leader" : user?.id === LEADER_DISCORD_ID;
  const isQueen = devGreet ? devGreet === "queen" : user?.id === QUEEN_DISCORD_ID;
  const isSilkypin = devGreet ? devGreet === "silkypin" : user?.id === SILKYPIN_DISCORD_ID;
  const isTree = devGreet ? devGreet === "tree" : user?.id === TREE_DISCORD_ID;
  const isVii = devGreet ? devGreet === "vii" : user?.id === VII_DISCORD_ID;
  const isRoxx = devGreet ? devGreet === "roxx" : user?.id === ROXX_DISCORD_ID;
  const isRu = devGreet ? devGreet === "ru" : user?.id === RU_DISCORD_ID;
  const isJk = devGreet ? devGreet === "jk" : user?.id === JK_DISCORD_ID;

  // Load Discord profile
  useEffect(() => {
    async function loadProfile() {
      try {
        if (import.meta.env.DEV) {
          const requested = new URLSearchParams(window.location.search).get("devRole");
          if (requested) {
            const role =
              requested === "member" || requested === "tree" || requested === "vii" || requested === "jk"
                ? requested
                : "admin";
            await devLogin(role);
          }
        }
        const data = await getCurrentUser();
        setUser(data);
      } catch (err) {
        if (
          err instanceof Error &&
          err.message === "UNAUTHENTICATED"
        ) {
          if (import.meta.env.DEV) {
            try {
              const requested = new URLSearchParams(window.location.search).get("devRole");
              const role =
                requested === "member" || requested === "tree" || requested === "vii" || requested === "jk"
                  ? requested
                  : "admin";
              await devLogin(role);
              const data = await getCurrentUser();
              setUser(data);
              return;
            } catch {
              // Fall through to Discord login when the local backend is not in dev mode.
            }
          }
          const health = await getHealth().catch(() => null);
          window.location.href = health?.idLoginEnabled
            ? "/#id-login"
            : `${API_BASE_URL}/oauth2/authorization/discord`;
          return;
        }

        setError("Unable to load your Discord profile.");
        console.error(err);
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, []);

  useEffect(() => {
    if (!menuOpen) return;

    function closeMenu(event: MouseEvent | KeyboardEvent) {
      if (event instanceof KeyboardEvent) {
        if (event.key === "Escape") setMenuOpen(false);
        return;
      }
      if (moreMenuRef.current && !moreMenuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", closeMenu);
    document.addEventListener("keydown", closeMenu);
    return () => {
      document.removeEventListener("mousedown", closeMenu);
      document.removeEventListener("keydown", closeMenu);
    };
  }, [menuOpen]);

  // Sign out of the Spring Security session
  const handleLogout = async () => {
    const confirmed = window.confirm("Are you sure you want to log out?");
    if (!confirmed || loggingOut) return;

    setLoggingOut(true);

    try {
      await logout();
      window.location.href = "/";
    } catch (err) {
      console.error(err);
      window.alert("Unable to log out right now. Please try again.");
      setLoggingOut(false);
    }
  };

  // Open greeting popup
  const openGreeting = () => {
    if (isLeader || isQueen) unlockLeaderAudio();
    if (isJk) {
      unlockJkAudio();
      queueMicrotask(() => {
        const video = document.querySelector<HTMLVideoElement>("video.jk-video");
        if (!video) return;
        video.muted = true;
        void video.play().catch(() => undefined);
      });
    }
    if (isLeader) {
      queueMicrotask(() => {
        const video = document.querySelector<HTMLVideoElement>("video.leader-video");
        if (!video) return;
        video.muted = true;
        void video.play().catch(() => undefined);
      });
    }
    setGreetingOpen(true);
    setCardOpened(false);
    setDragOffset(0);
    currentDragOffset.current = 0;
    setIsDragging(false);
  };

  // Close greeting popup
  const closeGreeting = () => {
    setGreetingOpen(false);
    setCardOpened(false);
    setDragOffset(0);
    currentDragOffset.current = 0;
    setIsDragging(false);
  };

  // Drag begins
  const handleDragStart = (e: PointerEvent<HTMLDivElement>) => {
    if (cardOpened) return;

    dragStartY.current = e.clientY;
    currentDragOffset.current = 0;

    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  // Letter follows pointer
  const handleDragMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!isDragging || cardOpened) return;

    const distance = e.clientY - dragStartY.current;

    // Only allow upward movement
    const offset = Math.max(-220, Math.min(0, distance));

    currentDragOffset.current = offset;
    setDragOffset(offset);
  };

  // Drag ends
  const handleDragEnd = () => {
    if (!isDragging) return;

    setIsDragging(false);

    if (currentDragOffset.current < -100) {
      setCardOpened(true);
      setDragOffset(0);
    } else {
      setDragOffset(0);
      currentDragOffset.current = 0;
    }
  };

  // Button alternative to dragging
  const handleOpenCard = () => {
    setCardOpened(true);
    setDragOffset(0);
    currentDragOffset.current = 0;
  };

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
      <div className="pine-decoration pine-left">{seasonal("🌲")}</div>
      <div className="pine-decoration pine-right">{seasonal("🌲")}</div>

      {/* Christmas notification */}
      <button
        className="greeting-notification"
        onClick={openGreeting}
        aria-label={seasonal("Open your Christmas greeting")}
      >
        <Bell size={19} />
        <span>{seasonal("You have a Christmas greeting!")}</span>
        <span className="notification-dot">1</span>
      </button>

      <div className="dashboard-layout">

        {/* Main dashboard */}
        <section className="dashboard-main">

          {/* Navigation: switches only the main content panel */}
          <nav className="dashboard-nav" aria-label="Dashboard sections">
            <button
              type="button"
              className={activeSection === "home" ? "active" : ""}
              aria-current={activeSection === "home" ? "page" : undefined}
              onClick={() => setActiveSection("home")}
            >
              Home
            </button>
            <button
              type="button"
              className={activeSection === "events" ? "active" : ""}
              aria-current={activeSection === "events" ? "page" : undefined}
              onClick={() => setActiveSection("events")}
            >
              Past Events
            </button>
            <button
              type="button"
              className={activeSection === "community" ? "active" : ""}
              aria-current={activeSection === "community" ? "page" : undefined}
              onClick={() => setActiveSection("community")}
            >
              Community
            </button>
            <button
              type="button"
              className={activeSection === "game" ? "active" : ""}
              aria-current={activeSection === "game" ? "page" : undefined}
              onClick={() => setActiveSection("game")}
            >
              Game
            </button>

            {user?.admin && (
              <button
                type="button"
                className={adminRoute ? "dashboard-admin active" : "dashboard-admin"}
                aria-current={adminRoute ? "page" : undefined}
                onClick={() => navigate("/dashboard/admin")}
              >
                <Shield size={16} aria-hidden="true" />
                Admin
              </button>
            )}

            <div className="dashboard-more" ref={moreMenuRef}>
              <button
                type="button"
                className="dashboard-more-button"
                aria-label="More features"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((open) => !open)}
              >
                <MoreVertical size={18} aria-hidden="true" />
              </button>
              {menuOpen && (
                <div className="dashboard-more-menu" role="menu">
                  <button type="button" role="menuitem" onClick={() => { setActiveSection("movies"); setMenuOpen(false); }}>Movies</button>
                  <button type="button" role="menuitem" onClick={() => { setActiveSection("games"); setMenuOpen(false); }}>Game recommendations</button>
                  <button type="button" role="menuitem" onClick={() => { setActiveSection("play"); setMenuOpen(false); }}>Connect Four</button>
                  <button type="button" role="menuitem" onClick={() => { setActiveSection("leaderboard"); setMenuOpen(false); }}>Leaderboard</button>
                </div>
              )}
            </div>

            <button
              type="button"
              className="dashboard-logout-button"
              onClick={handleLogout}
              disabled={loggingOut}
              aria-label="Log out"
              title="Log out"
            >
              <LogOut size={18} aria-hidden="true" />
            </button>
          </nav>

          {/* One content panel. The profile sidebar and dashboard shell stay fixed. */}
          <main className="dashboard-greeting" aria-live="polite">
            <div className="christmas-ornaments" aria-hidden="true">
              <span>✦</span>
              <span>{seasonal("❄")}</span>
              <span>✧</span>
              <span>✦</span>
              <span>{seasonal("❄")}</span>
              <span>✧</span>
            </div>

            {activeSection === "home" && (
              <div className="greeting-content section-content" key="home">
                <span className="dashboard-eyebrow">✦ YOUR COMMUNITY SPACE ✦</span>
                <h1>
                  {loading
                    ? "Greetings!"
                    : user
                      ? `Welcome, ${user.globalName || user.username}!`
                      : "Greetings!"}
                </h1>
                <p>Welcome to our little corner of the internet.</p>
                {isNewYear ? <NewYearScene /> : (
                  <>
                    <span className="greeting-decoration">❄</span>
                    <div className="greeting-christmas-message">
                      <span>🎄</span>
                      <span>May your days be merry and bright</span>
                      <span>🎁</span>
                    </div>
                  </>
                )}
              </div>
            )}

            {activeSection === "events" && (
              <div className="greeting-content section-content" key="events">
                <span className="dashboard-eyebrow">✦ THE GOOD TIMES ✦</span>
                <h1>Past Events</h1>
                <p>A little collection of the moments, laughs and memories we've made together.</p>
                <div className="section-status"><span>✧</span> Event memories are coming soon.</div>
              </div>
            )}

            {activeSection === "community" && (
              <div className="greeting-content section-content community-content" key="community">
                <div className="community-breadcrumb" aria-label="Community navigation">
                  <button
                    type="button"
                    className={!selectedCommunityNotification ? "is-current" : ""}
                    onClick={() => setSelectedCommunityNotification(null)}
                    aria-current={!selectedCommunityNotification ? "page" : undefined}
                  >
                    Community
                  </button>

                  {selectedCommunityNotification && (
                    <>
                      <ChevronRight size={15} aria-hidden="true" />
                      <span aria-current="page">
                        Notification 1
                      </span>
                    </>
                  )}
                </div>

                {!selectedCommunityNotification ? (
                  <>
                    <span className="dashboard-eyebrow">✦ OUR LITTLE CORNER ✦</span>
                    <h1>The Community</h1>
                    <p>A space for the people who make this server feel like home.</p>

                    <div className="community-notification-list">
                      <button
                        type="button"
                        className="community-notification-item"
                        onClick={() => setSelectedCommunityNotification("notification-1")}
                      >
                        <span className="community-notification-icon">
                          <Bell size={19} aria-hidden="true" />
                        </span>
                        <span className="community-notification-copy">
                          <strong>Notification 1</strong>
                          <small>Your first community announcement.</small>
                        </span>
                        <ChevronRight className="community-notification-arrow" size={19} aria-hidden="true" />
                      </button>
                    </div>
                  </>
                ) : (
                  <article className="community-notification-detail">
                    <span className="dashboard-eyebrow">✦ COMMUNITY NOTICE ✦</span>
                    <h1>
                      A Little Something for Our Community ❤️
                    </h1>
                    <p>
                      {`Hello, guys!

First of all, thank you for being a part of this server.

It's hard to believe that we first met through Among Us and have now spent more than eight months together, sharing our thoughts, playing games, having conversations, and creating countless memories.

To make those moments even more special, we're introducing this website exclusively for our server!

The website is still under construction. A lot of time, effort, and dedication have gone into building it, and there are many more exciting features yet to be rolled out that will make it truly unique.

This platform is dedicated entirely to our server members. With the security measures we've implemented, people outside our server won't be able to access it.

Interestingly, this entire idea started as a random thought on December 22. What began as a simple idea turned into hours of planning, coding, and effort to bring it to life.

But remember, this is just Step One.

This website isn't just mine, and it isn't just yours. It's ours. It's our responsibility to take this forward, contribute to it, and keep this little corner of the internet alive.

Here's to more games, more conversations, more memories, and many more months together!

Welcome to our little corner of the internet. ❤️

And a special thanks to JK for his infinite enthusiasm (and, of course, infinite horniness) for this website — you helped make it happen!`}
                    </p>
                    <button
                      type="button"
                      className="community-back-button"
                      onClick={() => setSelectedCommunityNotification(null)}
                    >
                      <ArrowLeft size={16} aria-hidden="true" />
                      Back to Community
                    </button>
                  </article>
                )}
              </div>
            )}

            {activeSection === "game" && (
              <div className="greeting-content section-content game-content" key="game">
                <div className="dashboard-game-panel">
                  <GameErrorBoundary>
                    <GamesHub avatarUrl={user?.avatarUrl ?? undefined} />
                  </GameErrorBoundary>
                </div>
              </div>
            )}

            {activeSection === "movies" && (
              <div className="greeting-content section-content" key="movies">
                <MoviesPage />
              </div>
            )}

            {activeSection === "games" && (
              <div className="greeting-content section-content" key="games">
                <GameRecsPage />
              </div>
            )}

            {activeSection === "play" && (
              <div className="greeting-content section-content" key="play">
                <PlayPage />
              </div>
            )}

            {activeSection === "leaderboard" && (
              <div className="greeting-content section-content" key="leaderboard">
                <LeaderboardPage />
              </div>
            )}

            {adminRoute && (
              <div className="greeting-content section-content" key="admin">
                {user?.admin ? <AdminPage /> : (
                  <>
                    <h1>Admin portal</h1>
                    <p>{loading ? "Checking admin access…" : error ||
                      "This Discord account doesn’t have admin access. Select Home to return to the lobby."}</p>
                  </>
                )}
              </div>
            )}
          </main>
        </section>

        {/* Right sidebar: profile stays on top; the game reminder sits below it. */}
        <div className="dashboard-sidebar">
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

                <h2>
                  {user.globalName || user.username}
                </h2>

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

            {!isNewYear && <div className="mini-christmas-tree">🎄</div>}

            <p className="christmas-message">
              {seasonal("Wishing you a magical Christmas!")}
            </p>

            <div className="profile-decoration">
              {seasonal("✨ ❄ ✨")}
            </div>

          </div>
          </aside>

          {activeSection === "game" && (
            <section className="game-break-card" aria-label="A reminder to take a break">
              <span className="game-break-icon" aria-hidden="true">✦</span>
              <span className="game-break-eyebrow">A LITTLE REMINDER</span>
              <h2>Take a little time for yourself.</h2>
              <p>
                Life gets busy. Step away from the usual routine, play a small
                game, and enjoy a few moments just for you.
              </p>
              <div className="game-break-footer">
                Relax <span>·</span> Play <span>·</span> Recharge
              </div>
            </section>
          )}
        </div>

      </div>

      {/* =====================================
          SEASONAL GREETING POPUP
      ===================================== */}

      {greetingOpen && isLeader && (
        <LeaderGreetingCard
          name={LEADER_NAME}
          onClose={closeGreeting}
        />
      )}
      {greetingOpen && !isLeader && isQueen && (
        <QueenGreetingCard
          name={QUEEN_NAME}
          onClose={closeGreeting}
        />
      )}
      {greetingOpen && !isLeader && !isQueen && isJk && (
        <JkHeartGreetingCard
          name={JK_NAME}
          avatarUrl={user?.avatarUrl ?? null}
          onClose={closeGreeting}
        />
      )}
      {greetingOpen && !isLeader && !isQueen && !isJk && isNewYear && (
        <NewYearGreeting
          member={isSilkypin ? "silkypin" : isTree ? "tree" : isVii ? "vii"
            : isRoxx ? "roxx" : isRu ? "ru" : isJk ? "jk" : "everyone"}
          name={user?.globalName || user?.username || "Friend"}
          onClose={closeGreeting}
        />
      )}
      {greetingOpen && !isLeader && !isQueen && !isJk && !isNewYear && (
        <div
          className="greeting-overlay"
          onClick={closeGreeting}
        >

          <div
            className={`greeting-modal ${
              isSilkypin
                ? "silkypin-modal"
                : isTree
                  ? "tree-modal"
                  : isVii
                    ? "vii-modal"
                    : isRoxx
                      ? "roxx-modal"
                      : isRu
                        ? "ru-modal"
                        : isJk
                          ? "jk-modal"
                          : ""
            }`}
            onClick={(event) => event.stopPropagation()}
          >

            {/* Close button */}
            <button
              className="greeting-close"
              onClick={closeGreeting}
              aria-label="Close greeting"
            >
              <X size={22} />
            </button>

            {/* MEMBER 1: SILKYPIN */}
            {isSilkypin ? (
              <SilkypinGreetingCard />

            ) : isTree ? (

              /* MEMBER 2: TREE */
              <TreeGreetingCard />

            ) : isVii ? (

              /* MEMBER 3: VII */
              <ViiGreetingCard />

            ) : isRoxx ? (

              /* MEMBER 4: ROXX */
              <RoxxGreetingCard />

            ) : isRu ? (

              /* MEMBER 5: RU */
              <RuGreetingCard />

            ) : isJk ? (

              /* MEMBER 6: JK */
              <JkGreetingCard />

            ) : (

              /* DEFAULT GREETING FOR EVERYONE ELSE */
              <>
                <div className="modal-snow">
                  {seasonal("❄ ✦ ❄ ✧ ❄")}
                </div>

                <span className="modal-eyebrow">
                  {seasonal("A LITTLE CHRISTMAS SURPRISE")}
                </span>

                <h2>
                  {seasonal("You've got a greeting! 🎄")}
                </h2>

                {/* Envelope scene */}
                <div
                  className={`envelope-scene ${
                    cardOpened ? "is-open" : ""
                  }`}
                >

                  <div className="envelope">

                    {/* Letter */}
                    <div
                      className={`envelope-letter ${
                        isDragging ? "is-dragging" : ""
                      }`}
                      onPointerDown={handleDragStart}
                      onPointerMove={handleDragMove}
                      onPointerUp={handleDragEnd}
                      onPointerCancel={handleDragEnd}
                      style={
                        !cardOpened && dragOffset !== 0
                          ? {
                              transform: `translateY(${dragOffset}px)`,
                            }
                          : undefined
                      }
                    >

                      {!cardOpened ? (
                        <>
                          <div className="letter-lines">
                            <span />
                            <span />
                            <span />
                            <span />
                            <span />
                          </div>

                          <span className="letter-hint">
                            A little surprise...
                          </span>
                        </>
                      ) : (
                        <div className="letter-greeting">

                          <span className="letter-holiday">
                            {seasonal("❄ MERRY CHRISTMAS ❄")}
                          </span>

                          <h2>
                            Dear{" "}
                            {user?.globalName ||
                              user?.username ||
                              "Friend"},
                          </h2>

                          <p>
                            {seasonal("May your Christmas be filled with")}
                            laughter, happiness and unforgettable
                            memories.
                          </p>

                          <p>
                            Thank you for being a part of our
                            little community. Here's to many
                            more wonderful moments together!
                          </p>

                          <div className="letter-signature">
                            With love, your community ❤️
                          </div>

                          <span className="letter-tree">
                            {seasonal("🎄")}
                          </span>

                        </div>
                      )}

                    </div>

                    {/* Envelope body */}
                    <div className="envelope-back" />
                    <div className="envelope-front" />

                    {/* Envelope flap */}
                    <div className="envelope-flap" />

                    {/* Sparkles */}
                    <span className="envelope-sparkle sparkle-one">
                      ✦
                    </span>

                    <span className="envelope-sparkle sparkle-two">
                      ✧
                    </span>

                    {/* Decorative pencils */}
                    <div className="envelope-pencil pencil-left">
                      ✏️
                    </div>

                    <div className="envelope-pencil pencil-right">
                      ✏️
                    </div>

                  </div>

                  {/* Open card button */}
                  {!cardOpened ? (
                    <button
                      className="envelope-open-button"
                      onClick={handleOpenCard}
                    >
                      {seasonal("Open your Christmas letter ✨")}
                    </button>
                  ) : (
                    <p className="envelope-footer">
                      {seasonal("A little Christmas magic, just for you. 🎁")}
                    </p>
                  )}

                </div>

                <p className="modal-footer">
                  {seasonal("Made with ❤️ and a little Christmas magic.")}
                </p>
              </>
            )}

          </div>
        </div>
      )}

      {user && <PortraitReveal userId={user.id} avatarUrl={user.avatarUrl} />}

    </div>
  );
}

export default DashBoard;
