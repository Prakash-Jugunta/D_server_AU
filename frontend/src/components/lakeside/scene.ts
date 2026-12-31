// Procedural summer landscape that fills the whole hero.
// Static layers are painted once into offscreen canvases whenever the size
// changes. Each animation frame redraws only clouds, sunlight, water details
// and the moving parts of the willow. The tree stays anchored to the right.

import {
  PixelGrid, TAU, LOOP_SECONDS,
  clamp, hex, mix, noise, ramp, random, shade, transition, wave,
} from "./pixels";
import type { Color } from "./pixels";
import { getSeason } from "./seasons";
import { createWillow, treeLayout } from "./willow";

const WHITE = hex("#ffffff");
const SPARKLE = hex("#c1fff3");

export function createLakeside(width: number, height: number) {
  const W = width;
  const H = height;
  const season = getSeason();
  const tree = treeLayout(W, H);
  const horizon = Math.round(H * 0.50);
  const willow = createWillow(W, H, season);

  const sky = new PixelGrid(W, H);
  const sunlight = new PixelGrid(W, H);
  const farShore = new PixelGrid(W, H);
  const lake = new PixelGrid(W, H);
  const waterDetails = new PixelGrid(W, H);
  const foreground = new PixelGrid(W, H);
  const scene = new PixelGrid(W, H);

  // Measure from the right so the landscape stays consistent beside the willow.
  const fromRight = (x: number) => W - 1 - x;
  const forestTops = new Float32Array(W).fill(horizon - 2);
  const bank = new Float32Array(W);

  // Glittering sun path sits to the left of the swing.
  const sunCenter = W < H * 0.8
    ? W * 0.25
    : clamp(tree.left + tree.width * 0.30, W * 0.15, W * 0.58);

  for (let x = 0; x < W; x++) {
    const d = fromRight(x);
    bank[x] = Math.round(
      H * 0.745 + Math.sin(d * 0.035 + 1) * H * 0.009
      + Math.sin(d * 0.11) * 0.8 + (random(x, 0, 6) - 0.5) * 1.4,
    );
  }

  function drawSky(): void {
    for (let y = 0; y <= horizon; y++) {
      const skyColor = mix(season.skyTop, season.skyBottom, transition(y, 0, horizon));
      for (let x = 0; x < W; x++) {
        const texture = (noise(fromRight(x) / 12, y / 9, 3) - 0.5) * 0.08;
        sky.set(x, y, shade(skyColor, 1 + texture));
      }
    }
    sky.flush();
  }

  // Each cloud is a small cached sprite that can drift across the sky.
  const clouds = Array.from({ length: Math.max(3, Math.ceil(W / 45)) }, (_, i) => {
    const cloudWidth = Math.round(24 + random(i, 0, 40) * 30);
    const cloudHeight = Math.round(10 + random(i, 1, 40) * 7);
    const sprite = new PixelGrid(cloudWidth, cloudHeight);

    for (let y = 0; y < cloudHeight; y++) {
      for (let x = 0; x < cloudWidth; x++) {
        const u = x / cloudWidth;
        const v = y / cloudHeight;
        let density = 0;
        for (let puff = 0; puff < 5; puff++) {
          const cx = 0.18 + puff * 0.16;
          const cy = puff === 2 ? 0.42 : puff === 0 || puff === 4 ? 0.65 : 0.55;
          const rx = puff === 2 ? 0.22 : 0.18;
          const ry = puff === 2 ? 0.4 : 0.3;
          density = Math.max(density, 1 - ((u - cx) / rx) ** 2 - ((v - cy) / ry) ** 2);
        }
        density += (noise(x / 3, y / 3, 41 + i) - 0.5) * 0.35;
        if (density > 0 && v < 0.88) {
          const color = mix(season.cloud, season.skyBottom, v * 0.45);
          sprite.set(x, y, color, Math.min(0.82, 0.45 + density));
        }
      }
    }
    sprite.flush();
    return {
      sprite,
      start: random(i, 2, 40),
      y: Math.round(H * (0.10 + random(i, 3, 40) * 0.27)),
      laps: 1 + (i % 2),
    };
  });

  // Precompute the unchanging light around the sun in the top-left corner.
  const sunGlow = new Float32Array(W * (horizon + 1));
  for (let y = 0; y <= horizon; y++) {
    for (let x = 0; x < W; x++) {
      sunGlow[y * W + x] = Math.exp(-((x / Math.max(30, W * 0.25)) ** 2 + (y / (H * 0.35)) ** 2));
    }
  }

  function drawSunbeams(t: number): void {
    const drift = wave(t, 2) * 0.35;
    const strength = 0.85 + wave(t, 5) * 0.1;
    const data = sunlight.image.data;
    for (let y = 0; y <= horizon; y++) {
      const fade = 1 - transition(y, horizon * 0.65, horizon) * 0.65;
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        const diagonal = x - y * 0.65;
        const beamWave = 0.5 + 0.5 * Math.sin(diagonal * 0.12 + drift);
        const b2 = beamWave * beamWave;
        const beam = b2 * b2 * b2;
        const alpha = clamp((beam * 0.15 + sunGlow[i] * 0.35) * strength * fade);
        data[i * 4] = season.sunlight[0];
        data[i * 4 + 1] = season.sunlight[1];
        data[i * 4 + 2] = season.sunlight[2];
        data[i * 4 + 3] = alpha * 255;
      }
    }
    sunlight.flush();
  }

  function drawFarShore(): void {
    const hillScale = Math.min(1.3, Math.max(0.65, H / 150));
    for (let x = 0; x < W; x++) {
      const d = fromRight(x);
      const distant = horizon - hillScale * (
        17 + 9 * Math.sin(d / 48 + 0.8) + 5 * Math.sin(d / 21 + 2)
        + noise(d / 9, 0, 50) * 3
      );
      const near = horizon - hillScale * (
        7 + 4 * Math.sin(d / 32 + 2.5) + 3 * Math.sin(d / 15)
      );
      for (let y = Math.floor(distant); y <= horizon; y++) {
        let color = y >= near ? season.nearHills : season.distantHills;
        color = shade(color, 0.97 + random(x, y, 51) * 0.06);
        farShore.set(x, y, color);
      }
    }

    // Draw distant, lighter pines first, then a darker row in front.
    for (let row = 0; row < 2; row++) {
      const count = Math.ceil(W / (row === 0 ? 4 : 5)) + 5;
      for (let i = 0; i < count; i++) {
        const center = W - i * (row === 0 ? 4 : 5) + random(i, row, 52) * 4;
        const pineHeight = (row === 0 ? 5 : 6) + random(i, row, 53) * (row === 0 ? 8 : 11);
        const halfWidth = 2 + random(i, row, 54) * 3.5;
        const base = horizon - (row === 0 ? 2 : 0);
        for (let y = Math.floor(base - pineHeight); y <= base; y++) {
          const progress = (y - (base - pineHeight)) / pineHeight;
          const tier = 0.72 + 0.28 * ((progress * 3) % 1);
          const spread = Math.max(0, progress) * halfWidth * tier;
          for (let x = Math.floor(center - spread); x <= Math.ceil(center + spread); x++) {
            if (x < 0 || x >= W || Math.abs(x - center) > spread + 0.25) continue;
            const color = row === 0
              ? mix(season.farForest, season.nearHills, 0.43)
              : shade(season.farForest, 0.9 + random(x, y, 55) * 0.22);
            farShore.set(x, y, color);
            forestTops[x] = Math.min(forestTops[x] || horizon, y);
          }
        }
      }
    }

    for (let x = 0; x < W; x++) farShore.set(x, horizon, season.farForest);
    farShore.flush();
  }

  function drawLakeBase(): void {
    for (let x = 0; x < W; x++) {
      for (let y = horizon + 1; y <= bank[x]; y++) {
        const depth = (y - horizon) / (H * 0.75 - horizon);
        let color = mix(season.lakeFar, season.lakeNear, transition(depth, 0.05, 0.6));
        color = shade(color, 0.9 + depth * 0.12);
        const mirroredY = horizon - (y - horizon);
        if (mirroredY >= forestTops[x]) {
          color = mix(color, season.farForest, 0.48 * (1 - clamp(depth)));
        } else if (depth < 0.35) {
          color = mix(color, season.distantHills, 0.18 * (1 - depth / 0.35));
        }
        // Broad, soft sunlight reflected across the lake.
        const spread = 5 + depth * 22;
        const dx = (x - sunCenter) / spread;
        color = mix(color, season.waterGlow, Math.exp(-dx * dx) * 0.32);
        lake.set(x, y, color);
      }
    }
    lake.flush();
  }

  // Precompute the water pixels and their fixed random values.
  type WaterPixel = {
    x: number;
    y: number;
    depth: number;
    random: number;
    phase: number;
  };
  const waterPixels: WaterPixel[] = [];
  for (let y = horizon + 1; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (y > bank[x]) continue;
      waterPixels.push({
        x, y,
        depth: clamp((y - horizon) / (H * 0.75 - horizon)),
        random: random(Math.floor(x / 3), y, 10),
        phase: random(Math.floor(x / 3), y, 9) * TAU,
      });
    }
  }

  // A precomputed ripple texture avoids generating noise every frame.
  const rippleTexture = new Float32Array(W * H);
  for (let y = horizon + 1; y < H; y++) {
    for (let x = 0; x < W; x++) {
      rippleTexture[y * W + x] = noise(x / 10, y * 0.9, 7);
    }
  }

  function drawWaterDetails(t: number): void {
    waterDetails.clear();
    const data = waterDetails.image.data;
    const center = sunCenter + wave(t, 1) * 4;

    function put(x: number, y: number, color: Color, alpha: number): void {
      const i = (y * W + x) * 4;
      data[i] = color[0];
      data[i + 1] = color[1];
      data[i + 2] = color[2];
      data[i + 3] = clamp(alpha) * 255;
    }

    for (const pixel of waterPixels) {
      const { x, y, depth } = pixel;
      const shift = Math.round(wave(t, 3, y * 0.5) * 2 + wave(t, 2, y * 0.2));
      const tx = ((x + shift) % W + W) % W;
      const ripple = rippleTexture[y * W + tx];
      const spread = 4 + depth * 20;
      const dx = (x - center - Math.sin(y * 0.7) * 2) / spread;
      const sunPath = Math.exp(-dx * dx * 1.2);
      const flicker = 0.5 + 0.5 * wave(t, 12 + (y % 13), pixel.phase);
      const glint = sunPath * (0.2 + flicker * 0.95) * season.sparkle;

      if (glint > 0.65 && pixel.random > 0.22) {
        put(x, y, flicker > 0.82 ? WHITE : SPARKLE, clamp((glint - 0.55) * 1.6));
      } else if (ripple > 0.68) {
        put(x, y, season.lakeFar, (ripple - 0.68) * 1.5);
      } else if (ripple < 0.25) {
        put(x, y, season.farForest, (0.25 - ripple) * 0.65);
      } else if (pixel.random > 0.985 && flicker > 0.55) {
        put(x, y, SPARKLE, 0.35 * flicker);
      }
    }
    waterDetails.flush();
  }

  function drawGrass(): void {
    for (let x = 0; x < W; x++) {
      for (let y = bank[x]; y < H; y++) {
        const d = fromRight(x);
        const tx = (x - tree.left) / tree.width;
        const v = (y - H * 0.745) / (H * 0.255);
        const large = noise(d / 13, y / 10, 3);
        const small = noise(d / 3, y / 3, 2);
        const wobble = (large - 0.5) * 0.25;
        const shadowLeft = transition(tx + wobble, 0.30 - v * 0.4, 0.44 - v * 0.4);
        const shadowRight = 1 - transition(tx + wobble, 0.92 - v * 0.35, 1.08 - v * 0.35);
        const light = 0.79 + (large - 0.5) * 0.48 + (small - 0.5) * 0.23
          + (random(x, y, 60) - 0.5) * 0.12 - shadowLeft * shadowRight * 0.62;
        foreground.set(x, y, ramp(season.grass, light));
      }
      if (random(x, 0, 11) > 0.45) {
        foreground.line(
          { x, y: bank[x] },
          { x, y: bank[x] - 1 - Math.floor(random(x, 1, 11) * 2) },
          season.grass[4],
        );
      }
    }
  }

  function drawRock(cx: number, cy: number, rx: number, ry: number, seed: number): void {
    foreground.ellipse(cx, cy + 1, rx + 2, Math.max(1, ry * 0.35), hex("#315f4d"));
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + 1); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const nx = (x - cx) / rx;
        const ny = (y - cy) / ry;
        if (nx * nx + ny * ny > 1 + (random(x, y, seed) - 0.5) * 0.15) continue;
        const light = 0.65 - ny * 0.25 - nx * 0.18 + (random(x, y, seed + 1) - 0.5) * 0.18;
        foreground.set(x, y, ramp(
          [hex("#3e5149"), hex("#59685b"), hex("#78806b"), hex("#a0a58a")], light,
        ));
      }
    }
  }

  function drawDock(): void {
    // The dock extends upward from the foreground into the lake.
    const center = W < H * 0.8
      ? -20
      : tree.left - 8 * (H / 150);
    const scale = clamp(H / 150, 0.7, 1.5);
    const top = Math.round(H * 0.625);
    const bottom = Math.round(H * 0.82);
    const height = bottom - top;

    function halfWidth(y: number): number {
      return (4 + 9 * (y - top) / height) * scale;
    }
    function middle(y: number): number {
      return center + 7 * scale * (1 - (y - top) / height);
    }

    // Reflection underneath the dock.
    for (let y = top; y < H * 0.76; y++) {
      const half = halfWidth(y);
      foreground.line(
        { x: middle(y) - half - 1, y: y + 3 },
        { x: middle(y) + half + 3, y: y + 3 },
        hex("#164e4b"), 0.5,
      );
    }

    // Support posts.
    for (let i = 0; i < 3; i++) {
      const y = top + 2 + i * height * 0.32;
      for (const side of [-1, 1]) {
        const x = Math.round(middle(y) + side * halfWidth(y));
        const postHeight = Math.round((5 + i * 2) * scale);
        for (let p = 0; p < Math.max(1, Math.round(1.5 * scale)); p++) {
          foreground.line({ x: x + p, y: y - 3 * scale }, { x: x + p, y: y + postHeight }, hex("#49351f"));
          foreground.set(x + p, y - 3 * scale, hex("#b99b68"));
        }
      }
    }

    for (let y = top; y <= bottom; y++) {
      const half = halfWidth(y);
      const plank = Math.floor((y - top) / Math.max(2, Math.round(3 * scale)));
      const seam = (y - top) % Math.max(2, Math.round(3 * scale)) === 0;
      for (let x = Math.round(middle(y) - half); x <= Math.round(middle(y) + half); x++) {
        const base = mix(hex("#80603b"), hex("#b69460"), random(plank, 0, 70));
        let color = shade(base, 0.92 + random(x, y, 71) * 0.12);
        if (seam) color = hex("#594128");
        if (x === Math.round(middle(y) - half) || x === Math.round(middle(y) + half)) {
          color = hex("#4d3824");
        }
        foreground.set(x, y, color);
      }
      if (y === top) {
        for (let x = Math.round(middle(y) - half); x <= Math.round(middle(y) + half); x++) {
          foreground.set(x, y + 1, hex("#c0a071"));
        }
      }
    }
  }

  function drawReeds(cx: number, base: number, count: number, seed: number): void {
    for (let i = 0; i < count; i++) {
      const x = cx + (random(i, seed, 80) - 0.5) * count * 1.5;
      const h = (5 + random(i, seed, 81) * 12) * clamp(H / 150, 0.7, 1.4);
      const lean = (random(i, seed, 82) - 0.5) * 6;
      const color = season.grass[2 + (i % 3)];
      foreground.line({ x, y: base }, { x: x + lean, y: base - h }, color);
      foreground.line(
        { x: x + lean * 0.3, y: base - h * 0.3 },
        { x: x + (lean < 0 ? -3 : 3), y: base - h * 0.65 },
        season.grass[3],
      );
      if (i % 3 === 0) {
        foreground.line(
          { x: x + lean * 0.85, y: base - h * 0.85 },
          { x: x + lean, y: base - h },
          hex("#70502e"),
        );
      }
    }
  }

  function drawForeground(): void {
    drawGrass();
    drawDock();

    const count = Math.max(4, Math.ceil(W / 24));
    for (let i = 0; i < count; i++) {
      const x = Math.round(W - 8 - i * (W / count) + (random(i, 0, 90) - 0.5) * 12);
      const safeX = clamp(x, 0, W - 1);
      const edge = bank[safeX];

      if (i % 2 === 0) drawReeds(x, edge + 2, 4 + Math.floor(random(i, 1, 90) * 5), i);
      const nearSwing = x > tree.left + tree.width * 0.43 && x < tree.left + tree.width * 0.83;
      if (i % 3 === 1 && !nearSwing) {
        const size = (2.5 + random(i, 2, 90) * 4) * clamp(H / 150, 0.7, 1.4);
        drawRock(x, edge + 1, size * 1.5, size, 100 + i);
        drawRock(x + size * 2, edge + 2, size * 0.7, size * 0.5, 140 + i);
      }
    }

    // Grass tufts and small wildflowers scattered across the foreground.
    const flowers: Color[] = [hex("#fff3cf"), hex("#ffe16b"), hex("#f4b6c8"), hex("#d7c5ff")];
    const tufts = Math.ceil(W * H / 320);
    for (let i = 0; i < tufts; i++) {
      const x = Math.floor(random(i, 0, 91) * W);
      const y = Math.floor(bank[x] + 4 + random(i, 1, 91) * Math.max(1, H - bank[x] - 4));
      const h = 1 + Math.floor(random(i, 2, 91) * 4);
    const underTree = x > tree.left + tree.width * 0.3 && x < tree.left + tree.width * 0.9;
      foreground.line({ x, y }, { x: x - 1, y: y - h }, season.grass[underTree ? 1 : 3]);
      foreground.line({ x, y }, { x: x + 1, y: y - h - 1 }, season.grass[underTree ? 2 : 4]);

      if (i % 4 === 0) {
        const color = flowers[Math.floor(random(i, 3, 91) * flowers.length)];
        const fy = y - h - 2;
        foreground.line({ x, y }, { x, y: fy + 1 }, hex("#6f9b32"));
        foreground.set(x - 1, fy, color);
        foreground.set(x + 1, fy, color);
        foreground.set(x, fy - 1, color);
        foreground.set(x, fy + 1, color);
        foreground.set(x, fy, hex("#fff8dd"));
      }
    }

    // A few lily pads on the lake, with occasional pink blossoms.
    const pads = Math.max(2, Math.floor(W / 35));
    for (let i = 0; i < pads; i++) {
      const x = W - 15 - i * 35 - random(i, 0, 92) * 15;
      const y = H * (0.61 + random(i, 1, 92) * 0.10);
      foreground.line({ x: x - 3, y: y + 1 }, { x: x + 3, y: y + 1 }, hex("#176d60"));
      foreground.line({ x: x - 2, y }, { x: x + 1, y }, hex("#548f45"));
      foreground.set(x - 1, y - 1, hex("#78ad4c"));
      if (i % 3 === 0) {
        foreground.set(x, y - 1, hex("#f5c4d4"));
        foreground.set(x, y - 2, hex("#ffe4df"));
      }
    }
    foreground.flush();
  }

  drawSky();
  drawFarShore();
  drawLakeBase();
  drawForeground();

  function draw(t: number): HTMLCanvasElement {
    drawSunbeams(t);
    drawWaterDetails(t);
    willow.drawMoving(t);

    const ctx = scene.context;
    ctx.drawImage(sky.canvas, 0, 0);
    for (const cloud of clouds) {
      const travel = W + cloud.sprite.width;
      const progress = (cloud.start + t / LOOP_SECONDS * cloud.laps) % 1;
      const x = Math.round(progress * travel - cloud.sprite.width);
      ctx.drawImage(cloud.sprite.canvas, x, cloud.y);
    }
    ctx.drawImage(sunlight.canvas, 0, 0);
    ctx.drawImage(farShore.canvas, 0, 0);
    ctx.drawImage(lake.canvas, 0, 0);
    ctx.drawImage(waterDetails.canvas, 0, 0);
    ctx.drawImage(foreground.canvas, 0, 0);
    ctx.drawImage(willow.fixed.canvas, 0, 0);
    ctx.drawImage(willow.moving.canvas, 0, 0);
    return scene.canvas;
  }

  return { draw, width: W, height: H };
}

export type Lakeside = ReturnType<typeof createLakeside>;
