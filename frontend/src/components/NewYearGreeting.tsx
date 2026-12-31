import { useEffect, useRef, useState } from "react";
import { Aperture, ArrowRight, Coffee, Gamepad2, Heart, Mail, Mountain, Pause, PawPrint, Play, Sparkles, Star, Ticket, X } from "lucide-react";
import "./NewYearGreeting.css";
import jkPortrait from "../assets/jk-portrait.png";

const themes = {
  silkypin: [PawPrint, "Midnight kitten club"],
  tree: [Mountain, "Trail log  /  001"],
  vii: [Ticket, "The Swiftie corner"],
  roxx: [Aperture, "Roxx presents"],
  ru: [Coffee, "The Sunday café"],
  jk: [Gamepad2, "Pride arcade · Player #69"],
  everyone: [Mail, "The Lobby postal service"],
} as const;

type Member = keyof typeof themes;

export default function NewYearGreeting({ member, name, onClose }: {
  member: Member; name: string; onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [Icon, label] = themes[member];
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog ref={ref} className={`ny-card ny-${member}`} aria-labelledby="ny-title"
      onCancel={onClose} onClick={event => {
        if (event.target === event.currentTarget) onClose();
      }}>
      <article>
        <header><Icon size={19} />{label}
          <button aria-label="Close greeting" onClick={onClose}><X size={19} /></button>
        </header>
        {member === "silkypin" && <KittenClub />}
        {member === "tree" && <Trail />}
        {member === "vii" && <Record />}
        {member === "roxx" && <Cinema />}
        {member === "ru" && <Cafe />}
        {member === "jk" && <Arcade />}
        {member === "everyone" && <Postcard name={name} />}
      </article>
    </dialog>
  );
}

function Wish({ label, children }: { label: string; children: string }) {
  return (
    <details className="ny-wish">
      <summary><Sparkles size={17} />{label}<ArrowRight size={17} /></summary>
      <p>{children}</p>
    </details>
  );
}

function Pets({ cats = false }: { cats?: boolean }) {
  const animals = cats ? [
    ["Mochi", "#ffb569", "Mochi saved you the warm spot on the sofa."],
    ["Mimi", "#aaa0db", "Mimi caught the last piece of confetti!"],
    ["Snowy", "#fffaf0", "Snowy has declared 2027 the year of the nap."],
  ] : [
    ["Buddy", "#ed9750", "Buddy found a shortcut. It goes straight to the lake."],
    ["Cookie", "#fff4dc", "Cookie packed three snacks. Two are still here."],
    ["Max", "#b7886d", "Max picked up a stick twice his size for you."],
  ];
  const [reaction, setReaction] = useState("");
  return <>
    <div className="ny-pets">
      {animals.map(([name, fur, message], index) => (
        <button key={name} onClick={() => setReaction(message)}>
          <svg viewBox="0 0 124 108" aria-hidden="true" fill={fur} stroke="#432738" strokeWidth="3.5" strokeLinejoin="round">
            {cats ? <path d="M15 55L18 11Q19 4 45 26Q61 21 79 26Q107 4 107 12L110 56Q119 99 62 99Q5 99 15 55Z" /> :
              <>
                <path d="M19 62Q17 17 62 17Q108 17 105 62Q108 99 62 99Q17 99 19 62Z"/>
                <path fill="#694239" d="M36 22Q2 20 6 70Q24 82 36 22ZM88 22Q122 20 118 70Q100 82 88 22Z"/>
              </>}
            {cats && <path stroke="#ed8d96" fill="#ed8d96" d="M24 21L25 36L36 30ZM100 21L99 36L88 30Z"/>}
            <g strokeLinecap="round" fill="none">
              <path d={index === 1 ? "M33 58q6 -10 12 0M79 58q6 -10 12 0" : "M39 53v6M85 53v6"} strokeWidth="5"/>
              <path d="M51 72q6 8 11 -2q5 10 11 2M62 70v-5"/>
              <path d="M30 68h7M87 68h7" stroke="#fa9191" strokeWidth="7"/>
              {cats && <path d="M21 65L4 61M22 73L5 78M103 65L120 61M102 73L119 78" strokeWidth="2"/>}
            </g>
            <path fill="#432738" d="M57 63h10l-5 4Z"/>
          </svg>
          {name}
        </button>
      ))}
    </div>
    <div className="ny-reply" role="status">{reaction || (cats ? "Tap a kitten for a tiny prediction." : "Tap a trail buddy to check in.")}</div>
  </>;
}

