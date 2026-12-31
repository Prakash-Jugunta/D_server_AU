// Shared timing and geometry helpers for the portrait reveal animation.
export type Point = { x: number; y: number };
export type Rect = { x: number; y: number; width: number; height: number; radius: number };

// All times are in seconds.
export const FORMATION_END = 3.2;
export const PARTICLE_TRAVEL = 1.75;
export const FLIGHT_START = FORMATION_END + 0.6;
export const FLIGHT_END = 5.4;
export const TOTAL_TIME = 5.9;

export function clamp(value: number, min = 0, max = 1): number {
  return Math.max(min, Math.min(max, value));
}

export function mixNumber(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function easeOut(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

export function easeInOut(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}
