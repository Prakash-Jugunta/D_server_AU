// Moves the formed portrait along a curved Bézier path toward the profile avatar.
// The destination is measured from the real avatar, including its corner radius.
import type { Particle } from "./particles";
import { clamp, easeInOut, mixNumber } from "./timing";
import type { Point, Rect } from "./timing";

export const AVATAR_SELECTOR = ".dashboard-profile .discord-avatar";

export function measureAvatar(): Rect | null {
  const element = document.querySelector<HTMLElement>(AVATAR_SELECTOR);
  if (!element) return null;
  const rect = element.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;

  const corner = getComputedStyle(element).borderTopLeftRadius;
  const radius = corner.endsWith("%")
    ? parseFloat(corner) / 100 * Math.min(rect.width, rect.height)
    : parseFloat(corner);

  return {
    x: rect.left,
    y: rect.top,
    width: rect.width,
    height: rect.height,
    radius: Number.isFinite(radius) ? radius : 0,
  };
}

export function centeredPortrait(width: number, height: number): Rect {
  const size = Math.min(height * 0.6, 420, width * 0.82);
  return {
    x: (width - size) / 2,
    y: (height - size) / 2,
    width: size,
    height: size,
    radius: 0,
  };
}

function bezier(a: Point, b: Point, c: Point, d: Point, t: number): Point {
  const q = 1 - t;
  return {
    x: q*q*q*a.x + 3*q*q*t*b.x + 3*q*t*t*c.x + t*t*t*d.x,
    y: q*q*q*a.y + 3*q*q*t*b.y + 3*q*t*t*c.y + t*t*t*d.y,
  };
}

/** The portrait's position and size at a given point (0 to 1) along the flight. */
export function flightRect(from: Rect, to: Rect, progress: number): Rect {
  // Move away smoothly, then slow down as the portrait reaches the avatar.
  const t = 1 - Math.pow(1 - clamp(progress), 1.5);
  const start = { x: from.x + from.width / 2, y: from.y + from.height / 2 };
  const end = { x: to.x + to.width / 2, y: to.y + to.height / 2 };

  // Arc upward on the way across, then curve down into the avatar.
  const lift = Math.max(90, Math.abs(end.x - start.x) * 0.32);
  const control1 = {
    x: mixNumber(start.x, end.x, 0.25),
    y: start.y - lift,
  };
  const control2 = {
    x: mixNumber(start.x, end.x, 0.82),
    y: end.y - lift * 0.7,
  };
  const center = bezier(start, control1, control2, end, t);
  const width = mixNumber(from.width, to.width, t);
  const height = mixNumber(from.height, to.height, t);
  return {
    x: center.x - width / 2,
    y: center.y - height / 2,
    width,
    height,
    radius: to.radius * t,
  };
}

/** Individual blocks leave at slightly different times, creating a flowing stream. */
export function flightPosition(p: Particle, from: Rect, to: Rect, progress: number): Point {
  const delay = p.random * 0.14 + ((1 - p.u) * 0.04);
  const local = clamp((progress - delay) / (1 - delay));
  const rect = flightRect(from, to, local);
  const morph = easeInOut(local);
  // Corner blocks move toward the diagonal edge while fading out.
  const edgeScale = p.outsideAvatar ? 1 - morph * 0.18 : 1;
  const u = 0.5 + (p.u - 0.5) * edgeScale;
  const v = 0.5 + (p.v - 0.5) * edgeScale;

  // Scatter slightly in the middle of the flight, then regroup on arrival.
  const scatter = Math.sin(local * Math.PI) * (6 + from.width * 0.055);
  const angle = p.random * Math.PI * 2 + local * 5;
  return {
    x: rect.x + u * rect.width + Math.cos(angle) * scatter,
    y: rect.y + v * rect.height + Math.sin(angle) * scatter,
  };
}
