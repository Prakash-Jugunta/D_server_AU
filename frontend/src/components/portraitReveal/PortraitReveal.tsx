/**
 * PortraitReveal
 * Plays once per login: colored pixel blocks form the user's Discord avatar, then fly into
 * the profile card. Clicking anywhere or pressing Escape skips the animation.
 * If the image cannot be loaded or sampled, the dashboard simply stays usable.
 */
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { createPortraitImage, formationPosition, loadPortrait, portraitGridSize, prepareAvatarTargets, samplePortrait } from "./particles";
import type { Particle } from "./particles";
import { AVATAR_SELECTOR, centeredPortrait, flightPosition, flightRect, measureAvatar } from "./flight";
import { hasPlayedPortraitReveal, rememberPortraitReveal } from "./session";
import {
  clamp, easeInOut, FLIGHT_END, FLIGHT_START, FORMATION_END,
  PARTICLE_TRAVEL, TOTAL_TIME, easeOut,
} from "./timing";
import type { Point, Rect } from "./timing";
import "./PortraitReveal.css";

type Props = {
  userId: string;
  avatarUrl: string | null;
};

function hasCustomDiscordAvatar(url: string | null): url is string {
  if (!url || url.includes("/embed/avatars/")) return false;
  try {
    const parsed = new URL(url);
    return parsed.hostname === "cdn.discordapp.com" || parsed.hostname === "media.discordapp.net";
  } catch {
    return false;
  }
}

function createGlowSprite(color: string): HTMLCanvasElement {
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = 32;
  const ctx = sprite.getContext("2d");
  if (ctx) {
    const gradient = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    gradient.addColorStop(0, "rgba(255,255,255,1)");
    gradient.addColorStop(0.15, color);
    gradient.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 32, 32);
  }
  return sprite;
}

function pulseAvatar(): void {
  const avatar = document.querySelector<HTMLElement>(AVATAR_SELECTOR);
  if (!avatar) return;
  avatar.classList.remove("portrait-reveal-pulse");
  void avatar.offsetWidth; // Restart the CSS animation if necessary.
  avatar.classList.add("portrait-reveal-pulse");
  window.setTimeout(() => avatar.classList.remove("portrait-reveal-pulse"), 1000);
}

