export const CREW: {
  id: string;
  label: string;
  color: string;
  x: number;
  y: number;
}[] = [
  { id: "silkypin", label: "silkypin", color: "#f4a0c0", x: 188, y: 478 },
  { id: "tree", label: "tree", color: "#5dba7a", x: 232, y: 492 },
  { id: "vii", label: "vii", color: "#b48cff", x: 276, y: 480 },
  { id: "roxx", label: "roxx", color: "#f0c15a", x: 320, y: 494 },
  { id: "ru", label: "ru", color: "#d4a574", x: 364, y: 482 },
  { id: "jk", label: "jk", color: "#ff6bb5", x: 408, y: 496 },
];

const CLIMB_PATH = [
  { x: 150, y: 430 },
  { x: 220, y: 372 },
  { x: 300, y: 314 },
  { x: 380, y: 256 },
  { x: 460, y: 200 },
  { x: 540, y: 152 },
  { x: 600, y: 118 },
  { x: 640, y: 104 },
];

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function pointOnPath(t: number) {
  const clamped = Math.max(0, Math.min(1, t));
  const scaled = clamped * (CLIMB_PATH.length - 1);
  const i = Math.min(CLIMB_PATH.length - 2, Math.floor(scaled));
  const local = scaled - i;
  const a = CLIMB_PATH[i];
  const b = CLIMB_PATH[i + 1];
  return { x: lerp(a.x, b.x, local), y: lerp(a.y, b.y, local) };
}

function summitSlot(index: number) {
  return { x: 678 + index * 44, y: 104 };
}

type SceneProps = {
  name: string;
  climbT: number;
  bannerUp: boolean;
  pulled: number;
  pulling: number | null;
  pullT: number;
  finale: boolean;
  reducedMotion: boolean;
};

function Warrior({
  x,
  y,
  climbing,
  reaching,
}: {
  x: number;
  y: number;
  climbing: boolean;
  reaching: boolean;
}) {
  return (
    <g
      transform={`translate(${x} ${y}) scale(1.55)`}
      className={`lg-warrior${climbing ? " is-climbing" : ""}${reaching ? " is-reaching" : ""}`}
    >
      <g transform={climbing ? "rotate(-18)" : undefined}>
      <ellipse cx="0" cy="20" rx="18" ry="5" fill="#000" opacity="0.32" />
      <path className="lg-cape" d="M-7 -10 C-34 4 -40 30 -24 46 C-10 30 -5 12 -2 0 Z" fill="#e0b43a" />
      <path d="M-9 -8 h18 v24 h-18 Z" rx="3" fill="#2c2540" />
      <path d="M-8 -8 h16 v8 h-16 Z" fill="#c9a227" />
      <path d="M-11 14 h9 v18 h-9 Z" className="lg-leg lg-leg-l" fill="#1a1624" />
      <path d="M2 14 h9 v18 h-9 Z" className="lg-leg lg-leg-r" fill="#1a1624" />
      <path d="M-16 -4 h9 v18 h-9 Z" className="lg-arm lg-arm-l" fill="#e8bc96" />
      <path d="M7 -4 h9 v18 h-9 Z" className="lg-arm lg-arm-r" fill="#e8bc96" />
      <circle cx="0" cy="-18" r="11" fill="#f0c8a4" />
      <path d="M-11 -20 c2 -13 20 -13 22 0 c-5 -7 -17 -7 -22 0Z" fill="#2a1c14" />
      <path d="M-9 -27 l4.5 -9 4.5 7 4.5 -9 4.5 9 -4.5 2.4 h-9 Z" fill="#f6dc78" stroke="#b8860b" strokeWidth="0.6" />
      <circle cx="-3.4" cy="-18" r="1.5" fill="#1a120c" />
      <circle cx="4.2" cy="-18" r="1.5" fill="#1a120c" />
      <path d="M-3 -13.5 q3 2.4 6 0" stroke="#b56a52" strokeWidth="1.1" fill="none" />
      </g>
    </g>
  );
}

