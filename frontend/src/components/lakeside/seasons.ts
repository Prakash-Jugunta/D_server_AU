// Colors for the lakeside scene.
// Only summer is available for now. To add another season later, create another
// palette with the same fields and return it from getSeason(). The drawing code
// always reads its colors from this palette.

import { hex, ramp } from "./pixels";
import type { Color } from "./pixels";

export type Season = {
  skyTop: Color;
  skyBottom: Color;
  sunlight: Color;
  farForest: Color;
  distantHills: Color;
  nearHills: Color;
  cloud: Color;
  lakeFar: Color;
  lakeNear: Color;
  waterGlow: Color;
  sparkle: number;
  grass: Color[];
  leaves: Color[];
};

const summer: Season = {
  skyTop: hex("#397f91"),
  skyBottom: hex("#a6d6c8"),
  sunlight: hex("#fff4c6"),
  farForest: hex("#193c32"),
  distantHills: hex("#739e9e"),
  nearHills: hex("#477f78"),
  cloud: hex("#e2efe0"),
  lakeFar: hex("#477f78"),
  lakeNear: hex("#00838F"),
  waterGlow: hex("#00B8D4"),
  sparkle: 1,
  grass: ["#102512", "#1d3b18", "#355b1d", "#639329", "#a0c63d", "#c5e45b"].map(hex),
  leaves: ["#0b190d", "#132d12", "#1B5E20", "#4CAF50", "#8BC34A", "#c5e66b", "#e1f58c"].map(hex),
};

export function getSeason(): Season {
  return summer;
}

export function foliageColor(season: Season, light: number): Color {
  return ramp(season.leaves, light);
}
