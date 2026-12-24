import { useState } from "react";
import {
  Activity,
  ArrowUpRight,
  CalendarDays,
  ChevronRight,
  Gamepad2,
  Gift,
  Heart,
  MessagesSquare,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Star,
  Trophy,
  Users,
  X,
} from "lucide-react";

import { Routes, Route } from "react-router-dom";
// @ts-expect-error AccessDenied is a JSX module without a declaration file.
import AccessDenied from "./pages/AccessDenied";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import "./App.css";
import Dashboard from "./pages/DashBoard";

const activityData = [
  { day: "Mon", messages: 42 },
  { day: "Tue", messages: 75 },
  { day: "Wed", messages: 58 },
  { day: "Thu", messages: 112 },
  { day: "Fri", messages: 93 },
  { day: "Sat", messages: 158 },
  { day: "Sun", messages: 124 },
];

const stats = [
  {
    label: "Server age",
    value: "2y 184d",
    helper: "A lot of memories already",
    icon: CalendarDays,
    color: "violet",
  },
  {
    label: "Total messages",
    value: "48,291",
    helper: "And counting...",
    icon: MessagesSquare,
    color: "blue",
  },
  {
    label: "Our crew",
    value: "12",
    helper: "The people behind the chaos",
    icon: Users,
    color: "green",
  },
  {
    label: "Daily average",
    value: "137",
    helper: "Messages per day",
    icon: Activity,
    color: "orange",
  },
];

const leaderboard = [
  { name: "Player One", title: "The Chatterbox", messages: "4,250", initials: "P1" },
  { name: "Player Two", title: "Clutch Master", messages: "3,180", initials: "P2" },
  { name: "Player Three", title: "The Night Owl", messages: "2,750", initials: "P3" },
  { name: "Player Four", title: "The Chaos Maker", messages: "1,920", initials: "P4" },
];

const memories = [
  {
    icon: "🎮",
    title: "One more game?",
    description: "The game sessions that were supposed to last 15 minutes.",
  },
  {
    icon: "😂",
    title: "Uncontrollable chaos",
    description: "The moments when absolutely nothing went according to plan.",
  },
  {
    icon: "🌙",
    title: "Late night talks",
    description: "Random conversations that somehow became unforgettable.",
  },
];