export default function PortraitReveal({ userId, avatarUrl }: Props) {
  const [active, setActive] = useState(false);
  const [closed, setClosed] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const loadedRef = useRef<{ portrait: HTMLCanvasElement; particles: Particle[]; gridSize: number } | null>(null);

  // Load and sample before showing anything, so a failed image never flashes an overlay.
  useEffect(() => {
    if (!hasCustomDiscordAvatar(avatarUrl) || hasPlayedPortraitReveal(userId)) return;
    let cancelled = false;

    async function prepare(url: string): Promise<void> {
      try {
        const image = await loadPortrait(url);
        if (cancelled || hasPlayedPortraitReveal(userId)) return;
        if (!measureAvatar()) return;
        const portrait = createPortraitImage(image);
        const gridSize = portraitGridSize(window.innerWidth < 700);
        const particles = samplePortrait(portrait, gridSize);
        if (particles.length === 0) return;
        loadedRef.current = { portrait, particles, gridSize };
        setActive(true);
      } catch {
        // Missing images and CORS restrictions silently skip this decorative effect.
        if (!cancelled) rememberPortraitReveal(userId);
      }
    }

    void prepare(avatarUrl);
    return () => { cancelled = true; };
  }, [userId, avatarUrl]);

  useEffect(() => {
    if (!active || closed) return;
    const canvas = canvasRef.current;
    const overlay = overlayRef.current;
    const loaded = loadedRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !overlay || !loaded || !ctx) {
      setClosed(true);
      return;
    }

    rememberPortraitReveal(userId);
    const { portrait, particles, gridSize } = loaded;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // One cached glow sprite per palette color avoids expensive per-block blurs.
    const blockGlows = new Map<string, HTMLCanvasElement>();
    for (const p of particles) {
      if (p.brightness > 0.55 && !blockGlows.has(p.color)) {
        blockGlows.set(p.color, createGlowSprite(p.color.replace("rgb(", "rgba(").replace(")", ",0.4)")));
      }
    }
    const goldGlow = createGlowSprite("rgba(245,199,107,0.75)");
    const purpleGlow = createGlowSprite("rgba(184,167,255,0.75)");

    let width = window.innerWidth;
    let height = window.innerHeight;
    let frame = 0;
    let finished = false;
    let arrived = false;
    let flightPrepared = false;
    let startTime: number | null = null;
    let from = centeredPortrait(width, height);
    let to: Rect = measureAvatar() ?? from;

    function resize(): void {
      if (!canvas) return;
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
      from = centeredPortrait(width, height);
    }

    function finish(): void {
      if (finished) return;
      finished = true;
      cancelAnimationFrame(frame);
      setClosed(true);
      loadedRef.current = null;
    }

    function onKeyDown(event: KeyboardEvent): void {
      if (event.key === "Escape") finish();
    }

    function prepareFlight(): void {
      flightPrepared = true;
      const avatar = document.querySelector<HTMLElement>(AVATAR_SELECTOR);
      if (avatar) {
        const rect = avatar.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > height || rect.right < 0 || rect.left > width) {
          avatar.scrollIntoView({ block: "center", behavior: "instant" });
        }
      }
      const measured = measureAvatar();
      if (measured) {
        to = measured;
        prepareAvatarTargets(particles, measured);
      }
    }

    function drawFinalImage(progress: number): void {
      if (!ctx || progress <= 0) return;
      ctx.save();
      ctx.globalAlpha = progress;
      ctx.beginPath();
      ctx.roundRect(to.x, to.y, to.width, to.height, to.radius);
      ctx.clip();
      ctx.drawImage(portrait, to.x, to.y, to.width, to.height);
      ctx.restore();
    }

    function drawTrail(time: number, progress: number): void {
      if (!ctx) return;
      // A sparkling trail samples earlier positions along the same curved path.
      const fade = time > FLIGHT_END ? 1 - clamp((time - FLIGHT_END) / 0.35) : 1;
      for (let i = 1; i <= 65; i++) {
        const earlier = progress - i * 0.006;
        if (earlier <= 0) break;
        const rect = flightRect(from, to, earlier);
        const seed = Math.sin(i * 12.9898) * 43758.5453;
        const r = seed - Math.floor(seed);
        const spread = 12 + i * 0.9;
        const x = rect.x + rect.width / 2 + Math.cos(i * 2.4 + time * 3) * spread * r;
        const y = rect.y + rect.height / 2 + Math.sin(i * 1.7 + time * 2) * spread * r + i * 0.25;
        const size = (5 + r * 10) * (1 - i / 80);
        ctx.globalAlpha = (1 - i / 66) * fade * (0.55 + 0.45 * Math.sin(time * 15 + i));
        if (ctx.globalAlpha <= 0) continue;
        ctx.drawImage(i % 3 === 0 ? purpleGlow : goldGlow, x - size / 2, y - size / 2, size, size);
      }
    }

    function drawBlock(p: Particle, x: number, y: number, cellWidth: number, cellHeight: number, alpha: number): void {
      if (!ctx) return;
      // Leave a thin gap around each square, like the lakeside LED-pixel art.
      const gapX = Math.max(0.35, cellWidth * 0.16);
      const gapY = Math.max(0.35, cellHeight * 0.16);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.fillRect(
        x - (cellWidth - gapX) / 2,
        y - (cellHeight - gapY) / 2,
        cellWidth - gapX,
        cellHeight - gapY,
      );

      const glow = blockGlows.get(p.color);
      if (glow) {
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = alpha * 0.22;
        ctx.drawImage(glow, x - cellWidth, y - cellHeight, cellWidth * 2, cellHeight * 2);
        ctx.globalCompositeOperation = "source-over";
      }
    }

    function drawReduced(time: number): void {
      const opacity = time < 0.4 ? time / 0.4 : 1 - clamp((time - 1.3) / 0.4);
      overlay!.style.opacity = String(clamp(opacity));
      for (const p of particles) {
        drawBlock(p, from.x + p.u * from.width, from.y + p.v * from.height,
          from.width / gridSize, from.height / gridSize, p.alpha);
      }
      if (time >= 1.7) finish();
    }

    function draw(now: number): void {
      if (finished || !ctx || !overlay) return;
      if (startTime === null) startTime = now;
      const time = (now - startTime) / 1000;
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, width, height);

      if (reducedMotion) {
        drawReduced(time);
        if (!finished) frame = requestAnimationFrame(draw);
        return;
      }

      const flying = time >= FLIGHT_START;
      const progress = clamp((time - FLIGHT_START) / (FLIGHT_END - FLIGHT_START));
      if (flying) {
        if (!flightPrepared) prepareFlight();
        const measured = measureAvatar();
        if (!measured && !arrived) {
          finish();
          return;
        }
        if (measured) to = measured;
      }

      // Reveal the dashboard during the flight, completely fading after arrival.
      const background = time < FORMATION_END
        ? clamp(time / 0.25)
        : 1 - easeInOut(progress) * 0.65;
      const ending = clamp((time - FLIGHT_END) / (TOTAL_TIME - FLIGHT_END));
      overlay.style.backgroundColor = "rgba(12, 12, 32, " + (0.95 * background * (1 - ending)) + ")";

      if (time >= FLIGHT_END && !arrived) {
        arrived = true;
        pulseAvatar();
      }

      ctx.globalCompositeOperation = "lighter";
      if (flying) drawTrail(time, progress);
      ctx.globalCompositeOperation = "source-over";

      const current = flying ? flightRect(from, to, progress) : from;
      for (const p of particles) {
        if (!flying && time < p.delay) continue;

        const point: Point = flying
          ? flightPosition(p, from, to, progress)
          : formationPosition(p, time, from, width, height, PARTICLE_TRAVEL);

        const formation = clamp((time - p.delay) / PARTICLE_TRAVEL);
        const appear = flying ? 1 : clamp(formation / 0.15);
        const corner = flying && p.outsideAvatar ? 1 - easeInOut(progress) : 1;
        const incomingSize = flying ? 1 : 0.45 + 0.55 * easeOut(formation);

        drawBlock(
          p, point.x, point.y,
          Math.max(1, current.width / gridSize * incomingSize),
          Math.max(1, current.height / gridSize * incomingSize),
          p.alpha * appear * corner * (1 - ending),
        );
      }

      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      // Blend into the actual picture at the destination before revealing the card's avatar.
      const imageProgress = clamp((progress - 0.82) / 0.18) * (1 - ending);
      drawFinalImage(imageProgress);
      ctx.globalAlpha = 1;

      if (time >= TOTAL_TIME) {
        finish();
        return;
      }
      frame = requestAnimationFrame(draw);
    }

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("keydown", onKeyDown);
    overlay.addEventListener("click", finish);
    frame = requestAnimationFrame(draw);

    return () => {
      finished = true;
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("keydown", onKeyDown);
      overlay.removeEventListener("click", finish);
    };
  }, [active, closed, userId]);

  if (!active || closed) return null;

  return createPortal(
    <div ref={overlayRef} className="portrait-reveal" aria-label="Welcome animation">
      <canvas ref={canvasRef} className="portrait-reveal-canvas" aria-hidden="true" />
      <button
        type="button"
        className="portrait-reveal-skip"
        onClick={() => setClosed(true)}
      >
        Click or press Esc to skip
      </button>
    </div>,
    document.body,
  );
}