function KittenClub() {
  return <>
    <h2 id="ny-title">Happy Mew Year,<br/><em>silkypin!</em></h2>
    <Pets cats />
    <p>Three little faces stayed up past bedtime to wish you a 2027 full of soft blankets, loud purrs and people who save you a seat.</p>
    <Wish label="Open the paw-signed letter">Dear silkypin, even on the quiet days, we’re glad you’re here. Sending you a slow blink from all three of us. That’s kitten for “we love you.”</Wish>
  </>;
}

function Trail() {
  return <>
    <div className="ny-peak">
      <h2 id="ny-title">New trails, Tree.</h2>
      <b>01 JAN 2027 &nbsp; / &nbsp; FIRST LIGHT</b>
      <svg viewBox="0 0 700 180" aria-hidden="true">
        <circle cx="475" cy="101" r="73" fill="#ffde8b"/>
        <path fill="#80af96" d="M0 95L115 41L160 70L244 0L375 95L425 65L520 126L656 20L700 49V180H0Z"/>
        <path fill="#fff4d7" d="M184 50L244 0L310 48L259 31L247 46L233 30Z"/>
        <path fill="#326a59" d="M0 35L240 135L405 88L485 124L700 55V180H0Z"/>
        <path fill="#103c37" d="M0 93Q320 212 700 89V180H0Z"/>
        {Array.from({ length: 24 }, (_, i) => (
          <path key={i} fill="#103c37" transform={`translate(${i * 30} ${152 - (i - 12) ** 2 * .33}) scale(${.4 + i * 7 % 10 / 14})`} d="M0 -97L-18 -52H-10L-27 -23H-15L-34 4H34L15 -23H27L10 -52H18Z"/>
        ))}
      </svg>
    </div>
    <Pets />
    <p>Happy New Year, Tree! Here’s to getting a little lost in 2027, finding a better view and bringing the whole pack along.</p>
    <Wish label="Claim your trail reward">+100 XP and three very enthusiastic hiking partners. May the long way home give you the best stories to tell us.</Wish>
  </>;
}

function Record() {
  const [wish, setWish] = useState("Pick a bead for your 2027 wish.");
  const wishes = ["A voice that carries to the back row.", "An invitation you’ve been hoping for.", "An encore with your best friends.", "Love in the little things.", "A lucky year, of course.", "One night under a sky full of stars."];
  return <>
    <div className="ny-cover">
      <div className="ny-disc" aria-hidden="true"><Star fill="currentColor" /></div>
      <div><b>LIMITED PRESSING · 01 / 13</b>
        <h2 id="ny-title">Vii, your<br/><em>next era.</em></h2>
        <strong>SIDE A &nbsp; / &nbsp; 2027</strong>
      </div>
    </div>
    <div className="ny-beads">
      {["V","I","I","♡","13","★"].map((bead, i) => <button key={i} aria-label={`Bead ${i + 1}, ${bead}`} onClick={() => setWish(wishes[i])}>{bead}</button>)}
    </div>
    <div className="ny-reply" role="status">{wish}</div>
    <Wish label="Read the liner notes">Happy New Year, Vii! May 2027 sound like a whole stadium singing with you. We’re saving you a friendship bracelet and a spot in the front row.</Wish>
  </>;
}

