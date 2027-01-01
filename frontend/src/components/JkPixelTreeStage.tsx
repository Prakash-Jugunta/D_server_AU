import { useCallback, useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { CREW_BRANCHES, PRAKASH_LETTER, type CrewBranch } from "./jkTreeData";
import { loadPortrait } from "./portraitReveal/particles";

const W = 240;
const H = 150;
const ROOT_X = 120;
const ROOT_Y = 126;

type WaterPulse = {
  branchIndex: number;
  progress: number; // 0 -> 1 climbing up trunk into branch
};

type BlossomPetal = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
};

type FireworkBurst = {
  x: number;
  y: number;
  age: number;
  maxAge: number;
  color: string;
  rays: { dx: number; dy: number }[];
};

// Fixed starry sky coordinates so stars twinkle steadily without flickering positions
const STARS = Array.from({ length: 30 }, (_, i) => ({
  x: (i * 37 + 13) % (W - 8) + 4,
  y: (i * 23 + 7) % 86 + 4,
  phase: i * 0.7,
  big: i % 5 === 0,
}));

/** Draw one crisp integer pixel block on the canvas. */
function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

/** Draw a chunky pixel line between two points using Bresenham-style steps. */
function pixelBranch(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  thickness: number,
  color: string,
) {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const x = x0 + (x1 - x0) * t;
    const y = y0 + (y1 - y0) * t;
    px(ctx, x - thickness / 2, y - thickness / 2, thickness, thickness, color);
  }
}

/** Draw a clustered pixel-art canopy around a branch tip. */
function drawPixelCanopy(
  ctx: CanvasRenderingContext2D,
  branch: CrewBranch,
  scale: number,
  tick: number,
) {
  const { x, y } = branch.tip;
  const r = Math.max(4, Math.round(17 * scale));
  const puffs = [
    { dx: 0, dy: 0, rad: r },
    { dx: -Math.round(r * 0.65), dy: 3, rad: Math.round(r * 0.75) },
    { dx: Math.round(r * 0.65), dy: 3, rad: Math.round(r * 0.75) },
    { dx: 0, dy: -Math.round(r * 0.55), rad: Math.round(r * 0.72) },
  ];

  // Layered 3-tone pixel foliage (shadow -> mid -> highlight)
  for (const puff of puffs) {
    for (let oy = -puff.rad; oy <= puff.rad; oy += 2) {
      for (let ox = -puff.rad; ox <= puff.rad; ox += 2) {
        const dist = ox * ox + oy * oy;
        if (dist > puff.rad * puff.rad) continue;
        const color =
          oy < -puff.rad * 0.25
            ? branch.leafLight
            : oy > puff.rad * 0.35
              ? branch.leafDark
              : branch.leafMid;
        px(ctx, x + puff.dx + ox, y + puff.dy + oy, 2, 2, color);
      }
    }
  }

  // Twinkling 5-pixel blossoms on top of the canopy
  const blossomOffsets = [
    [-8, -5],
    [6, -7],
    [-2, 2],
    [10, 1],
    [-11, 3],
  ];
  blossomOffsets.forEach(([bx, by], idx) => {
    const twinkle = Math.sin(tick * 0.08 + idx * 1.4) > -0.35;
    if (!twinkle || scale < 0.7) return;
    const cx = x + Math.round(bx * scale);
    const cy = y + Math.round(by * scale);
    px(ctx, cx, cy, 2, 2, branch.blossom);
    px(ctx, cx - 1, cy, 1, 1, branch.color);
    px(ctx, cx + 2, cy + 1, 1, 1, branch.color);
  });
}

