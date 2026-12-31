type PortraitProps = {
  className?: string;
};

export function TanjiroPortrait({ className }: PortraitProps) {
  return (
    <svg className={className} viewBox="0 0 200 240" role="img" aria-label="Original fan-style portrait of Tanjiro Kamado">
      <defs>
        <linearGradient id="tanjiro-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0d3b32" />
          <stop offset="55%" stopColor="#163d2a" />
          <stop offset="100%" stopColor="#7a1f18" />
        </linearGradient>
        <linearGradient id="tanjiro-hair" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#8a3324" />
          <stop offset="100%" stopColor="#3a1410" />
        </linearGradient>
        <pattern id="tanjiro-check" width="14" height="14" patternUnits="userSpaceOnUse">
          <rect width="14" height="14" fill="#1f7a45" />
          <rect width="7" height="7" fill="#111" />
          <rect x="7" y="7" width="7" height="7" fill="#111" />
        </pattern>
      </defs>
      <rect width="200" height="240" rx="18" fill="url(#tanjiro-bg)" />
      <path d="M0 176c30-16 54-6 80 8 28 14 60 6 120-12v68H0Z" fill="url(#tanjiro-check)" />
      <path d="M10 188c34-10 52 6 78 10 28 6 58-6 102-18" fill="none" stroke="#7fe0c8" strokeWidth="3.2" opacity="0.55" />
      <path d="M8 208c32-8 50 6 76 10 30 6 62-4 108-18" fill="none" stroke="#ff7a3a" strokeWidth="3" opacity="0.5" />
      <path d="M52 168c10 22 24 34 48 36 26-2 40-16 50-36l10 72H42Z" fill="#1a1a1a" />
      <path d="M46 176h108l-6 28H52Z" fill="url(#tanjiro-check)" />
      <ellipse cx="100" cy="124" rx="42" ry="48" fill="#f3cba6" />
      <path d="M58 112c2-18 8-34 18-46 8 10 10 8 16-2 8 12 14 10 22 0 8 12 16 10 24 2 8 14 12 28 10 48-12-16-28-24-46-24-20 0-34 8-44 22Z" fill="url(#tanjiro-hair)" />
      <path d="M70 78c10-8 18-10 26-6-6 8-14 12-22 14Z" fill="#a34430" />
      <path d="M112 70c12 4 20 12 24 24-10-4-18-10-26-16Z" fill="#5a1c14" />
      <path d="M78 86c8-3 16-2 22 4" stroke="#c45a3a" strokeWidth="3.4" fill="none" strokeLinecap="round" />
      <path d="M88 80c5 8 6 16 2 24" stroke="#e08a68" strokeWidth="2.2" fill="none" />
      <ellipse cx="84" cy="124" rx="8" ry="10" fill="#2a1810" />
      <ellipse cx="116" cy="124" rx="8" ry="10" fill="#2a1810" />
      <circle cx="87" cy="121" r="2.6" fill="#fff" />
      <circle cx="119" cy="121" r="2.6" fill="#fff" />
      <path d="M90 148c6 7 14 7 20 0" stroke="#b56a52" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <rect x="46" y="142" width="16" height="22" rx="2" fill="#f7f1e4" stroke="#8a1d16" strokeWidth="1.5" />
      <circle cx="54" cy="153" r="4.6" fill="#d62828" />
      <path d="M50 148h8M50 158h8" stroke="#d62828" strokeWidth="1" />
      <rect x="138" y="142" width="16" height="22" rx="2" fill="#f7f1e4" stroke="#8a1d16" strokeWidth="1.5" />
      <circle cx="146" cy="153" r="4.6" fill="#d62828" />
      <path d="M142 148h8M142 158h8" stroke="#d62828" strokeWidth="1" />
      <path d="M54 164v16M146 164v16" stroke="#c9a227" strokeWidth="1.8" />
    </svg>
  );
}