function HomePage() {
  const [giftOpen, setGiftOpen] = useState(false);

  return (
    <div className="app-shell" id="top">
      <div className="snow-layer" aria-hidden="true">
        {Array.from({ length: 24 }, (_, index) => (
          <span
            className="snowflake"
            key={index}
            style={{
              left: `${(index * 37) % 100}%`,
              animationDelay: `${(index % 8) * -1.7}s`,
              animationDuration: `${9 + (index % 6)}s`,
              opacity: 0.25 + (index % 5) * 0.12,
            }}
          />
        ))}
      </div>

      <header className="navbar">
        <a className="brand" href="#top">
          <span className="brand-icon">
            <Gamepad2 size={23} />
          </span>
          <span>
            THE LOBBY
            <small>OUR LITTLE CORNER OF THE INTERNET</small>
          </span>
        </a>

        <nav className="nav-links">
          <a href="#overview">Overview</a>
          <a href="#activity">Activity</a>
          <a href="#crew">The crew</a>
          <a href="#memories">Memories</a>
        </nav>

        <a className="nav-cta" href="#christmas">
          <Snowflake size={16} />
          Christmas 2026
        </a>
      </header>

      <main className="main-content">
        {/* HERO */}
        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow">
              <Sparkles size={15} />
              DECEMBER 25 · CHRISTMAS EDITION
            </div>

            <h1>
              Different places.
              <br />
              <span>One squad.</span>
            </h1>

            <p className="hero-subtitle">
              A little corner of the internet made for the people,
              games and memories that bring us together.
            </p>

            <div className="welcome-card">
              <div className="welcome-avatar">
                <Gamepad2 size={24} />
              </div>

              <div>
                <span className="welcome-label">YOUR PERSONAL LOBBY</span>
                <h2>
                  Merry Christmas, <span>Player!</span> 🎄
                </h2>
                <p>Your story with the squad continues here.</p>
              </div>
            </div>

<div className="hero-actions">
  <a className="primary-button" href="#overview">
    Explore our lobby
    <ArrowUpRight size={17} />
  </a>

  <a className="secondary-button" href="#memories">
    Our memories
    <Heart size={16} />
  </a>

  <button
    className="discord-login-button"
    onClick={() => {
      window.location.href =
        "http://localhost:8080/oauth2/authorization/discord";
    }}
  >
    <MessagesSquare size={17} />
    Login with Discord
  </button>
</div>

          </div>

          <div className="hero-art">
            <div className="glow-orb" />

            <div className="season-card">
              <div className="season-top">
                <span className="live-dot" />
                THE LOBBY IS YOURS
                <Sparkles size={16} />
              </div>

              <div className="christmas-scene">
                <span className="scene-star star-one">✦</span>
                <span className="scene-star star-two">✧</span>
                <span className="scene-star star-three">✦</span>

                <div className="moon">☾</div>
                <div className="tree">🎄</div>
                <div className="gifts">🎁 🎁</div>
                <div className="scene-ground" />
              </div>

              <div className="season-bottom">
                <div>
                  <span className="small-label">A SPECIAL DAY</span>
                  <h3>Christmas together</h3>
                  <p>December 25, 2026</p>
                </div>
                <div className="season-icon">
                  <Snowflake size={25} />
                </div>
              </div>
            </div>

            <div className="floating-note note-top">
              <Star size={15} />
              Made for the squad
            </div>

            <div className="floating-note note-bottom">
              <Heart size={15} />
              Stay a little longer
            </div>
          </div>
        </section>

        {/* OVERVIEW */}
        <section className="section" id="overview">
          <div className="section-heading">
            <div>
              <span className="section-kicker">THE NUMBERS BEHIND THE CHAOS</span>
              <h2>Our little universe</h2>
              <p>A glimpse of what our community looks like.</p>
            </div>

            <span className="sample-badge">
              <span />
              SAMPLE DATA
            </span>
          </div>

          <div className="stats-grid">
            {stats.map((stat) => {
              const Icon = stat.icon;

              return (
                <article className="stat-card" key={stat.label}>
                  <div className={`stat-icon ${stat.color}`}>
                    <Icon size={21} />
                  </div>

                  <span className="stat-label">{stat.label}</span>
                  <strong className="stat-value">{stat.value}</strong>
                  <span className="stat-helper">{stat.helper}</span>
                </article>
              );
            })}
          </div>
        </section>

        {/* ACTIVITY */}
        <section className="section" id="activity">
          <div className="section-heading">
            <div>
              <span className="section-kicker">THE DAILY CHAOS</span>
              <h2>Server activity</h2>
              <p>When does our little corner get busy?</p>
            </div>
          </div>

          <div className="analytics-grid">
            <article className="panel activity-panel">
              <div className="panel-heading">
                <div>
                  <h3>Messages throughout the week</h3>
                  <p>Illustrative daily message counts</p>
                </div>
                <span className="panel-icon">
                  <Activity size={19} />
                </span>
              </div>

              <div className="chart-area">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={activityData}
                    margin={{ top: 15, right: 8, left: -20, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient
                        id="activityGradient"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop offset="0%" stopColor="#9A8CFF" stopOpacity={0.4} />
                        <stop offset="100%" stopColor="#9A8CFF" stopOpacity={0.01} />
                      </linearGradient>
                    </defs>

                    <CartesianGrid
                      stroke="#29334B"
                      strokeDasharray="4 5"
                      vertical={false}
                    />

                    <XAxis
                      dataKey="day"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#8996AD", fontSize: 12 }}
                      dy={10}
                    />

                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#8996AD", fontSize: 11 }}
                    />

                    <Tooltip
                      contentStyle={{
                        background: "#171F32",
                        border: "1px solid #34405A",
                        borderRadius: "12px",
                        color: "#F5F5FF",
                      }}
                      labelStyle={{ color: "#A9B7D0" }}
                    />

                    <Area
                      type="monotone"
                      dataKey="messages"
                      stroke="#A99AFF"
                      strokeWidth={3}
                      fill="url(#activityGradient)"
                      activeDot={{ r: 6, fill: "#C9BFFF" }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <p className="chart-footnote">
                <ShieldCheck size={14} />
                Demo visualization. Real activity data will be connected later.
              </p>
            </article>

            <article className="panel leaderboard-panel">
              <div className="panel-heading">
                <div>
                  <h3>All-time chatterboard</h3>
                  <p>Who keeps the conversations going?</p>
                </div>
                <Trophy size={21} className="trophy-icon" />
              </div>

              <div className="leaderboard-list">
                {leaderboard.map((member, index) => (
                  <div className="leaderboard-item" key={member.name}>
                    <span className={`rank rank-${index + 1}`}>
                      {index + 1}
                    </span>

                    <div className="member-avatar">{member.initials}</div>

                    <div className="member-info">
                      <strong>{member.name}</strong>
                      <span>{member.title}</span>
                    </div>

                    <strong className="message-count">
                      {member.messages}
                    </strong>
                  </div>
                ))}
              </div>

              <span className="demo-note">Fictional example rankings</span>
            </article>
          </div>
        </section>

        {/* CREW */}
        <section className="section crew-section" id="crew">
          <div className="section-heading">
            <div>
              <span className="section-kicker">THE PEOPLE WHO MAKE IT SPECIAL</span>
              <h2>Better together</h2>
              <p>Every great lobby needs a great crew.</p>
            </div>
          </div>

          <div className="crew-card">
            <div className="crew-illustration">
              <div className="crew-avatar">🎮</div>
              <div className="crew-avatar">👾</div>
              <div className="crew-avatar">🕹️</div>
              <div className="crew-avatar">🎧</div>
              <div className="crew-avatar">⭐</div>
            </div>

            <div className="crew-copy">
              <h3>Different personalities. One amazing squad.</h3>
              <p>
                The friends, the random game invites, the unexpected
                wins and the questionable decisions. That's our crew.
              </p>
            </div>

            <a className="text-link" href="#memories">
              See our memories <ChevronRight size={16} />
            </a>
          </div>
        </section>

        {/* MEMORIES */}
        <section className="section" id="memories">
          <div className="section-heading">
            <div>
              <span className="section-kicker">THE GOOD TIMES</span>
              <h2>Moments worth remembering</h2>
              <p>Some things deserve a place beyond the game.</p>
            </div>
          </div>

          <div className="memory-grid">
            {memories.map((memory) => (
              <article className="memory-card" key={memory.title}>
                <span className="memory-emoji">{memory.icon}</span>
                <h3>{memory.title}</h3>
                <p>{memory.description}</p>
              </article>
            ))}
          </div>
        </section>

        {/* CHRISTMAS GIFT */}
        <section className="christmas-gift-section" id="christmas">
          <div className="gift-glow" />
          <span className="section-kicker">A LITTLE SOMETHING FOR EVERYONE</span>
          <h2>
            Not every gift comes
            <br />
            wrapped in paper.
          </h2>
          <p>
            This one is made of pixels, memories, laughter and
            a whole lot of friendship.
          </p>

          <button
            className="gift-button"
            onClick={() => setGiftOpen(true)}
          >
            <Gift size={20} />
            Open your Christmas gift
            <Sparkles size={17} />
          </button>

          <span className="gift-caption">
            A Christmas surprise from one gamer to the rest of the squad.
          </span>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="footer">
        <a className="brand footer-brand" href="#top">
          <span className="brand-icon">
            <Gamepad2 size={21} />
          </span>
          <span>
            THE LOBBY
            <small>OUR LITTLE CORNER OF THE INTERNET</small>
          </span>
        </a>

        <p>
          Built with <Heart size={13} fill="currentColor" /> for the squad.
        </p>

        <a href="#top" className="back-to-top">
          Back to top ↑
        </a>
      </footer>

      {/* GIFT MODAL */}
      {giftOpen && (
        <div
          className="modal-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setGiftOpen(false);
            }
          }}
        >
          <div
            className="gift-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="gift-title"
          >
            <button
              className="modal-close"
              onClick={() => setGiftOpen(false)}
              aria-label="Close gift"
            >
              <X size={20} />
            </button>

            <div className="modal-gift-icon">🎄</div>
            <span className="section-kicker">A MESSAGE FOR THE SQUAD</span>

            <h2 id="gift-title">Merry Christmas, everyone!</h2>

            <p>
              We might be miles apart, playing different games and
              living different lives, but somehow we ended up in
              the same little corner of the internet.
            </p>

            <p>
              Thank you for all the laughs, the random game nights,
              the chaos and the memories. Here's to many more.
            </p>

            <div className="modal-signoff">
              <Heart size={17} fill="currentColor" />
              From one gamer to the rest of the squad.
            </div>

            <button
              className="primary-button modal-done"
              onClick={() => setGiftOpen(false)}
            >
              Back to the lobby
              <ArrowUpRight size={17} />
            </button>
          </div>
        </div>
      )}

      <div className="ambient-corner ambient-left" />
      <div className="ambient-corner ambient-right" />
    </div>
  );
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/access-denied" element={<AccessDenied />} />
      <Route path="/dashboard" element={<Dashboard />} />
    </Routes>
  );
}

export default App;