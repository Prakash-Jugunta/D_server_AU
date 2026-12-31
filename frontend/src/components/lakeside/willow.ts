// The willow and its swing, always anchored to the right edge.
// Coordinates below use the original 135 x 162 tree design. The X() and Y()
// functions map that design onto the current screen; narrow screens crop the
// left-hand hanging foliage while keeping the trunk and swing visible.

import {
  PixelGrid, clamp, curveAt, hex, mix, noise, ramp, random, wave,
} from "./pixels";
import type { Color, Point } from "./pixels";
import type { Season } from "./seasons";

const SWING_CYCLES = 15; // 15 swings in 60 seconds = a 4-second period.
const SWING_STRENGTH = 0.065;
const ROPE = hex("#c0a675");
const ROPE_LIGHT = hex("#dfca9b");

export function treeLayout(width: number, height: number) {
  const portrait = width < height * 0.8;
  const treeWidth = portrait
    ? Math.min(width * 1.08, height * 0.88)
    : Math.min(width, height * 0.76);
  return {
    left: width - treeWidth,
    width: treeWidth,
    height,
  };
}

type MovingPixel = {
  x: number;
  y: number;
  localX: number;
  localY: number;
  color: Color;
};

export function createWillow(width: number, height: number, season: Season) {
  const layout = treeLayout(width, height);
  const sx = layout.width / 135;
  const sy = height / 162;
  const X = (x: number) => layout.left + x * sx;
  const Y = (y: number) => y * sy;
  const scale = Math.sqrt(sx * sy);
  const point = (x: number, y: number): Point => ({ x, y });

  const fixed = new PixelGrid(width, height);
  const moving = new PixelGrid(width, height);
  const movingPixels: MovingPixel[] = [];

  function bezier(a: Point, b: Point, c: Point, d: Point, t: number): Point {
    const q = 1 - t;
    return {
      x: q ** 3 * a.x + 3 * q ** 2 * t * b.x + 3 * q * t ** 2 * c.x + t ** 3 * d.x,
      y: q ** 3 * a.y + 3 * q ** 2 * t * b.y + 3 * q * t ** 2 * c.y + t ** 3 * d.y,
    };
  }

  function lowerBranch(t: number): Point {
    return bezier(point(120, 57), point(91, 22), point(39, 28), point(3, 46), t);
  }

  // Main branches are drawn once into the cached tree canvas.
  function drawBranch(a: Point, b: Point, c: Point, d: Point, startWidth: number, endWidth: number): void {
    const steps = Math.ceil(220 * Math.max(1, sx, sy));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const center = bezier(a, b, c, d, t);
      const radius = Math.max(0.5, (startWidth + (endWidth - startWidth) * t) * scale / 2);
      const cx = X(center.x);
      const cy = Y(center.y);
      for (let y = Math.floor(cy - radius); y <= Math.ceil(cy + radius); y++) {
        for (let x = Math.floor(cx - radius); x <= Math.ceil(cx + radius); x++) {
          if (Math.hypot(x - cx, y - cy) <= radius) {
            fixed.set(x, y, mix(hex("#17150d"), hex("#51402a"), random(x, y, 12) * 0.7));
          }
        }
      }
    }
  }

  drawBranch(point(123, 28), point(99, -2), point(40, 3), point(5, 27), 7, 2);
  drawBranch(point(120, 57), point(91, 22), point(39, 28), point(3, 46), 6.5, 1.5);

  const bottomEdge: [number, number][] = [
    [0, 0.20], [0.07, 0.29], [0.16, 0.34], [0.25, 0.32],
    [0.34, 0.26], [0.43, 0.215], [0.53, 0.22], [0.63, 0.235],
    [0.73, 0.27], [0.81, 0.30], [0.88, 0.27], [0.94, 0.20], [1, 0.12],
  ];

  const openings = [
    { x: 0.10, y: 0.19, rx: 0.045, ry: 0.035 },
    { x: 0.25, y: 0.09, rx: 0.045, ry: 0.055 },
    { x: 0.49, y: 0.005, rx: 0.07, ry: 0.025 },
    { x: 0.72, y: 0.12, rx: 0.035, ry: 0.023 },
  ];

  // Drooping twigs move only near their lower ends.
  for (let i = 0; i < 9; i++) {
    const lx = 5 + i * 5.5 + random(i, 0, 13) * 3;
    const top = curveAt(bottomEdge, lx / 135) * 162 - 4;
    const length = 15 + random(i, 1, 13) * 24;
    for (let n = 0; n <= Math.ceil(length * sy); n++) {
      const ly = top + n / sy;
      const x = lx + Math.sin(n * 0.12 + i) * 0.7;
      movingPixels.push({
        x: X(x), y: Y(ly), localX: x, localY: ly, color: hex("#35401e"),
      });
    }
  }

  // The crown tapers toward its left tip instead of ending in a straight edge.
  const topEdge: [number, number][] = [
    [0, 0.18], [0.06, 0.13], [0.14, 0.075], [0.25, 0.025],
    [0.36, -0.04], [1, -0.04],
  ];

  function drawCanopy(): void {
    for (let y = 0; y < Math.ceil(height * 0.43); y++) {
      for (let x = Math.max(0, Math.floor(layout.left)); x < width; x++) {
        const lx = (x - layout.left) / sx;
        const ly = y / sy;
        const u = lx / 135;
        const v = ly / 162;
        const small = noise(lx / 3.2, ly / 3.2, 2);
        const large = noise(lx / 13, ly / 11, 3) * 0.68 + noise(lx / 6, ly / 5, 4) * 0.32;
        const r = random(x, y, 1);
        const edge = curveAt(bottomEdge, u);
        if (v > edge + (small - 0.5) * 0.055 + (r - 0.5) * 0.018) continue;
        const top = curveAt(topEdge, u);
        if (v < top + (small - 0.5) * 0.045 + (r - 0.5) * 0.015) continue;

        const inOpening = openings.some(o =>
          ((u - o.x) / o.rx) ** 2 + ((v - o.y) / o.ry) ** 2 < 1 + (small - 0.5) * 1.3);
        if (inOpening) continue;

        let light = 0.05 + large * 0.67 + (small - 0.5) * 0.46 + (r - 0.5) * 0.18;
        light += (1 - u) * 0.13;
        if (u < 0.38 && v > 0.18) light += 0.24;
        light += Math.exp(-Math.abs(edge - v) * 50) * 0.2;
        light -= 0.23 * Math.exp(-(((u - 0.8) / 0.17) ** 2 + ((v - 0.1) / 0.1) ** 2));
        light -= 0.18 * Math.exp(-(((u - 0.43) / 0.12) ** 2 + ((v - 0.09) / 0.08) ** 2));
        fixed.set(x, y, ramp(season.leaves, light));
      }
    }
  }

  drawCanopy();

  // Hanging willow curtains, mostly on the left side of the crown.
  for (let strand = 0; strand < 49; strand++) {
    const rightSide = strand >= 41;
    const x0 = rightSide
      ? 91 + random(strand, 0, 17) * 24
      : 2 + random(strand, 0, 17) * 55;
    const start = curveAt(bottomEdge, x0 / 135) * 162 - 4;
    const length = rightSide
      ? 5 + random(strand, 1, 17) * 12
      : (12 + random(strand, 1, 17) * 33) * (1 - x0 / 110);
    const light = 0.43 + random(strand, 2, 17) * 0.42;

    for (let n = 0; n < Math.ceil(length * sy); n++) {
      const ly = start + n / sy;
      const lx = x0 + Math.sin(ly * 0.16 + strand) * 0.8;
      if (n / sy > length * 0.6 && random(strand, n, 18) < 0.3) continue;
      const color = ramp(season.leaves, light + (random(strand, n, 19) - 0.5) * 0.25);
      movingPixels.push({ x: X(lx), y: Y(ly), localX: lx, localY: ly, color });
      // Widen strands on larger trees so they do not become too sparse.
      if (sx > 1.3 && n / sy < length * 0.45) {
        movingPixels.push({ x: X(lx) + 1, y: Y(ly), localX: lx, localY: ly, color });
      }
    }
  }

  function drawTrunk(): void {
    for (let y = Math.floor(Y(10)); y <= Math.ceil(Y(128)); y++) {
      const ly = y / sy;
      const flare = clamp((ly - 108) / 19) ** 2 * 10;
      const hidden = clamp((32 - ly) / 22) * 18;
      // Keep the trunk from taking over narrow portrait screens.
      const inset = width < height * 0.8 ? 6 : 0;
      const left = 117 + inset + Math.sin(ly * 0.055) * 1.5 - flare + hidden;
      for (let x = Math.max(0, Math.floor(X(left))); x < width; x++) {
        const lx = (x - layout.left) / sx;
        if (ly > 125 + Math.sin(lx * 0.7) * 1.5 + random(x, 0, 20) * 2) continue;
        const bark = noise(lx / 1.5, ly / 10, 21);
        const rim = lx < left + 2 ? 0.18 : 0;
        fixed.set(x, y, mix(hex("#100d09"), hex("#59402b"), 0.18 + bark * 0.48 + rim));
      }
    }
  }

  drawTrunk();
  fixed.flush();

  function branchAtX(x: number): Point {
    let low = 0;
    let high = 1;
    for (let i = 0; i < 20; i++) {
      const mid = (low + high) / 2;
      if (lowerBranch(mid).x > x) low = mid;
      else high = mid;
    }
    return lowerBranch((low + high) / 2);
  }

  const anchors = [branchAtX(71), branchAtX(93)].map(a => point(X(a.x), Y(a.y)));
  const seatY = Y(113);

  function drawSwing(t: number): void {
    const angle = SWING_STRENGTH * wave(t, SWING_CYCLES);
    const offset = (seatY - anchors[0].y) * Math.sin(angle) * Math.min(1, sx / sy + 0.25);
    const y = seatY - Math.abs(offset) * 0.06;
    const ends = anchors.map(anchor => point(anchor.x + offset, y));

    anchors.forEach((anchor, i) => {
      const end = ends[i];
      moving.line(anchor, end, i === 0 ? ROPE : ROPE_LIGHT);
      moving.line(point(end.x, end.y - 4), point(end.x - 2, end.y), ROPE);
      moving.line(point(end.x, end.y - 4), point(end.x + 1, end.y), ROPE);
    });

    for (let x = Math.round(ends[0].x) - 3; x <= Math.round(ends[1].x) + 3; x++) {
      moving.set(x, y, hex("#c1a575"));
      moving.set(x, y + 1, hex("#785734"));
      if (sy > 0.7) moving.set(x, y + 2, hex("#49321e"));
    }
  }

  function drawMoving(t: number): void {
    moving.clear();
    for (const pixel of movingPixels) {
      const depth = clamp((pixel.localY - 40) / 40);
      const offset = Math.round(wave(t, 9, pixel.localX * 0.035) * depth * 1.5);
      moving.set(pixel.x + offset, pixel.y, pixel.color);
    }
    drawSwing(t);
    moving.flush();
  }

  return { fixed, moving, drawMoving, layout };
}
