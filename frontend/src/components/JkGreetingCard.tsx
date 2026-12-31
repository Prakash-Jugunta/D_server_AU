import { seasonal } from "../season";

import { useState } from "react";
import "./JkGreetingCard.css";

export default function JkGreetingCard() {
  const [roastRevealed, setRoastRevealed] = useState(false);
  const [giftOpened, setGiftOpened] = useState(false);
  const [score, setScore] = useState(0);

  const roasts = [
    "Bro has 69 excuses and somehow zero kills.",
    "His gaming chair has more experience than him.",
    "Even the tutorial asks him to slow down.",
    "His enemies don't need aim assist. They need sympathy.",
    "JK doesn't rage quit. The game politely removes him.",
    "His biggest achievement is keeping the respawn button employed."
  ];

  const revealRoast = () => {
    setScore((previous) => previous + 1);
    setRoastRevealed(true);
  };

  return (
    <div className="jk-card">
      <div className="jk-rainbow-glow" />
      <div className="jk-floating-number jk-number-one">69</div>
      <div className="jk-floating-number jk-number-two">69</div>
      <div className="jk-floating-number jk-number-three">69</div>

      <div className="jk-content">
        <div className="jk-top-label">
          {seasonal("🎄 CHRISTMAS GAMING SPECIAL 🎄")}
        </div>

        <div className="jk-header">
          <div className="jk-crown">👑</div>
          <h1>THE LEGEND OF JK</h1>
          <p className="jk-subtitle">
            A story of questionable aim and unlimited confidence.
          </p>
        </div>

        <div className="jk-avatar">
          <div className="jk-avatar-inner">🎮</div>
          <span className="jk-status">ONLINE (UNFORTUNATELY)</span>
        </div>

        <div className="jk-title-box">
          <span>🏆 OFFICIAL SERVER AWARD 🏆</span>
          <h2>THE RAINBOW GAMING DISASTER</h2>
          <p>69th place champion of the universe.</p>
        </div>

        <div className="jk-stats">
          <div className="jk-stat">
            <span className="jk-stat-icon">🎯</span>
            <strong>0%</strong>
            <small>AIM ACCURACY</small>
          </div>
          <div className="jk-stat">
            <span className="jk-stat-icon">💀</span>
            <strong>69</strong>
            <small>DEATHS PER MATCH</small>
          </div>
          <div className="jk-stat">
            <span className="jk-stat-icon">🗣️</span>
            <strong>100%</strong>
            <small>EXCUSES</small>
          </div>
        </div>

        <div className="jk-achievements">
          <h3>🎖️ UNLOCKED ACHIEVEMENTS</h3>
          <div className="jk-achievement">
            <span>💀</span>
            <div>
              <strong>Professional Respawn Artist</strong>
              <small>You've mastered the art of dying.</small>
            </div>
          </div>
          <div className="jk-achievement">
            <span>🌈</span>
            <div>
              <strong>RGB Warrior</strong>
              <small>More colours than actual skill.</small>
            </div>
          </div>
          <div className="jk-achievement">
            <span>🥇</span>
            <div>
              <strong>69th Place Champion</strong>
              <small>Not first. Not last. Just legendary.</small>
            </div>
          </div>
        </div>

        <div className="jk-roast-section">
          <div className="jk-roast-heading">
            <span>🔥</span>
            <h3>THE OFFICIAL ROAST MACHINE</h3>
            <span>🔥</span>
          </div>

          {!roastRevealed ? (
            <button className="jk-button" onClick={revealRoast}>
              EXPOSE JK 💀
            </button>
          ) : (
            <div className="jk-roast-message">
              <span>💀 ROAST UNLOCKED 💀</span>
              <p>{roasts[(score - 1) % roasts.length]}</p>
              <button
                className="jk-button jk-small-button"
                onClick={revealRoast}
              >
                ANOTHER ONE 🔥
              </button>
            </div>
          )}
          <small className="jk-roast-counter">
            ROASTS UNLOCKED: {score}
          </small>
        </div>

        <div className="jk-gift-section">
          <h3>{seasonal("🎁 YOUR CHRISTMAS LOOT BOX")}</h3>
          {!giftOpened ? (
            <button
              className="jk-gift"
              onClick={() => setGiftOpened(true)}
            >
              🎁
              <span>OPEN YOUR GIFT</span>
            </button>
          ) : (
            <div className="jk-gift-reveal">
              <div className="jk-gift-emoji">🧦</div>
              <strong>LEGENDARY REWARD UNLOCKED!</strong>
              <p>
                One pair of socks. Because even your aim needs
                something to support it.
              </p>
              <span>+69 USELESS XP</span>
            </div>
          )}
        </div>

        <div className="jk-final-message">
          <div>{seasonal("🌈 🎄 💀 🎮 🎄 🌈")}</div>
          <h2>{seasonal("MERRY CHRISTMAS, JK!")}</h2>
          <p>
            May your aim improve, your ping decrease,
            and your respawn count finally retire.
          </p>
          <strong>WITH LOVE AND ABSOLUTELY NO MERCY ❤️</strong>
        </div>

        <div className="jk-footer">
          {seasonal("THE LOBBY • CHRISTMAS 2026 • PLAYER #69")}
        </div>
      </div>
    </div>
  );
}