function Cinema() {
  const [playing, setPlaying] = useState(() => !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [look, setLook] = useState("Sunset");
  return <>
    <div className="ny-frame" data-look={look} style={{animationPlayState: playing ? "running" : "paused"}}>
      <b>01 &nbsp; / &nbsp; EXT. &nbsp; COAST &nbsp; / &nbsp; DUSK</b>
      <h2 id="ny-title">The first cut<span>.</span></h2>
      <strong> A FILM BY ROXX &nbsp; • &nbsp; 2027 </strong>
    </div>
    <div className="ny-controls">
      <button aria-label={playing ? "Pause preview" : "Play preview"} onClick={() => setPlaying(!playing)}>{playing ? <Pause size={16}/> : <Play size={16}/>}</button>
      {["Sunset", "Noir", "Neon"].map(item => <button key={item} aria-pressed={look === item} onClick={() => setLook(item)}>{item}</button>)}
    </div>
    <p>Happy New Year, Roxx. Here’s to the split second when the cut finally lands and you play it back five times just to feel it again.</p>
    <Wish label="Roll the credits">Directed and edited by Roxx. Cheered on by the entire Lobby. May your next big idea make it out of the drafts folder and onto the screen.</Wish>
  </>;
}

function Cafe() {
  return <>
    <div className="ny-table">
      <div className="ny-cup" aria-hidden="true"><Heart fill="currentColor" size="42%" /></div>
      <div><b>JANUARY 1, 2027</b><h2 id="ny-title">A slow<br/>morning<br/><em>for Ru.</em></h2></div>
    </div>
    <p>Happy New Year, Ru. I hope the first cup stays hot, the light falls just right, and you get a few pages in before the world needs you.</p>
    <Wish label="Unfold your note">You put so much care into the little things. We notice. This year, I hope someone remembers exactly how you like your coffee, too.</Wish>
    <Wish label="A treat on the house">One extra hour to yourself. No plans, no errands, no need to earn it. Take it whenever you like.</Wish>
  </>;
}

function Arcade() {
  const [score, setScore] = useState(0);
  const jokes = [
    "69 shots. Zero hits. The outfit still ate.",
    "The kill cam is not a runway, JK.",
    "Your glitter trail gave away the entire squad.",
    "69 revives later and you’re still flirting with the respawn screen.",
  ];
  return <>
    <div className="ny-screen">
      <b>✦ &nbsp; New year 2027 &nbsp; ✦</b>
      <div className="ny-level" aria-hidden="true">
        {["#ff5186", "#ff9951", "#ffe964", "#50efa4", "#54bcff", "#c586ff"].map(color => (
          <svg key={color} viewBox="0 0 11 10" fill={color}>
            <path d="M1 1h1V0h2v1h1v1h1V1h1V0h2v1h1v1h1v3h-1v1H9v1H8v1H7v1H6v1H5V9H4V8H3V7H2V6H1V5H0V2h1Z"/>
            <path fill="white" d="M2 2h2v1H3v1H2Z"/>
          </svg>
        ))}
        <div className="ny-portrait"><img src={jkPortrait} alt="" /></div>
        <span>69</span>
      </div>
      <h2 id="ny-title">Slay, JK!</h2>
    </div>
    <p>Happy New Year, JK! May your ping stay low, your heels stay high and your squad always match your sparkle.</p>
    <button className="ny-roast" onClick={() => setScore(score + 1)}>Roast me &nbsp; +69 XP</button>
    <div className="ny-reply" role="status">{score ? `${score * 69} XP · ${jokes[(score - 1) % jokes.length]}` : "69 lives left. Make ’em fabulous."}</div>
    <Wish label="Unlock loot box #69">Legendary rainbow boots, a glitter cannon and 69 seconds of invincibility. Go give that kill cam a show, diva.</Wish>
  </>;
}

function Postcard({ name }: { name: string }) {
  return <>
    <div className="ny-orbit" aria-hidden="true"><span>2027</span></div>
    <h2 id="ny-title">Happy New Year,<br/><em>{name}!</em></h2>
    <p>Somewhere between “anyone online?” and “okay, one last game,” we found a place that feels like ours. Thanks for being part of it.</p>
    <Wish label="Open your midnight letter">Here’s to a year of friends who wait for you in the lobby, jokes that survive every retelling and good news you can’t wait to share. With love, your squad.</Wish>
  </>;
}