/** Downsample JK's Discord avatar onto a crisp 32x32 pixel water-drop canvas. */
function PixelAvatarDrop({ avatarUrl }: { avatarUrl: string | null }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const drawFallback = () => {
      ctx.clearRect(0, 0, 32, 32);
      // Pixel water droplet silhouette
      for (let y = 2; y < 30; y += 1) {
        const halfW = y < 14 ? Math.floor(((y - 2) / 12) * 11) : Math.floor(Math.sqrt(Math.max(0, 121 - (y - 18) * (y - 18))));
        for (let x = 16 - halfW; x <= 16 + halfW; x += 1) {
          const edge = x === 16 - halfW || x === 16 + halfW || y === 29;
          const color = edge ? "#b8f7ff" : y < 16 ? "#42d9ff" : "#189ad3";
          ctx.fillStyle = color;
          ctx.fillRect(x, y, 1, 1);
        }
      }
      // Specular shine
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(11, 14, 2, 4);
      ctx.fillRect(12, 12, 2, 2);
      // Crisp pixel "JK" initials inside drop
      ctx.fillStyle = "#081c2e";
      // J
      ctx.fillRect(12, 19, 3, 1);
      ctx.fillRect(14, 20, 1, 4);
      ctx.fillRect(11, 24, 3, 1);
      ctx.fillRect(11, 23, 1, 1);
      // K
      ctx.fillRect(17, 19, 1, 6);
      ctx.fillRect(18, 22, 1, 1);
      ctx.fillRect(19, 21, 1, 1);
      ctx.fillRect(20, 19, 1, 2);
      ctx.fillRect(19, 23, 1, 1);
      ctx.fillRect(20, 24, 1, 1);
    };

    drawFallback();
    if (!avatarUrl) return;

    let cancelled = false;
    loadPortrait(avatarUrl)
      .then((img) => {
        if (cancelled) return;
        ctx.clearRect(0, 0, 32, 32);
        ctx.imageSmoothingEnabled = false;
        // Draw downsampled 32x32 avatar inside a crisp pixel circle with cyan water rim
        const off = document.createElement("canvas");
        off.width = 32;
        off.height = 32;
        const octx = off.getContext("2d");
        if (!octx) return;
        octx.imageSmoothingEnabled = false;
        octx.drawImage(img, 0, 0, 32, 32);
        const { data } = octx.getImageData(0, 0, 32, 32);

        for (let y = 0; y < 32; y += 1) {
          for (let x = 0; x < 32; x += 1) {
            const dx = x - 15.5;
            const dy = y - 15.5;
            const d = Math.sqrt(dx * dx + dy * dy);
            if (d > 15.2) continue;
            if (d > 13.4) {
              ctx.fillStyle = y < 16 ? "#8bf2ff" : "#22b8e6";
              ctx.fillRect(x, y, 1, 1);
              continue;
            }
            const idx = (y * 32 + x) * 4;
            // Quantize slightly for a true 16-bit pixel-art look
            const r = Math.round(data[idx] / 24) * 24;
            const g = Math.round(data[idx + 1] / 24) * 24;
            const b = Math.round(data[idx + 2] / 24) * 24;
            ctx.fillStyle = `rgb(${r},${g},${b})`;
            ctx.fillRect(x, y, 1, 1);
          }
        }
      })
      .catch(() => {
        // Keep the crisp pixel JK water drop fallback
      });

    return () => {
      cancelled = true;
    };
  }, [avatarUrl]);

  return (
    <canvas
      ref={canvasRef}
      width={32}
      height={32}
      className="jk-pixel-avatar"
      aria-hidden="true"
    />
  );
}

