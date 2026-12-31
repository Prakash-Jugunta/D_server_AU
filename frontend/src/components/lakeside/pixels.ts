// Small drawing and noise helpers shared by the lakeside scene layers.
// The scene is a grid of RGB colors; all randomness is fixed so every page load
// draws the same tree and landscape.

export const LOOP_SECONDS = 60;
export const TAU = Math.PI * 2;

export type Color = [number, number, number];
export type Point = { x: number; y: number };

export function hex(value: string): Color {
  const n = parseInt(value.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function clamp(value: number, min = 0, max = 1): number {
  return Math.max(min, Math.min(max, value));
}

/** Smooth transition from 0 to 1 between two points in time. */
export function transition(value: number, start: number, end: number): number {
  const p = clamp((value - start) / (end - start));
  return p * p * (3 - 2 * p);
}

export function mix(a: Color, b: Color, amount: number): Color {
  const p = clamp(amount);
  return [
    a[0] + (b[0] - a[0]) * p,
    a[1] + (b[1] - a[1]) * p,
    a[2] + (b[2] - a[2]) * p,
  ];
}

export function shade(color: Color, amount: number): Color {
  return [color[0] * amount, color[1] * amount, color[2] * amount];
}

/** Pick a color from a list of shades, from darkest to brightest. */
export function ramp(colors: Color[], value: number): Color {
  const p = clamp(value) * (colors.length - 1);
  const i = Math.min(colors.length - 2, Math.floor(p));
  return mix(colors[i], colors[i + 1], p - i);
}

export function random(x: number, y: number = 0, seed: number = 0): number {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(seed, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** Smooth clusters of noise, used for foliage, clouds and grass shading. */
export function noise(x: number, y: number, seed: number = 0): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = transition(x - ix, 0, 1);
  const fy = transition(y - iy, 0, 1);
  const a = random(ix, iy, seed);
  const b = random(ix + 1, iy, seed);
  const c = random(ix, iy + 1, seed);
  const d = random(ix + 1, iy + 1, seed);
  const top = a + (b - a) * fx;
  const bottom = c + (d - c) * fx;
  return top + (bottom - top) * fy;
}

/** A sine wave that completes a whole number of cycles in one animation loop. */
export function wave(time: number, cycles: number, phase: number = 0): number {
  return Math.sin((TAU * time * cycles) / LOOP_SECONDS + phase);
}

/** Interpolate a smooth curve through [position, value] control points. */
export function curveAt(points: [number, number][], position: number): number {
  if (position <= points[0][0]) return points[0][1];
  for (let i = 0; i < points.length - 1; i++) {
    const [x0, y0] = points[i];
    const [x1, y1] = points[i + 1];
    if (position <= x1) {
      const p = transition(position, x0, x1);
      return y0 + (y1 - y0) * p;
    }
  }
  return points[points.length - 1][1];
}

/** A low-resolution canvas layer. Transparent pixels let layers below show through. */
export class PixelGrid {
  readonly canvas: HTMLCanvasElement;
  readonly context: CanvasRenderingContext2D;
  readonly image: ImageData;
  readonly width: number;
  readonly height: number;

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.canvas = document.createElement("canvas");
    this.canvas.width = width;
    this.canvas.height = height;
    const context = this.canvas.getContext("2d");
    if (!context) throw new Error("Canvas 2D is not available");
    this.context = context;
    this.image = context.createImageData(width, height);
  }

  set(x: number, y: number, color: Color, opacity: number = 1): void {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.width || y >= this.height || opacity <= 0) return;
    const i = (y * this.width + x) * 4;
    const d = this.image.data;

    // Blend with the existing pixel, including its transparency.
    if (opacity >= 1 || d[i + 3] === 0) {
      d[i] = color[0];
      d[i + 1] = color[1];
      d[i + 2] = color[2];
      d[i + 3] = opacity * 255;
    } else if (d[i + 3] === 255) {
      d[i] += (color[0] - d[i]) * opacity;
      d[i + 1] += (color[1] - d[i + 1]) * opacity;
      d[i + 2] += (color[2] - d[i + 2]) * opacity;
    } else {
      const previous = d[i + 3] / 255;
      const alpha = opacity + previous * (1 - opacity);
      for (let c = 0; c < 3; c++) {
        d[i + c] = (color[c] * opacity + d[i + c] * previous * (1 - opacity)) / alpha;
      }
      d[i + 3] = alpha * 255;
    }
  }

  line(from: Point, to: Point, color: Color, opacity: number = 1): void {
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y))));
    for (let i = 0; i <= steps; i++) {
      const p = i / steps;
      this.set(from.x + (to.x - from.x) * p, from.y + (to.y - from.y) * p, color, opacity);
    }
  }

  ellipse(cx: number, cy: number, rx: number, ry: number, color: Color): void {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) this.set(x, y, color);
      }
    }
  }

  clear(): void {
    this.image.data.fill(0);
  }

  flush(): void {
    this.context.putImageData(this.image, 0, 0);
  }
}
