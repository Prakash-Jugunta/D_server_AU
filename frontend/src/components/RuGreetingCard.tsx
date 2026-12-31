import { isNewYear, seasonal } from "../season";
import { PartyPopper } from "lucide-react";

import { useState } from "react";
import {
  BookOpen,
  Coffee,
  Gift,
  Heart,
  Sparkles,
  Snowflake,
  Star,
} from "lucide-react";

import "./RuGreetingCard.css";

function RuGreetingCard() {
  const [noteOpened, setNoteOpened] = useState(false);
  const [giftOpened, setGiftOpened] = useState(false);

  return (
    <div className="ru-card">
      {/* Floating snow and sparkles */}
      <div className="ru-floating-decorations" aria-hidden="true">
        {[seasonal("❄"), "✦", "✧", seasonal("❄"), "♡", "✦", seasonal("❄"), "✧"].map(
          (symbol, index) => (
            <span
              key={index}
              style={{
                left: `${(index * 13 + 5) % 95}%`,
                animationDelay: `${index * 0.8}s`,
              }}
            >
              {symbol}
            </span>
          )
        )}
      </div>

      {/* Header */}
      <header className="ru-header">
        <div className="ru-brand">
          <div className="ru-brand-icon">
            <Heart size={21} />
          </div>

          <div>
            <strong>{seasonal("RU'S LITTLE WINTER NOOK")}</strong>
            <span>{seasonal("A CHRISTMAS SURPRISE")}</span>
          </div>
        </div>

        <div className="ru-header-tag">
          {isNewYear ? <PartyPopper size={14} /> : <Snowflake size={14} />}
          {seasonal("DECEMBER MAGIC")}
        </div>
      </header>

      {/* Hero */}
      <section className="ru-hero">
        <span className="ru-eyebrow">
          ✦ A LITTLE SOMETHING JUST FOR YOU ✦
        </span>

        <h1>
          DEAR <span>RU,</span>
          <br />
          YOU DESERVE MAGIC.
        </h1>

        <p>
          {seasonal("A quiet winter evening, a warm cup of coffee,")}
          and a little reminder that you're appreciated.
        </p>
      </section>

      {/* Cozy winter room */}
      <section className="ru-study-scene">
        <div className="ru-window">
          <div className="ru-window-moon">☾</div>
          <div className="ru-window-stars">✦　·　✧　·　✦</div>
          <div className="ru-window-snow">{seasonal("❄　❄　❄　❄　❄")}</div>

          <div className="ru-window-caption">
            {seasonal("A PEACEFUL CHRISTMAS NIGHT")}
          </div>
        </div>

        <div className="ru-desk-lights">
          ✦　·　✧　·　✦　·　✧　·　✦
        </div>

        <div className="ru-desk">
          {/* Books */}
          <div className="ru-books">
            <div className="ru-book ru-book-one">LITTLE THINGS</div>
            <div className="ru-book ru-book-two">DREAM BIG</div>
            <div className="ru-book ru-book-three">NEW CHAPTERS</div>
          </div>

          {/* Notebook */}
          <div className="ru-notebook">
            <div className="ru-notebook-title">
              A NOTE FOR RU ♡
            </div>

            <div className="ru-notebook-message">
              You are doing
              <br />
              better than
              <br />
              you think.
            </div>

            <div className="ru-notebook-lines">
              <span />
              <span />
              <span />
            </div>

            <div className="ru-notebook-heart">♡</div>
          </div>

          {/* Coffee */}
          <div className="ru-coffee">
            <Coffee size={23} />
            <span>WARM & COZY</span>
          </div>

          {/* Pencil */}
          <div className="ru-pencil">✎</div>

          {/* Christmas tree */}
          <div className="ru-mini-tree">
            <span>⭐</span>
            <span>{seasonal("🎄")}</span>
            <span>🎁</span>
          </div>

          {/* Small decoration */}
          <div className="ru-desk-star">✦</div>
        </div>
      </section>

      {/* Appreciation card */}
      <section className="ru-appreciation">
        <div className="ru-appreciation-icon">
          <Heart size={24} />
        </div>

        <div className="ru-appreciation-content">
          <span>A LITTLE REMINDER</span>

          <h3>You're appreciated, RU.</h3>

          <p>
            Your effort, your presence, and the little things
            that make you who you are matter more than you know.
            Never forget to make time for yourself, too.
          </p>
        </div>
      </section>

      {/* Personal greeting */}
      <section className="ru-greeting">
        <div className="ru-greeting-sparkles">
          {seasonal("✦　✧　❄　✧　✦")}
        </div>

        <span className="ru-greeting-label">
          {seasonal("WITH WARMTH THIS CHRISTMAS")}
        </span>

        <h2>
          {seasonal("Merry Christmas,")}
          <br />
          <span>RU!</span>
        </h2>

        <p>
          May your days be filled with peaceful moments,
          genuine smiles, unexpected happiness, and people
          who make life a little brighter.
        </p>

        <p>
          Keep being yourself, keep chasing the things that
          make you happy, and remember that you deserve
          all the good things coming your way.
        </p>

        <div className="ru-greeting-signature">
          YOUR COMMUNITY IS GLAD TO HAVE YOU ♡
        </div>
      </section>

      {/* Interactive note */}
      <section className="ru-surprise">
        {!noteOpened ? (
          <>
            <div className="ru-surprise-icon">
              <BookOpen size={30} />
            </div>

            <h3>A LITTLE LETTER FOR YOU</h3>

            <p>
              There's a special message tucked inside this notebook.
            </p>

            <button
              className="ru-note-button"
              onClick={() => setNoteOpened(true)}
            >
              Read your letter <Sparkles size={16} />
            </button>
          </>
        ) : (
          <div className="ru-revealed-note">
            <Sparkles size={28} />

            <h3>DEAR RU,</h3>

            <p className="ru-reminder">
              We hope life gives you a hundred little reasons
              to smile.
            </p>

            <span>
              Thank you for being part of this little community.
              Here's to more lovely memories together. ♡
            </span>
          </div>
        )}
      </section>

      {/* Interactive gift */}
      <section className="ru-gift">
        {!giftOpened ? (
          <>
            <div className="ru-gift-icon">
              <Gift size={29} />
            </div>

            <span>{seasonal("ONE LAST CHRISTMAS SURPRISE")}</span>

            <button onClick={() => setGiftOpened(true)}>
              Unwrap your gift 🎁
            </button>
          </>
        ) : (
          <div className="ru-gift-message">
            <Star size={27} />

            <h3>A WISH JUST FOR YOU</h3>

            <p>
              May the coming year bring you new adventures,
              beautiful memories, kind people, and countless
              {seasonal("reasons to be happy. You deserve it all. 🎄")}
            </p>
          </div>
        )}
      </section>

      <footer className="ru-footer">
        <span>MADE ESPECIALLY FOR RU</span>
        <span>{seasonal("WITH ♡ AND CHRISTMAS MAGIC")}</span>
      </footer>
    </div>
  );
}

export default RuGreetingCard;
