// Data for JK's interactive pixel-art tree ("The Lobby").
// Coordinates use the canvas's internal 240x150 pixel grid.

export type PixelPoint = { x: number; y: number };

export type CrewBranch = {
  id: string;
  name: string;
  /** Short warm line shown when JK waters this member's branch. */
  line: string;
  /** Primary accent color for the branch badge and glow. */
  color: string;
  /** Layered pixel-leaf palette: shadow, base, highlight, blossom. */
  leafDark: string;
  leafMid: string;
  leafLight: string;
  blossom: string;
  /** Branch path from trunk fork -> elbow -> canopy tip. */
  start: PixelPoint;
  mid: PixelPoint;
  tip: PixelPoint;
  /** Percentage position (0-100) for the crisp pixel name label over the canvas. */
  labelLeft: number;
  labelTop: number;
};

export const CREW_BRANCHES: CrewBranch[] = [
  {
    id: "prakash",
    name: "prakash",
    line: "smiling since you showed up — never once had to walk alone",
    color: "#ffd95a",
    leafDark: "#9c6d12",
    leafMid: "#e6a825",
    leafLight: "#ffe46b",
    blossom: "#fff7cc",
    start: { x: 120, y: 80 },
    mid: { x: 112, y: 54 },
    tip: { x: 120, y: 34 },
    labelLeft: 50,
    labelTop: 11,
  },
  {
    id: "silkypin",
    name: "silkypin",
    line: "one joke from you and the whole chat wakes right up",
    color: "#52f29c",
    leafDark: "#146b3a",
    leafMid: "#24b85e",
    leafLight: "#6dff9e",
    blossom: "#d9ffea",
    start: { x: 117, y: 86 },
    mid: { x: 88, y: 68 },
    tip: { x: 64, y: 56 },
    labelLeft: 21,
    labelTop: 28,
  },
  {
    id: "tree",
    name: "tree",
    line: "even on quiet nights, you keep the whole lobby warm",
    color: "#7ef054",
    leafDark: "#1b5e20",
    leafMid: "#3da635",
    leafLight: "#8ef567",
    blossom: "#e6ffd1",
    start: { x: 116, y: 98 },
    mid: { x: 84, y: 92 },
    tip: { x: 54, y: 86 },
    labelLeft: 17,
    labelTop: 52,
  },
  {
    id: "vii",
    name: "vii",
    line: "you turn every random call into the best part of the week",
    color: "#ffae42",
    leafDark: "#8f4510",
    leafMid: "#e07b1d",
    leafLight: "#ffc15e",
    blossom: "#fff0c2",
    start: { x: 123, y: 84 },
    mid: { x: 152, y: 66 },
    tip: { x: 176, y: 55 },
    labelLeft: 79,
    labelTop: 28,
  },
  {
    id: "roxx",
    name: "roxx",
    line: "always bringing the laugh right when everyone needs it",
    color: "#ff6699",
    leafDark: "#8c1d48",
    leafMid: "#e03e78",
    leafLight: "#ff85b3",
    blossom: "#ffe0ed",
    start: { x: 124, y: 98 },
    mid: { x: 156, y: 92 },
    tip: { x: 186, y: 86 },
    labelLeft: 83,
    labelTop: 52,
  },
  {
    id: "ru",
    name: "ru",
    line: "the warmest energy in the room, every single time",
    color: "#66e3ff",
    leafDark: "#135d78",
    leafMid: "#22a7cc",
    leafLight: "#7ae9ff",
    blossom: "#e0fbff",
    start: { x: 120, y: 74 },
    mid: { x: 142, y: 48 },
    tip: { x: 152, y: 38 },
    labelLeft: 69,
    labelTop: 15,
  },
];

export const PRAKASH_LETTER = {
  heading: "Happy New Year 2027, JK",
  paragraphs: [
    "You bring so much joy to this server, JK — you make all of us laugh and smile more times than I can count.",
    "Even when things got tough, you always stood right by my side without hesitation.",
    "You're a genuinely good person, and more than anything, you're my bro.",
    "The Lobby wouldn't feel like home without you. Here's to another year of laughs together.",
  ],
  signature: "— Prakash",
} as const;
