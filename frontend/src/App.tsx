import { isNewYear, seasonal } from "./season";
import NewYearScene from "./components/NewYearScene";
import LakesidePixelArt from "./components/LakesidePixelArt";

import { useEffect, useState } from "react";
import { Analytics } from "@vercel/analytics/react";


import {
  Activity,
  ArrowUpRight,
  CalendarDays,
  Heart,
  MessagesSquare,
  ShieldCheck,
  Snowflake,
  Star,
  Sparkles,
  Trophy,
  Users,
  X,
} from "lucide-react";

import { Navigate, Routes, Route, useParams } from "react-router-dom";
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

import {
  getServerOverview,
  getServerAnalytics,
  type ServerOverview,
  type ServerAnalytics,
} from "./services/serverApi";

import "./App.css";
import DashBoard from "./pages/DashBoard";
import { API_BASE_URL } from "./services/authApi";
import { getHealth } from "./services/api";
import IdLoginForm from "./components/IdLoginForm";

// --------------------------------------------------
// FORMAT HELPERS
// --------------------------------------------------

function formatDate(date: string): string {
  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatAnalyticsDate(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString(
    "en-IN",
    {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }
  );
}

function formatDateTime(date: string): string {
  return new Date(date).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// --------------------------------------------------
// DAILY CHART DATA
// Includes dates with zero messages.
// --------------------------------------------------

function buildDailyChartData(
  analytics: ServerAnalytics,
  serverCreatedAt?: string
): { date: string; messages: number }[] {
  const counts = new Map<string, number>(
    analytics.dailyActivity.map((item) => [
      item.date,
      item.messages,
    ])
  );

  const firstDate =
    serverCreatedAt?.slice(0, 10) ||
    analytics.dailyActivity[0]?.date;

  const lastDate = analytics.lastUpdated.slice(0, 10);

  if (!firstDate || !lastDate) {
    return [];
  }

  const current = new Date(`${firstDate}T00:00:00Z`);
  const end = new Date(`${lastDate}T00:00:00Z`);

  if (
    Number.isNaN(current.getTime()) ||
    Number.isNaN(end.getTime()) ||
    current > end
  ) {
    return [];
  }

  const result: { date: string; messages: number }[] = [];

  while (current <= end) {
    const date = current.toISOString().slice(0, 10);

    result.push({
      date,
      messages: counts.get(date) ?? 0,
    });

    current.setUTCDate(current.getUTCDate() + 1);
  }

  return result;
}

// --------------------------------------------------
// DEMO DATA
// --------------------------------------------------

const memories = [
  {
    icon: "🎮",
    title: "One more game?",
    description:
      "The game sessions that were supposed to last 15 minutes.",
  },
  {
    icon: "😂",
    title: "Uncontrollable chaos",
    description:
      "The moments when absolutely nothing went according to plan.",
  },
  {
    icon: "🌙",
    title: "Late night talks",
    description:
      "Random conversations that somehow became unforgettable.",
  },
];

// --------------------------------------------------
// MAIN APPLICATION
// --------------------------------------------------

// Set to false to restore the original New Year and Christmas hero illustrations.
const USE_LAKESIDE_HERO = true;

function HomePage() {
  const [giftOpen, setGiftOpen] = useState(false);

  // Discord server information
  const [serverOverview, setServerOverview] =
    useState<ServerOverview | null>(null);

  const [serverLoading, setServerLoading] = useState(true);

  const [serverError, setServerError] = useState<string | null>(null);

  // Historical analytics
  const [serverAnalytics, setServerAnalytics] =
    useState<ServerAnalytics | null>(null);

  const [analyticsLoading, setAnalyticsLoading] = useState(true);

  const [analyticsError, setAnalyticsError] =
    useState<string | null>(null);

  const [idLoginEnabled, setIdLoginEnabled] = useState(false);

  useEffect(() => {
    getHealth()
      .then((health) => setIdLoginEnabled(Boolean(health.idLoginEnabled)))
      .catch(() => setIdLoginEnabled(false));
  }, []);

  // --------------------------------------------------
  // FETCH SERVER INFORMATION
  // --------------------------------------------------

  useEffect(() => {
    let active = true;
    let timeoutId: number | undefined;
    let controller: AbortController | undefined;

    async function loadServerInfo() {
      controller = new AbortController();

      let successful = false;

      try {
        const data = await getServerOverview(controller.signal);

        if (active) {
          setServerOverview(data);
          setServerError(
            data.available === false
              ? data.message || "Stats temporarily unavailable."
              : null
          );
          successful = data.available !== false;
        }
      } catch (error) {
        if (
          active &&
          !(error instanceof DOMException &&
            error.name === "AbortError")
        ) {
          console.error("Server API error:", error);

          setServerError(
            error instanceof Error
              ? error.message
              : "Unable to retrieve server information"
          );
        }
      } finally {
        if (active) {
          setServerLoading(false);

          // Retry failed requests after 30 seconds.
          // Refresh successful requests every 30 minutes.
          timeoutId = window.setTimeout(
            loadServerInfo,
            successful ? 30 * 60 * 1000 : 30 * 1000
          );
        }
      }
    }

    void loadServerInfo();

    return () => {
      active = false;
      controller?.abort();

      if (timeoutId !== undefined) {
        window.clearTimeout(timeoutId);
      }
    };
  }, []);

  // --------------------------------------------------
  // FETCH HISTORICAL ANALYTICS
  // --------------------------------------------------

  useEffect(() => {
    let active = true;
    let timeoutId: number | undefined;
    let controller: AbortController | undefined;

    async function loadAnalytics() {
      controller = new AbortController();

      let successful = false;

      try {
        const data = await getServerAnalytics(controller.signal);

        if (active) {
          setServerAnalytics(data);
          setAnalyticsError(
            data.available === false
              ? data.message || "Stats temporarily unavailable."
              : null
          );
          successful = data.available !== false;
        }
      } catch (error) {
        if (
          active &&
          !(error instanceof DOMException &&
            error.name === "AbortError")
        ) {
          console.error("Analytics API error:", error);

          setAnalyticsError(
            error instanceof Error
              ? error.message
              : "Unable to retrieve historical analytics"
          );
        }
      } finally {
        if (active) {
          setAnalyticsLoading(false);

          timeoutId = window.setTimeout(
            loadAnalytics,
            successful ? 30 * 60 * 1000 : 30 * 1000
          );
        }
      }
    }

    void loadAnalytics();

    return () => {
      active = false;
      controller?.abort();

      if (timeoutId !== undefined) {
        window.clearTimeout(timeoutId);
      }
    };
  }, []);

  // --------------------------------------------------
  // STATISTICS CARDS
  // --------------------------------------------------

  const stats = [
    {
      label: "Server age",

      value: serverOverview?.available === false
        ? "—"
        : serverOverview
        ? `${serverOverview.ageInDays.toLocaleString("en-IN")} days`
        : serverLoading
          ? "Loading..."
          : "Unavailable",

      helper: serverOverview?.available === false
        ? "Stats temporarily unavailable."
        : serverOverview?.createdAt
        ? `Created ${formatDate(serverOverview.createdAt)}`
        : "Discord server information",

      icon: CalendarDays,
      color: "violet",
    },

    {
      label: "Total messages",

      value: serverAnalytics?.available === false
        ? "—"
        : serverAnalytics
        ? serverAnalytics.totalMessages.toLocaleString("en-IN")
        : analyticsLoading
          ? "Loading..."
          : "Unavailable",

      helper: serverAnalytics?.available === false
        ? "Stats temporarily unavailable."
        : serverAnalytics
        ? `${serverAnalytics.scannedChannels} channels scanned`
        : "Historical message count",

      icon: MessagesSquare,
      color: "blue",
    },

    {
      label: "Our crew",

      value:
        serverOverview?.approximateMemberCount?.toLocaleString("en-IN")
        ?? "—",

      helper: serverOverview
        ? `${serverOverview.approximateOnlineCount ?? "—"} active (approx.)`
        : "Discord membership",

      icon: Users,
      color: "green",
    },

    {
      label: "Daily average",

      value: serverAnalytics?.available === false
        ? "—"
        : serverAnalytics
        ? serverAnalytics.averageMessagesPerCalendarDay.toFixed(1)
        : analyticsLoading
          ? "Loading..."
          : "Unavailable",

      helper: serverAnalytics?.available === false
        ? "Stats temporarily unavailable."
        : serverAnalytics
        ? `${serverAnalytics.averageMessagesPerActiveDay.toFixed(1)} on active days`
        : "Messages per calendar day",

      icon: Activity,
      color: "orange",
    },
  ];

  // --------------------------------------------------
  // REAL ACTIVITY CHART
  // --------------------------------------------------

  const dailyChartData = serverAnalytics && serverAnalytics.available !== false
    ? buildDailyChartData(
        serverAnalytics,
        serverOverview?.createdAt ?? undefined
      )
    : [];

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <div className="app-shell" id="top">

      {/* SNOWFALL */}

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

      {/* NAVBAR */}

      <header className="navbar">

        <a className="brand" href="#top">
          <span className="brand-icon server-brand-icon">
            <img
              src="https://cdn.discordapp.com/icons/1493643162210668644/f3683c3547d0047e82c3aec62b2abd1b.webp?size=1280"
              alt="Anything but Among us server icon"
            />
          </span>

          <span>
            THE LOBBY
            <small>ANYTHING BUT AMONG US</small>
          </span>
        </a>

        <nav className="nav-links">
          <a href="#overview">Overview</a>
          <a href="#activity">Activity</a>
          <a href="#games">Games</a>
          <a href="#crew">The crew</a>
          <a href="#memories">Memories</a>
        </nav>

        <button
          className="discord-login-button navbar-login-button"
          onClick={() => {
            window.location.href =
              `${API_BASE_URL}/oauth2/authorization/discord`;
          }}
        >
          <MessagesSquare size={16} />
          Login with Discord
        </button>

      </header>

      <main className="main-content">

        {/* HERO */}

        <section className={USE_LAKESIDE_HERO ? "hero hero-lakeside" : "hero"}>

          <div className="hero-copy">

            <div className="eyebrow">
              <Sparkles size={15} />
              {isNewYear ? "JANUARY 1, 2027 · NEW YEAR EDITION" : "ANYTHING BUT AMONG US · DECEMBER 25 · CHRISTMAS EDITION"}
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

              <div className="welcome-avatar server-welcome-avatar">
                <img
                  src="https://cdn.discordapp.com/icons/1493643162210668644/f3683c3547d0047e82c3aec62b2abd1b.webp?size=1280"
                  alt="Anything but Among us server icon"
                />
              </div>

              <div>
                <span className="welcome-label">
                  YOUR PERSONAL LOBBY
                </span>

                <h2>
                  {isNewYear ? "Happy New Year," : "Merry Christmas,"} <span>Player!</span> {!isNewYear && "🎄"}
                </h2>

                <p>
                  {isNewYear ? "Here’s to more late nights and one more round." : "Your story with the squad continues here."}
                </p>
              </div>

            </div>

            {idLoginEnabled && <IdLoginForm />}

            <div className="hero-actions">
              <button
                className="discord-login-button"
                onClick={() => {
                  window.location.href =
                    `${API_BASE_URL}/oauth2/authorization/discord`;
                }}
              >
                <MessagesSquare size={17} />
                Login with Discord
                <ArrowUpRight size={17} />
              </button>

              <a className="primary-button" href="#overview">
                Explore our lobby
                <ArrowUpRight size={17} />
              </a>

              <a className="secondary-button" href="#memories">
                Our memories
                <Heart size={16} />
              </a>
            </div>

          </div>

          {USE_LAKESIDE_HERO ? <LakesidePixelArt /> : isNewYear ? <NewYearScene /> : (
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

                <div className="tree">{seasonal("🎄")}</div>

                <div className="gifts">🎁 🎁</div>

                <div className="scene-ground" />

              </div>

              <div className="season-bottom">

                <div>
                  <span className="small-label">
                    A SPECIAL DAY
                  </span>

                  <h3>{seasonal("Christmas together")}</h3>

                  <p>{seasonal("December 25, 2026")}</p>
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

          )}
        </section>

        {/* SERVER OVERVIEW */}

        <section className="section" id="overview">

          <div className="section-heading">

            <div>
              <span className="section-kicker">
                THE NUMBERS BEHIND THE CHAOS
              </span>

              <h2>Our little universe</h2>

              <p>
                A glimpse of what our community looks like.
              </p>
            </div>

            <span className="sample-badge">
              <span />

              {serverAnalytics?.available === false
                ? "STATS PAUSED"
                : serverAnalytics
                ? serverAnalytics.historyComplete
                  ? "DISCORD ANALYTICS"
                  : "PARTIAL HISTORY"
                : analyticsLoading
                  ? "COLLECTING..."
                  : "UNAVAILABLE"}
            </span>

          </div>

          {(serverError || analyticsError) && (
            <div className="server-error">
              {serverOverview?.available === false || serverAnalytics?.available === false
                ? "Stats temporarily unavailable."
                : `Unable to retrieve server information: ${serverError || analyticsError}`}
            </div>
          )}

          <div className="stats-grid">

            {stats.map((stat) => {

              const Icon = stat.icon;

              return (
                <article className="stat-card" key={stat.label}>

                  <div className={`stat-icon ${stat.color}`}>
                    <Icon size={21} />
                  </div>

                  <span className="stat-label">
                    {stat.label}
                  </span>

                  <strong className="stat-value">
                    {stat.value}
                  </strong>

                  <span className="stat-helper">
                    {stat.helper}
                  </span>

                </article>
              );

            })}

          </div>

        </section>

        {/* ACTIVITY */}

        <section className="section" id="activity">

          <div className="section-heading">

            <div>
              <span className="section-kicker">
                THE DAILY CHAOS
              </span>

              <h2>Server activity</h2>

              <p>
                When does our little corner get busy?
              </p>
            </div>

          </div>

          <div className="analytics-grid">

            {/* DAILY ACTIVITY CHART */}

            <article className="panel activity-panel">

              <div className="panel-heading">

                <div>
                  <h3>Daily server activity</h3>

                  <p>
                    Historical message activity since our community began
                  </p>
                </div>

                <span className="panel-icon">
                  <Activity size={19} />
                </span>

              </div>

              <div className="chart-area">

                {serverAnalytics?.available === false ? (

                  <div className="chart-footnote">
                    Stats temporarily unavailable.
                  </div>

                ) : analyticsError && !serverAnalytics ? (

                  <div className="server-error">
                    Unable to load activity: {analyticsError}
                  </div>

                ) : dailyChartData.length > 0 ? (

                  <ResponsiveContainer width="100%" height="100%">

                    <AreaChart
                      data={dailyChartData}
                      margin={{
                        top: 15,
                        right: 8,
                        left: -20,
                        bottom: 0,
                      }}
                    >

                      <defs>

                        <linearGradient
                          id="activityGradient"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >

                          <stop
                            offset="0%"
                            stopColor="#9A8CFF"
                            stopOpacity={0.4}
                          />

                          <stop
                            offset="100%"
                            stopColor="#9A8CFF"
                            stopOpacity={0.01}
                          />

                        </linearGradient>

                      </defs>

                      <CartesianGrid
                        stroke="#29334B"
                        strokeDasharray="4 5"
                        vertical={false}
                      />

                      <XAxis
                        dataKey="date"
                        axisLine={false}
                        tickLine={false}
                        tick={{
                          fill: "#8996AD",
                          fontSize: 12,
                        }}
                        tickFormatter={(date: string) =>
                          new Date(`${date}T00:00:00Z`)
                            .toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                              timeZone: "UTC",
                            })
                        }
                        interval="preserveStartEnd"
                        minTickGap={35}
                      />

                      <YAxis
                        axisLine={false}
                        tickLine={false}
                        tick={{
                          fill: "#8996AD",
                          fontSize: 11,
                        }}
                      />

                      <Tooltip
                        contentStyle={{
                          background: "#171F32",
                          border: "1px solid #34405A",
                          borderRadius: "12px",
                          color: "#F5F5FF",
                        }}
                        labelStyle={{
                          color: "#A9B7D0",
                        }}
                        labelFormatter={(date) =>
                          formatAnalyticsDate(String(date))
                        }
                        formatter={(value) => [
                          Number(value).toLocaleString("en-IN"),
                          "Messages",
                        ]}
                      />

                      <Area
                        type="monotone"
                        dataKey="messages"
                        stroke="#A99AFF"
                        strokeWidth={3}
                        fill="url(#activityGradient)"
                        activeDot={{
                          r: 6,
                          fill: "#C9BFFF",
                        }}
                      />

                    </AreaChart>

                  </ResponsiveContainer>

                ) : (

                  <div className="chart-footnote">
                    {analyticsLoading
                      ? "Loading historical activity..."
                      : "No historical activity data available."}
                  </div>

                )}

              </div>

              <p className="chart-footnote">
                <ShieldCheck size={14} />

                {serverAnalytics
                  ? `${serverAnalytics.scannedChannels} channels scanned, ${serverAnalytics.skippedChannels} skipped.`
                  : "Historical analytics integration."}
              </p>

            </article>

            {/* SERVER RECORDS */}

            <article className="panel leaderboard-panel">

              <div className="panel-heading">

                <div>
                  <h3>Server records</h3>

                  <p>
                    The highlights from our history
                  </p>
                </div>

                <Trophy
                  size={21}
                  className="trophy-icon"
                />

              </div>

              <div className="leaderboard-list">

                {[
                  {
                    icon: "🔥",

                    label: "Most active day",

                    detail: serverAnalytics?.mostActiveDay
                      ? formatAnalyticsDate(
                          serverAnalytics.mostActiveDay
                        )
                      : "Awaiting data",

                    value: serverAnalytics
                      ? serverAnalytics.mostActiveDayMessages
                          .toLocaleString("en-IN")
                      : "—",
                  },

                  {
                    icon: "💬",

                    label: "Busiest channel",

                    detail: "Highest message volume",

                    value: serverAnalytics?.mostActiveChannel
                      ? `#${serverAnalytics.mostActiveChannel}`
                      : "—",
                  },

                  {
                    icon: "⚡",

                    label: "Longest active streak",

                    detail: "Consecutive active days",

                    value: serverAnalytics
                      ? `${serverAnalytics.longestActiveStreakDays} days`
                      : "—",
                  },

                  {
                    icon: "📅",

                    label: "Total active days",

                    detail: "Days with at least one message",

                    value: serverAnalytics
                      ? serverAnalytics.activeDays
                          .toLocaleString("en-IN")
                      : "—",
                  },

                ].map((record, index) => (

                  <div
                    className="leaderboard-item"
                    key={record.label}
                  >

                    <span className={`rank rank-${index + 1}`}>
                      {index + 1}
                    </span>

                    <div className="member-avatar">
                      {record.icon}
                    </div>

                    <div className="member-info">

                      <strong>
                        {record.label}
                      </strong>

                      <span>
                        {record.detail}
                      </span>

                    </div>

                    <strong className="message-count">
                      {record.value}
                    </strong>

                  </div>

                ))}

              </div>

              <span className="demo-note">

                {serverAnalytics
                  ? serverAnalytics.historyComplete
                    ? "Accessible channel history processed"
                    : `${serverAnalytics.skippedChannels} channel(s) skipped · Partial history`
                  : analyticsLoading
                    ? "Loading server records..."
                    : "Analytics unavailable"}

              </span>

            </article>

          </div>

          {/* COLLECTION COVERAGE */}

          {serverAnalytics && (
            <p className="chart-footnote">
              <ShieldCheck size={14} />
              {serverAnalytics.coverageNote}
              {" · "}Last updated:{" "}
              {formatDateTime(serverAnalytics.lastUpdated)}
              {" · "}Refreshes every 30 minutes
            </p>
          )}

        </section>

        {/* GAMES */}

 
        {/* CREW */}

        <section className="section crew-section" id="crew">

          <div className="section-heading">

            <div>
              <span className="section-kicker">
                THE PEOPLE WHO MAKE IT SPECIAL
              </span>

              <h2>Better together</h2>

              <p>
                Every great lobby needs a great crew.
              </p>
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

              <h3>
                Different personalities. One amazing squad.
              </h3>

              <p>
                The friends, the random game invites,
                the unexpected wins and the questionable
                decisions. That's our crew.
              </p>

            </div>

            <a className="text-link" href="#memories">
              See our memories
            </a>

          </div>

        </section>

        {/* MEMORIES */}

        <section className="section" id="memories">

          <div className="section-heading">

            <div>
              <span className="section-kicker">
                THE GOOD TIMES
              </span>

              <h2>Moments worth remembering</h2>

              <p>
                Some things deserve a place beyond the game.
              </p>
            </div>

          </div>

          <div className="memory-grid">

            {memories.map((memory) => (

              <article
                className="memory-card"
                key={memory.title}
              >

                <span className="memory-emoji">
                  {memory.icon}
                </span>

                <h3>{memory.title}</h3>

                <p>{memory.description}</p>

              </article>

            ))}

          </div>

        </section>

       
      </main>

      {/* FINAL DISCORD LOGIN CTA */}
      <section className="main-content final-login-section">
        <div className="final-login-card">
          <span className="section-kicker">
            YOUR SQUAD IS WAITING
          </span>
          <h2>Your place in the Lobby is waiting.</h2>
          <p>
            Sign in with Discord and step into the little corner of the
            internet we built for our community.
          </p>
          <button
            className="discord-login-button final-login-button"
            onClick={() => {
              window.location.href =
                `${API_BASE_URL}/oauth2/authorization/discord`;
            }}
          >
            <MessagesSquare size={17} />
            Login with Discord
            <ArrowUpRight size={17} />
          </button>
        </div>
      </section>

      {/* FOOTER */}

      <footer className="footer">

        <a className="brand footer-brand" href="#top">

          <span className="brand-icon server-brand-icon">
            <img
              src="https://cdn.discordapp.com/icons/1493643162210668644/f3683c3547d0047e82c3aec62b2abd1b.webp?size=1280"
              alt="Anything but Among us server icon"
            />
          </span>

          <span>
            THE LOBBY
            <small>ANYTHING BUT AMONG US</small>
          </span>

        </a>

        <p className="footer-credit">
          Built with <Heart size={13} fill="currentColor" />
          for the squad. <span>By Eren &amp; JK.</span>
        </p>

        <a href="#top" className="back-to-top">
          Back to top ↑
        </a>

      </footer>

      {/* CHRISTMAS GIFT MODAL */}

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

            <div className="modal-gift-icon">
              {isNewYear ? <Sparkles size={48} /> : "🎄"}
            </div>

            <span className="section-kicker">
              A MESSAGE FOR THE SQUAD
            </span>

            <h2 id="gift-title">
              {seasonal("Merry Christmas, everyone!")}
            </h2>

            <p>
              We might be miles apart, playing different games
              and living different lives, but somehow we ended
              up in the same little corner of the internet.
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

function RedirectToDashboard({ section }: { section: string }) {
  sessionStorage.setItem("lobby-dashboard-section", section);
  return <Navigate to="/dashboard" replace />;
}

function RedirectPlayRoom() {
  const { code } = useParams();
  sessionStorage.setItem("lobby-dashboard-section", "play");
  if (code) {
    sessionStorage.setItem("lobby-play-code", code.toUpperCase());
  }
  return <Navigate to="/dashboard" replace />;
}

function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/access-denied" element={<AccessDenied />} />
        <Route path="/dashboard" element={<DashBoard />} />
        <Route path="/dashboard/movies" element={<RedirectToDashboard section="movies" />} />
        <Route path="/dashboard/games" element={<RedirectToDashboard section="games" />} />
        <Route path="/dashboard/play" element={<RedirectToDashboard section="play" />} />
        <Route path="/dashboard/play/:code" element={<RedirectPlayRoom />} />
        <Route path="/dashboard/leaderboard" element={<RedirectToDashboard section="leaderboard" />} />
        <Route path="/dashboard/admin" element={<DashBoard adminRoute />} />
      </Routes>
      <Analytics />
    </>
  );
}

export default App;
