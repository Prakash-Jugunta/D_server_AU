// Converts the avatar into a low-resolution pixel-art grid with a limited palette.
// Each visible grid cell becomes one colored square block.
import { clamp, easeOut, mixNumber } from "./timing";
import type { Point, Rect } from "./timing";

export type Particle = {
  u: number; // Center of the grid cell within the square portrait, from 0 to 1.
  v: number;
  startX: number; // Starting position as a fraction of the viewport.
  startY: number;
  delay: number;
  brightness: number;
  color: string;
  alpha: number;
  random: number;
  outsideAvatar: boolean; // Blocks in corners that disappear to form the rounded avatar.
};

type RGB = [number, number, number];

export function loadPortrait(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const timer = window.setTimeout(() => {
      image.onload = null;
      image.onerror = null;
      image.src = "";
      reject(new Error("Portrait took too long to load"));
    }, 5000);

    image.onload = () => {
      window.clearTimeout(timer);
      resolve(image);
    };
    image.onerror = () => {
      window.clearTimeout(timer);
      reject(new Error("Portrait could not be loaded"));
    };

    // Must be set before src so canvas is allowed to read the pixels.
    image.crossOrigin = "anonymous";
    image.src = corsUrl(url);
  });
}

function corsUrl(url: string): string {
  try {
    const parsed = new URL(url, window.location.href);
    if (parsed.hostname === "cdn.discordapp.com" || parsed.hostname === "media.discordapp.net") {
      // Request a larger Discord image. This also avoids reusing a previously
      // cached avatar that was downloaded without CORS headers.
      // Use a still PNG, including when the original Discord avatar is a GIF.
      parsed.pathname = parsed.pathname.replace(/\.(png|jpe?g|gif|webp)$/i, ".png");
      parsed.searchParams.set("size", "512");
      return parsed.toString();
    }
  } catch {
    // Let the image loader report invalid URLs.
  }
  return url;
}

export function createPortraitImage(image: HTMLImageElement): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available");

  // Center-crop like CSS object-fit: cover.
  const side = Math.min(image.naturalWidth, image.naturalHeight);
  if (!side) throw new Error("Portrait has no size");
  ctx.drawImage(
    image,
    (image.naturalWidth - side) / 2,
    (image.naturalHeight - side) / 2,
    side, side, 0, 0, canvas.width, canvas.height,
  );
  return canvas;
}

/** Median cut: repeatedly split the group of colors with the widest range. */
function createPalette(colors: RGB[], count: number): RGB[] {
  if (colors.length === 0) return [];

  function widestChannel(group: RGB[]): { channel: number; range: number } {
    let channel = 0;
    let range = -1;
    for (let c = 0; c < 3; c++) {
      let min = 255;
      let max = 0;
      for (const color of group) {
        min = Math.min(min, color[c]);
        max = Math.max(max, color[c]);
      }
      if (max - min > range) {
        range = max - min;
        channel = c;
      }
    }
    return { channel, range };
  }

  const groups: RGB[][] = [colors];
  while (groups.length < count) {
    let best = -1;
    let bestScore = 0;
    let bestChannel = 0;
    groups.forEach((group, i) => {
      if (group.length < 2) return;
      const { channel, range } = widestChannel(group);
      const score = range * Math.sqrt(group.length);
      if (score > bestScore) {
        best = i;
        bestScore = score;
        bestChannel = channel;
      }
    });
    if (best < 0) break;
    const group = [...groups[best]].sort((a, b) => a[bestChannel] - b[bestChannel]);
    const middle = Math.floor(group.length / 2);
    groups.splice(best, 1, group.slice(0, middle), group.slice(middle));
  }

  return groups.map(group => {
    const sum: RGB = [0, 0, 0];
    for (const color of group) {
      sum[0] += color[0];
      sum[1] += color[1];
      sum[2] += color[2];
    }
    return [
      Math.round(sum[0] / group.length),
      Math.round(sum[1] / group.length),
      Math.round(sum[2] / group.length),
    ];
  });
}

function nearestColor(color: RGB, palette: RGB[]): RGB {
  let best = palette[0];
  let bestDistance = Infinity;
  for (const candidate of palette) {
    const distance = (color[0] - candidate[0]) ** 2
      + (color[1] - candidate[1]) ** 2
      + (color[2] - candidate[2]) ** 2;
    if (distance < bestDistance) {
      best = candidate;
      bestDistance = distance;
    }
  }
  return best;
}

export function portraitGridSize(mobile: boolean): number {
  return mobile ? 72 : 96;
}

export function samplePortrait(portrait: HTMLCanvasElement, gridSize: number): Particle[] {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = gridSize;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas is not available");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(portrait, 0, 0, gridSize, gridSize);
  // This throws if a remote image does not allow cross-origin access.
  const { data } = ctx.getImageData(0, 0, gridSize, gridSize);

  const cells: { x: number; y: number; color: RGB; alpha: number }[] = [];
  for (let y = 0; y < gridSize; y++) {
    for (let x = 0; x < gridSize; x++) {
      const i = (y * gridSize + x) * 4;
      if (data[i + 3] < 32) continue; // Skip nearly transparent pixels.
      cells.push({
        x, y,
        color: [data[i], data[i + 1], data[i + 2]],
        alpha: data[i + 3] / 255,
      });
    }
  }

  const palette = createPalette(cells.map(cell => cell.color), 32);
  return cells.map(cell => {
    const [r, g, b] = nearestColor(cell.color, palette);
    const u = (cell.x + 0.5) / gridSize;
    const v = (cell.y + 0.5) / gridSize;
    return {
      u, v,
      startX: -0.25 + u * 0.65 + (Math.random() - 0.5) * 0.35,
      startY: -0.35 + v * 0.65 + (Math.random() - 0.5) * 0.35,
      // The diagonal sweep reveals the top-left first and bottom-right last.
      delay: ((u + v) / 2) * 1.35 + Math.random() * 0.1,
      brightness: (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255,
      color: "rgb(" + r + ", " + g + ", " + b + ")",
      alpha: cell.alpha,
      random: Math.random(),
      outsideAvatar: false,
    };
  });
}

export function formationPosition(p: Particle, time: number, portrait: Rect, width: number, height: number, duration: number): Point {
  const progress = easeOut(clamp((time - p.delay) / duration));
  const endX = portrait.x + p.u * portrait.width;
  const endY = portrait.y + p.v * portrait.height;
  const startX = p.startX * width;
  const startY = p.startY * height;
  const drift = Math.sin(progress * Math.PI) * (p.random - 0.5) * 70;
  return {
    x: mixNumber(startX, endX, progress) + drift,
    y: mixNumber(startY, endY, progress) - drift * 0.6,
  };
}

/** Mark blocks that fall outside the avatar's rounded corners. */
export function prepareAvatarTargets(particles: Particle[], target: Rect): void {
  const width = Math.max(1, target.width);
  const height = Math.max(1, target.height);
  const radius = clamp(target.radius, 0, Math.min(width, height) / 2);

  for (const p of particles) {
    const x = p.u * width;
    const y = p.v * height;
    const innerX = clamp(x, radius, width - radius);
    const innerY = clamp(y, radius, height - radius);
    p.outsideAvatar = Math.hypot(x - innerX, y - innerY) > radius;
  }
}