function Friend({
  x,
  y,
  color,
  label,
  visible,
}: {
  x: number;
  y: number;
  color: string;
  label: string;
  visible: boolean;
}) {
  if (!visible) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(1.22)`} className="lg-friend">
      <ellipse cx="0" cy="16" rx="12" ry="3.6" fill="#000" opacity="0.28" />
      <path d="M-8 -3 h16 v18 h-16 Z" fill={color} />
      <circle cx="0" cy="-12" r="8.2" fill="#f0c8a4" />
      <path d="M-8 -14 c2 -9 14 -9 16 0" fill="#2a1c14" />
      <circle cx="-2.4" cy="-12" r="1.1" fill="#1a120c" />
      <circle cx="2.6" cy="-12" r="1.1" fill="#1a120c" />
      <text y="32" textAnchor="middle" className="lg-friend-label">
        {label}
      </text>
    </g>
  );
}

export default function LeaderClimbScene({
  name,
  climbT,
  bannerUp,
  pulled,
  pulling,
  pullT,
  finale,
  reducedMotion,
}: SceneProps) {
  const climber = reducedMotion ? { x: 640, y: 104 } : pointOnPath(climbT);
  const atSummit = finale || pulled === CREW.length || reducedMotion;
  const warriorX = atSummit ? 628 : climber.x;
  const warriorY = atSummit ? 104 : climber.y;
  const showBanner = bannerUp || reducedMotion || finale;
  const friendsWaiting = reducedMotion || finale || climbT > 0.88;

  return (
    <svg className="lg-scene" viewBox="0 0 960 540" role="img" aria-label={`${name} climbs the cliff and pulls the crew to the summit`}>
      <defs>
        <linearGradient id="lg-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#070b22" />
          <stop offset="28%" stopColor="#24164a" />
          <stop offset="52%" stopColor="#8a3450" />
          <stop offset="74%" stopColor="#e8893d" />
          <stop offset="100%" stopColor="#ffd48a" />
        </linearGradient>
        <radialGradient id="lg-sun" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fff8dc" />
          <stop offset="35%" stopColor="#ffc15a" />
          <stop offset="100%" stopColor="#ff7a2e" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="lg-cliff" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#8a6a52" />
          <stop offset="38%" stopColor="#4a372c" />
          <stop offset="100%" stopColor="#1a1210" />
        </linearGradient>
        <linearGradient id="lg-face" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#c4a07a" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#2a1c16" stopOpacity="0.1" />
        </linearGradient>
        <linearGradient id="lg-far" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#6a5488" />
          <stop offset="100%" stopColor="#2a2238" />
        </linearGradient>
        <filter id="lg-soft">
          <feGaussianBlur stdDeviation="8" />
        </filter>
        <filter id="lg-cloud">
          <feGaussianBlur stdDeviation="1.4" />
        </filter>
      </defs>

      <rect width="960" height="540" fill="url(#lg-sky)" />
      {Array.from({ length: 28 }, (_, i) => (
        <circle
          key={i}
          cx={(i * 73) % 960}
          cy={18 + ((i * 37) % 120)}
          r={i % 4 === 0 ? 1.6 : 1}
          fill="#fff6de"
          opacity={0.35 + (i % 5) * 0.1}
        />
      ))}
      <circle className="lg-sun" cx="792" cy="156" r="110" fill="url(#lg-sun)" />
      <circle cx="792" cy="156" r="36" fill="#fff4c8" />
      <g opacity="0.28" stroke="#ffe2a0" strokeWidth="2">
        <path d="M792 156 L860 70" />
        <path d="M792 156 L900 140" />
        <path d="M792 156 L860 230" />
        <path d="M792 156 L700 80" />
      </g>

      <g className="lg-clouds lg-clouds-far" filter="url(#lg-cloud)" opacity="0.62">
        <ellipse cx="150" cy="118" rx="96" ry="20" fill="#f7dcc8" />
        <ellipse cx="214" cy="110" rx="58" ry="16" fill="#ffe8d4" />
        <ellipse cx="500" cy="86" rx="120" ry="18" fill="#f3d0bc" />
        <ellipse cx="560" cy="80" rx="54" ry="14" fill="#ffe4cc" />
      </g>
      <g className="lg-clouds lg-clouds-near" filter="url(#lg-cloud)" opacity="0.78">
        <ellipse cx="70" cy="214" rx="130" ry="24" fill="#f8e0cc" />
        <ellipse cx="150" cy="206" rx="70" ry="16" fill="#fff0e0" />
        <ellipse cx="880" cy="236" rx="108" ry="22" fill="#f6d6c0" />
      </g>

      <path d="M0 318 L100 248 L176 292 L268 206 L360 270 L456 192 L548 252 L668 184 L780 242 L880 196 L960 232 V540 H0 Z" fill="url(#lg-far)" opacity="0.72" />
      <path d="M0 368 L130 304 L220 344 L334 268 L448 334 L580 266 L720 322 L840 278 L960 314 V540 H0 Z" fill="#2a2236" opacity="0.88" />

      <path
        d="M0 540 L0 508 Q50 492 110 500 L168 456 L230 400 L300 342 L380 284 L460 228 L540 180 L620 146 L720 132 L840 128 L960 126 V540 Z"
        fill="url(#lg-cliff)"
      />
      <path
        d="M168 456 L230 400 L300 342 L380 284 L460 228 L500 210 L460 250 L380 306 L300 364 L230 422 Z"
        fill="url(#lg-face)"
      />
      <path d="M620 146 L720 132 L840 128 L960 126 L960 158 L840 156 L720 160 L620 174 Z" fill="#d2b08a" opacity="0.42" />
      <path d="M230 400 L300 342 L280 358 L230 418 Z" fill="#241814" opacity="0.4" />
      <path d="M380 284 L460 228 L440 246 L380 304 Z" fill="#241814" opacity="0.38" />
      <path d="M160 500 q40 -18 70 4" stroke="#2a1c16" strokeWidth="3" fill="none" opacity="0.45" />
      <path d="M300 360 q28 -22 54 -6" stroke="#2a1c16" strokeWidth="2.4" fill="none" opacity="0.4" />
      <path d="M430 250 q24 -16 48 -4" stroke="#2a1c16" strokeWidth="2.2" fill="none" opacity="0.4" />

      <g className="lg-summit-glow" opacity={showBanner ? 1 : 0.15}>
        <ellipse cx="780" cy="136" rx="190" ry="24" fill="#ffe2a0" filter="url(#lg-soft)" />
      </g>

      {showBanner && (
        <g className="lg-banner" transform="translate(888 58)">
          <rect x="0" y="0" width="6" height="86" rx="2" fill="#e8d7a0" />
          <path d="M6 6 h86 l-14 18 14 18 H6 Z" fill="#e0b43a" />
          <text x="42" y="30" textAnchor="middle" className="lg-banner-text">
            LOBBY
          </text>
        </g>
      )}

      {CREW.map((friend, index) => {
        const onSummit = reducedMotion || index < pulled || finale;
        const isPulling = pulling === index;
        let x = friend.x;
        let y = friend.y;
        if (onSummit) {
          const slot = summitSlot(index);
          x = slot.x;
          y = slot.y;
        } else if (isPulling) {
          const slot = summitSlot(index);
          x = lerp(friend.x, slot.x, pullT);
          y = lerp(friend.y, slot.y, pullT) - Math.sin(pullT * Math.PI) * 36;
        }
        const visible = friendsWaiting || onSummit || isPulling;
        return (
          <g key={friend.id}>
            {isPulling && (
              <path
                d={`M${warriorX + 10} ${warriorY - 8} Q ${(warriorX + x) / 2} ${Math.min(warriorY, y) - 30} ${x} ${y - 10}`}
                stroke="#f6dc78"
                strokeWidth="3"
                fill="none"
                className="lg-rope"
              />
            )}
            <Friend x={x} y={y} color={friend.color} label={friend.label} visible={visible} />
          </g>
        );
      })}

      <Warrior
        x={warriorX}
        y={warriorY}
        climbing={!reducedMotion && climbT < 1 && !finale}
        reaching={pulling !== null}
      />

      {atSummit && (
        <g className="lg-leader-tag" transform={`translate(${warriorX} ${warriorY - 52})`}>
          <text textAnchor="middle" className="lg-leader-name">
            {name}
          </text>
        </g>
      )}
    </svg>
  );
}
