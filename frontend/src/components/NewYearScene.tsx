import { useId } from "react";

function Firework({ x, y, scale, color, delay }: {
  x: number; y: number; scale: number; color: string; delay: number;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} fill={color}>
      <g className="midnight-burst" style={{ animationDelay: `${delay}s` }}>
        {Array.from({ length: 36 }, (_, i) => (
          <g key={i} transform={`rotate(${i * 10}) scale(${1 - (i * 7 % 11) / 27})`}>
            <path d="M0 -14 Q-1 -80 1 -95 Q2 -78 0 -14" />
            <circle cy="-103" r="1.8" />
            <circle cy="-112" r="1" />
            <path d="M2 -22 L6 -53" stroke="#fff3cb" strokeDasharray="2 5" strokeWidth="1.6" />
          </g>
        ))}
        <circle r="4" fill="#fff6de" />
      </g>
    </g>
  );
}

export default function NewYearScene() {
  const id = useId();
  return (
    <svg className="midnight" viewBox="0 0 600 500" role="img"
      aria-label="Happy New Year 2027! Friends watching fireworks over the city.">
      <defs>
        <linearGradient id={id + "sky"} x2="0" y2="1">
          <stop stopColor="#100f29" stopOpacity="0" />
          <stop offset=".48" stopColor="#422683" />
          <stop offset=".68" stopColor="#ba5797" />
          <stop offset=".78" stopColor="#ffaf73" />
        </linearGradient>
        <linearGradient id={id + "gold"} x2=".2" y2="1">
          <stop stopColor="#fff9df" />
          <stop offset=".55" stopColor="#ffdc8d" />
          <stop offset="1" stopColor="#f79452" />
        </linearGradient>
        <pattern id={id + "windows"} width="19" height="31" patternUnits="userSpaceOnUse">
          <rect width="19" height="31" fill="#191537" />
          <path stroke="#ffc68d" strokeWidth="3" d="M4 2v4 M10 2v4 M15 17v3 M4 25v3" />
          <path stroke="#815bb4" strokeWidth="3" d="M4 10v4 M10 18v3 M15 25v3" />
        </pattern>
      </defs>
      <path fill={`url(#${id}sky)`} d="M0 0H600V450H0Z" />
      {Array.from({ length: 105 }, (_, i) => (
        <path key={i} fill={i % 2 ? "#ffdb9a" : "#e1d8ff"}
          transform={`translate(${i * 173 % 600} ${i * i * 13 % 360}) scale(${i % 8 ? .25 : .85})`}
          d="M0 -7 Q1 -1 5 0 Q1 1 0 7 Q-1 1 -5 0 Q-1 -1 0 -7" />
      ))}
      <Firework x={115} y={107} scale={.91} color="#ffbc78" delay={-2} />
      <Firework x={476} y={97} scale={.82} color="#e4abff" delay={-4} />
      <Firework x={530} y={240} scale={.58} color="#ffae79" delay={-1} />
      <Firework x={66} y={255} scale={.5} color="#b1baff" delay={-3} />
      <g textAnchor="middle" fontFamily="Outfit, sans-serif" fill={`url(#${id}gold)`}>
        <text x="300" y="169" fontSize="16" fontWeight="600" letterSpacing="6">HAPPY NEW YEAR</text>
        <text x="295" y="283" fontSize="146" fontWeight="800" letterSpacing="-6">2027</text>
      </g>
      {[0, 1].map(layer => (
        <g key={layer} fill={layer ? `url(#${id}windows)` : "#593671"} opacity={layer ? 1 : .65}>
          {Array.from({ length: 26 }, (_, i) => {
            const height = 44 + (i * 37 + layer * 29) % 57 + Math.abs(i - 13) * 4;
            return <path key={i} transform={`translate(${i * 24 - layer * 12} ${420 - height + layer * 32})`}
              d={`M0 0h5v-5h5v-12h2v12h8v5h5v${height}H0Z`} />;
          })}
        </g>
      ))}
      <path fill="#0c0c20" stroke="#c07fa4" strokeWidth="3" d="M0 430Q300 409 600 430V510H0Z" />
      {["#f08061", "#8477ed", "#43b7b6", "#e2689e"].map((color, i) => (
        <g key={color} transform={`translate(${195 + i * 70} 441) scale(${[.88, 1.1, 1, .82][i]})`}>
          <path fill="#111027" stroke={color} strokeWidth="4"
            d="M-36 60L-35 0Q-34 -42 -15 -50Q-32 -92 0 -94Q32 -92 15 -50Q34 -42 35 0L36 60" />
          <path fill={color} opacity=".55" d="M-28 -36Q0 -66 28 -36Q0 -8 -28 -36" />
          <path fill="none" stroke="#ffdcaa" strokeWidth="3" d="M-21 -74Q-16 -98 7 -94" />
        </g>
      ))}
    </svg>
  );
}