export function ErenPortrait({ className }: PortraitProps) {
  return (
    <svg className={className} viewBox="0 0 200 240" role="img" aria-label="Original fan-style portrait of Eren Yeager">
      <defs>
        <linearGradient id="eren-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1b2a4a" />
          <stop offset="60%" stopColor="#243656" />
          <stop offset="100%" stopColor="#3d4a38" />
        </linearGradient>
        <linearGradient id="eren-hair" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#5a3c28" />
          <stop offset="100%" stopColor="#24180f" />
        </linearGradient>
      </defs>
      <rect width="200" height="240" rx="18" fill="url(#eren-bg)" />
      <g transform="translate(100 42)">
        <path d="M0 8c-20-18-44-10-52 8 18-4 30 2 38 14-16 2-26 12-30 24 20-8 34-6 44 6 10-12 24-14 44-6-4-12-14-22-30-24 8-12 20-18 38-14-8-18-32-26-52-8Z" fill="#e8eef6" />
        <path d="M0 10c-14-12-30-6-36 6 12-2 22 2 28 12-12 2-20 8-22 18 14-6 24-4 30 6 6-10 16-12 30-6-2-10-10-16-22-18 6-10 16-14 28-12-6-12-24-18-36-6Z" fill="#3d6ea8" />
      </g>
      <path d="M40 214c8-42 26-66 60-70 36 4 54 28 62 70Z" fill="#6b5340" />
      <path d="M58 164c12 10 24 14 42 14s30-4 42-14v18c-12 10-26 14-42 14s-30-4-42-14Z" fill="#2f7a4c" />
      <path d="M66 172c10 6 20 8 34 8s24-2 34-8" fill="none" stroke="#9ad4ae" strokeWidth="3.2" />
      <ellipse cx="100" cy="120" rx="40" ry="46" fill="#ebc6a4" />
      <path d="M58 116c0-36 16-62 42-70 28 6 46 32 46 70-6-10-10-28-18-36 2 16-2 28-8 36-8-18-16-26-28-28-14 4-24 14-28 28-4-8-6-16-6 0Z" fill="url(#eren-hair)" />
      <path d="M56 108c-10 20-12 44-4 62 8-18 10-38 8-56Z" fill="#3a281c" />
      <path d="M144 108c10 20 12 44 4 62-8-18-10-38-8-56Z" fill="#3a281c" />
      <path d="M72 78c16-8 36-8 52 2" stroke="#2a1c12" strokeWidth="5" fill="none" />
      <path d="M74 112c8-8 16-8 24 0" stroke="#1a120c" strokeWidth="3.2" fill="none" />
      <path d="M104 112c8-8 16-8 24 0" stroke="#1a120c" strokeWidth="3.2" fill="none" />
      <ellipse cx="86" cy="122" rx="8" ry="9.5" fill="#1f8a6c" />
      <ellipse cx="116" cy="122" rx="8" ry="9.5" fill="#1f8a6c" />
      <circle cx="89" cy="119" r="2.6" fill="#eafff6" />
      <circle cx="119" cy="119" r="2.6" fill="#eafff6" />
      <path d="M92 146c6 3 12 3 18 0" stroke="#a86b52" strokeWidth="2.2" fill="none" />
      <path d="M76 164h48l-6 16H82Z" fill="#efe6d6" />
      <path d="M50 186c16 10 32 14 50 14s34-4 50-14l8 30H42Z" fill="#5a4636" />
      <circle cx="100" cy="196" r="7.5" fill="#c9b48a" />
      <path d="M78 188h44" stroke="#3d6ea8" strokeWidth="2" />
    </svg>
  );
}

export function LightPortrait({ className }: PortraitProps) {
  return (
    <svg className={className} viewBox="0 0 200 240" role="img" aria-label="Original fan-style portrait of Light Yagami">
      <defs>
        <linearGradient id="light-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1a1424" />
          <stop offset="50%" stopColor="#2a1c28" />
          <stop offset="100%" stopColor="#4a1818" />
        </linearGradient>
        <linearGradient id="light-hair" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#a56c3c" />
          <stop offset="100%" stopColor="#5a341c" />
        </linearGradient>
      </defs>
      <rect width="200" height="240" rx="18" fill="url(#light-bg)" />
      <g transform="rotate(14 154 58)">
        <rect x="128" y="24" width="50" height="68" rx="3" fill="#141414" />
        <rect x="134" y="32" width="38" height="3.5" fill="#d8d0c4" />
        <rect x="134" y="40" width="30" height="2.5" fill="#8a8478" />
      </g>
      <circle cx="40" cy="50" r="17" fill="#c42828" />
      <ellipse cx="40" cy="58" rx="10" ry="6" fill="#9a1c1c" opacity="0.45" />
      <path d="M40 33c7 4 9 11 6 17" stroke="#3d7a32" strokeWidth="3.2" fill="none" />
      <path d="M42 210c8-38 24-60 58-64 36 4 52 26 60 64Z" fill="#1c2230" />
      <path d="M76 166h48l10 44H66Z" fill="#f4f0ea" />
      <path d="M96 166h8l7 44h-22Z" fill="#b4232c" />
      <path d="M68 174l32 20 32-20" fill="none" stroke="#c9c2b8" strokeWidth="2" />
      <ellipse cx="100" cy="118" rx="38" ry="44" fill="#f3d2b6" />
      <path d="M62 110c2-34 18-58 38-64 24 6 40 30 42 64-8-16-16-28-28-34 4 10 2 18-4 24-10-12-22-16-34-12-8 6-12 14-14 22Z" fill="url(#light-hair)" />
      <path d="M70 84c12-16 24-24 36-26-2 10-8 18-16 24-8 2-14 2-20 2Z" fill="#c4844a" />
      <path d="M78 112c6-4 12-4 18 0" stroke="#3a2818" strokeWidth="2.4" fill="none" />
      <path d="M106 112c6-4 12-4 18 0" stroke="#3a2818" strokeWidth="2.4" fill="none" />
      <ellipse cx="88" cy="120" rx="7" ry="8.5" fill="#3a2a22" />
      <ellipse cx="114" cy="120" rx="7" ry="8.5" fill="#3a2a22" />
      <circle cx="90.5" cy="117.5" r="2.2" fill="#fff" />
      <circle cx="116.5" cy="117.5" r="2.2" fill="#fff" />
      <path d="M92 142c6 4 12 4 18 0" stroke="#b57a62" strokeWidth="2" fill="none" />
      <path d="M60 188h80v28H60Z" fill="#161b26" />
    </svg>
  );
}