export function JkPixelTreeStage({
  avatarUrl,
  reducedMotion,
  onWaterTap,
  onBranchBloom,
  onFullBloom,
}: {
  avatarUrl: string | null;
  reducedMotion: boolean;
  onWaterTap: (step: number) => void;
  onBranchBloom: (index: number) => void;
  onFullBloom: () => void;
}) {
  const [bloomedCount, setBloomedCount] = useState(0);
  const [showLetter, setShowLetter] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [dragPos, setDragPos] = useState<{ x: number; y: number } | null>(null);
  const [overRoots, setOverRoots] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageBoxRef = useRef<HTMLDivElement>(null);
  const bloomScalesRef = useRef<number[]>(CREW_BRANCHES.map(() => 0));
  const pulsesRef = useRef<WaterPulse[]>([]);
  const petalsRef = useRef<BlossomPetal[]>([]);
  const fireworksRef = useRef<FireworkBurst[]>([]);
  const bloomedCountRef = useRef(0);
  const fullBloomFiredRef = useRef(false);

  const allBloomed = bloomedCount >= CREW_BRANCHES.length;
  const latestBranch = bloomedCount > 0 ? CREW_BRANCHES[bloomedCount - 1] : null;

  const pourWater = useCallback(() => {
    const nextIndex = bloomedCountRef.current;
    if (nextIndex >= CREW_BRANCHES.length) {
      setShowLetter(true);
      return;
    }

    onWaterTap(nextIndex);
    bloomedCountRef.current = nextIndex + 1;
    setBloomedCount(nextIndex + 1);
    pulsesRef.current.push({ branchIndex: nextIndex, progress: 0 });
    onBranchBloom(nextIndex);

    if (nextIndex + 1 === CREW_BRANCHES.length && !fullBloomFiredRef.current) {
      fullBloomFiredRef.current = true;
      window.setTimeout(() => {
        onFullBloom();
        setShowLetter(true);
      }, reducedMotion ? 200 : 1050);
    }
  }, [onBranchBloom, onFullBloom, onWaterTap, reducedMotion]);

  // Main pixel-art canvas animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let frame = 0;
    let tick = 0;

    const spawnFirework = () => {
      const palette = ["#ffd95a", "#ff6699", "#66e3ff", "#52f29c", "#ffae42"];
      const color = palette[Math.floor(Math.random() * palette.length)];
      const rays = Array.from({ length: 12 }, (_, i) => {
        const angle = (i / 12) * Math.PI * 2;
        const speed = 0.65 + (i % 2) * 0.35;
        return { dx: Math.cos(angle) * speed, dy: Math.sin(angle) * speed };
      });
      fireworksRef.current.push({
        x: 28 + Math.random() * (W - 56),
        y: 16 + Math.random() * 44,
        age: 0,
        maxAge: 34,
        color,
        rays,
      });
    };

    const draw = () => {
      tick += 1;
      ctx.imageSmoothingEnabled = false;

      // 1. Midnight-blue stepped pixel sky
      px(ctx, 0, 0, W, 38, "#060b1c");
      px(ctx, 0, 38, W, 42, "#0a1330");
      px(ctx, 0, 80, W, 46, "#101d42");

      // Twinkling pixel stars
      for (const star of STARS) {
        const bright = Math.sin(tick * 0.05 + star.phase) > 0.2;
        px(ctx, star.x, star.y, 1, 1, bright ? "#e6f2ff" : "#5e79b5");
        if (star.big && bright) {
          px(ctx, star.x - 1, star.y, 3, 1, "#8bb5ff");
          px(ctx, star.x, star.y - 1, 1, 3, "#8bb5ff");
        }
      }

      // 2. Pixel fireworks when all 6 branches bloom
      if (bloomedCountRef.current >= CREW_BRANCHES.length) {
        if (!reducedMotion && tick % 26 === 0 && fireworksRef.current.length < 4) {
          spawnFirework();
        }
        fireworksRef.current = fireworksRef.current.filter((fw) => fw.age < fw.maxAge);
        for (const fw of fireworksRef.current) {
          fw.age += 1;
          const dist = fw.age * 0.85;
          for (const ray of fw.rays) {
            const fx = fw.x + ray.dx * dist;
            const fy = fw.y + ray.dy * dist + fw.age * 0.05;
            px(ctx, fx, fy, 2, 2, fw.age > fw.maxAge - 8 ? "#ffffff" : fw.color);
          }
        }
      }

      // 3. Rolling grassy hilltop
      for (let x = 0; x < W; x += 2) {
        const hillY = 122 + Math.round(((x - 120) * (x - 120)) / 1200);
        px(ctx, x, hillY, 2, H - hillY, "#123824");
        px(ctx, x, hillY, 2, 3, "#1f5e39");
        if (x % 8 === 0) {
          px(ctx, x, hillY - 1, 2, 1, "#2f854d");
        }
      }

      // Glowing cyan water glow around the roots
      const glowRadius = 14 + bloomedCountRef.current * 4 + (overRoots ? 8 : 0);
      for (let ox = -glowRadius; ox <= glowRadius; ox += 2) {
        const intensity = 1 - Math.abs(ox) / (glowRadius + 1);
        if (intensity > 0.25) {
          px(ctx, ROOT_X + ox, ROOT_Y - 1, 2, 3, intensity > 0.6 ? "#66f0ff" : "#1d8fb8");
        }
      }

      // 4. Pixel tree roots & sturdy trunk
      const rootColor = bloomedCountRef.current > 0 ? "#4e342e" : "#3a2b2c";
      pixelBranch(ctx, ROOT_X, ROOT_Y, ROOT_X - 18, ROOT_Y + 7, 3, rootColor);
      pixelBranch(ctx, ROOT_X, ROOT_Y, ROOT_X + 18, ROOT_Y + 7, 3, rootColor);
      pixelBranch(ctx, ROOT_X, ROOT_Y, ROOT_X - 9, ROOT_Y + 9, 2, rootColor);
      pixelBranch(ctx, ROOT_X, ROOT_Y, ROOT_X + 9, ROOT_Y + 9, 2, rootColor);

      // Trunk with pixel bark highlights
      px(ctx, 115, 76, 10, 50, "#4a3022");
      px(ctx, 117, 76, 3, 50, "#694531");
      px(ctx, 123, 78, 2, 48, "#332017");
      px(ctx, 113, 116, 14, 11, "#4a3022");

      // 5. Six crew branches + blooming canopies
      CREW_BRANCHES.forEach((branch, index) => {
        const isLit = index < bloomedCountRef.current;
        if (isLit) {
          const target = 1;
          bloomScalesRef.current[index] = reducedMotion
            ? target
            : Math.min(target, bloomScalesRef.current[index] + 0.06);
        }

        const bark = isLit ? "#6d4832" : "#382f3b";
        pixelBranch(ctx, branch.start.x, branch.start.y, branch.mid.x, branch.mid.y, 4, bark);
        pixelBranch(ctx, branch.mid.x, branch.mid.y, branch.tip.x, branch.tip.y, 3, bark);

        if (isLit) {
          drawPixelCanopy(ctx, branch, bloomScalesRef.current[index], tick);
        } else {
          // Small dormant bud waiting for JK's water
          px(ctx, branch.tip.x - 1, branch.tip.y - 1, 3, 3, "#49566e");
        }
      });

      // 6. Animated cyan water pulses climbing the trunk into the newly watered branch
      pulsesRef.current = pulsesRef.current.filter((p) => p.progress < 1);
      for (const pulse of pulsesRef.current) {
        pulse.progress += reducedMotion ? 0.25 : 0.04;
        const branch = CREW_BRANCHES[pulse.branchIndex];
        let wx = ROOT_X;
        let wy = ROOT_Y;
        if (pulse.progress < 0.45) {
          const t = pulse.progress / 0.45;
          wx = ROOT_X;
          wy = ROOT_Y + (branch.start.y - ROOT_Y) * t;
        } else {
          const t = (pulse.progress - 0.45) / 0.55;
          wx = branch.start.x + (branch.tip.x - branch.start.x) * t;
          wy = branch.start.y + (branch.tip.y - branch.start.y) * t;
        }
        px(ctx, wx - 2, wy - 2, 4, 4, "#9ef7ff");
        px(ctx, wx - 1, wy - 1, 2, 2, "#ffffff");
      }

      // 7. Drifting pixel blossoms once all branches bloom
      if (bloomedCountRef.current >= CREW_BRANCHES.length && !reducedMotion) {
        if (tick % 8 === 0 && petalsRef.current.length < 24) {
          const src = CREW_BRANCHES[Math.floor(Math.random() * CREW_BRANCHES.length)];
          petalsRef.current.push({
            x: src.tip.x + (Math.random() * 24 - 12),
            y: src.tip.y + (Math.random() * 14 - 7),
            vx: (Math.random() - 0.5) * 0.4,
            vy: 0.25 + Math.random() * 0.25,
            color: src.blossom,
          });
        }
        petalsRef.current = petalsRef.current.filter((p) => p.y < H - 4);
        for (const petal of petalsRef.current) {
          petal.x += petal.vx + Math.sin(tick * 0.05) * 0.12;
          petal.y += petal.vy;
          px(ctx, petal.x, petal.y, 2, 2, petal.color);
        }
      }

      frame = requestAnimationFrame(draw);
    };

    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [overRoots, reducedMotion]);

  // Drag-or-tap support for JK's pixel water drop
  const isPointOverTree = (clientX: number, clientY: number) => {
    const rect = stageBoxRef.current?.getBoundingClientRect();
    if (!rect) return false;
    return (
      clientX >= rect.left &&
      clientX <= rect.right &&
      clientY >= rect.top + rect.height * 0.35 &&
      clientY <= rect.bottom + 24
    );
  };

  const handleDropPointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    setDragPos({ x: e.clientX, y: e.clientY });
  };

  const handleDropPointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (!dragging) return;
    setDragPos({ x: e.clientX, y: e.clientY });
    setOverRoots(isPointOverTree(e.clientX, e.clientY));
  };

  const handleDropPointerUp = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (!dragging) return;
    const droppedOnRoots = isPointOverTree(e.clientX, e.clientY);
    const movedLittle =
      dragPos !== null &&
      Math.hypot(e.clientX - dragPos.x, e.clientY - dragPos.y) < 12;
    setDragging(false);
    setDragPos(null);
    setOverRoots(false);
    if (droppedOnRoots || movedLittle) {
      pourWater();
    }
  };

  return (
    <div className="jk-tree-stage">
      <div className="jk-tree-header">
        <span className="jk-kicker">THE LOBBY TREE</span>
        <h3 className="jk-stage-title">
          {allBloomed ? "Full Bloom — Happy New Year 2027, JK" : "Water the roots to wake the crew"}
        </h3>
        <p className="jk-stage-sub">
          {allBloomed
            ? "Every branch is glowing because of the joy you bring."
            : "Tap or drag JK's water drop onto the roots below."}
        </p>
      </div>

      {/* Crisp pixel-art canvas + branch name overlays */}
      <div
        ref={stageBoxRef}
        className={`jk-canvas-frame ${overRoots ? "is-drop-target" : ""} ${allBloomed ? "is-full-bloom" : ""}`}
        onClick={pourWater}
        role="button"
        tabIndex={0}
        aria-label="Water The Lobby tree roots"
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            pourWater();
          }
        }}
      >
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          className="jk-tree-canvas"
        />

        {/* Member branch labels */}
        {CREW_BRANCHES.map((branch, idx) => {
          const lit = idx < bloomedCount;
          return (
            <span
              key={branch.id}
              className={`jk-branch-tag ${lit ? "is-lit" : ""}`}
              style={{
                left: `${branch.labelLeft}%`,
                top: `${branch.labelTop}%`,
                borderColor: lit ? branch.color : undefined,
                color: lit ? branch.color : undefined,
              }}
            >
              {branch.name}
            </span>
          );
        })}

        <span className="jk-tree-sign">THE LOBBY</span>
      </div>

      {/* Warm smile line for the latest bloomed member */}
      <div className="jk-bloom-feed" aria-live="polite">
        {latestBranch ? (
          <p className="jk-bloom-line" key={latestBranch.id}>
            <strong style={{ color: latestBranch.color }}>{latestBranch.name}</strong>
            {" — "}
            {latestBranch.line}
          </p>
        ) : (
          <p className="jk-bloom-line is-hint">
            6 dormant branches waiting for JK&apos;s water...
          </p>
        )}
      </div>

      {/* Controls: Pixelated JK avatar water drop + progress counter */}
      <div className="jk-water-dock">
        {!allBloomed ? (
          <button
            type="button"
            className={`jk-water-btn ${dragging ? "is-dragging" : ""}`}
            onPointerDown={handleDropPointerDown}
            onPointerMove={handleDropPointerMove}
            onPointerUp={handleDropPointerUp}
            onClick={(e) => {
              // Keyboard click fallback (pointer events handle mouse/touch)
              if (e.detail === 0) pourWater();
            }}
          >
            <PixelAvatarDrop avatarUrl={avatarUrl} />
            <span className="jk-water-btn-text">
              <strong>Pour Water ({bloomedCount}/{CREW_BRANCHES.length})</strong>
              <small>Tap or drag onto roots</small>
            </span>
          </button>
        ) : (
          <button
            type="button"
            className="jk-letter-toggle"
            onClick={() => setShowLetter((open) => !open)}
          >
            {showLetter ? "Admire the glowing tree" : "Read Prakash's letter"}
          </button>
        )}
      </div>

      {/* Floating ghost water drop while dragging */}
      {dragging && dragPos && (
        <div
          className="jk-drag-ghost"
          style={{ left: dragPos.x, top: dragPos.y }}
          aria-hidden="true"
        >
          <PixelAvatarDrop avatarUrl={avatarUrl} />
        </div>
      )}

      {/* Full-bloom sincere letter from Prakash */}
      {allBloomed && showLetter && (
        <div className="jk-letter-backdrop" onClick={() => setShowLetter(false)}>
          <div
            className="jk-letter-card"
            role="dialog"
            aria-labelledby="jk-letter-heading"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="jk-kicker">FROM YOUR BRO</span>
            <h4 id="jk-letter-heading" className="jk-letter-heading">
              {PRAKASH_LETTER.heading}
            </h4>
            <div className="jk-letter-body">
              {PRAKASH_LETTER.paragraphs.map((text, idx) => (
                <p key={idx}>{text}</p>
              ))}
            </div>
            <p className="jk-letter-sig">{PRAKASH_LETTER.signature}</p>
            <button
              type="button"
              className="jk-letter-close"
              onClick={() => setShowLetter(false)}
            >
              Back to the tree
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
