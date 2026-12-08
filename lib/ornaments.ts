import type { Category } from "./constants";

// Hand-drawn ornaments by Kitt Dumas (files in /public/art/ornaments).
// The star is only used as the tree topper, never as a hanging ornament.
export const ORNAMENT_TYPES = ["red", "purple", "zigzag", "bell", "candycane", "snowflake", "cat", "catgift"] as const;
export type OrnamentType = (typeof ORNAMENT_TYPES)[number];

export const ORNAMENT_COLORS = {
  berry: { base: "#B3282D", light: "#E0605A", dark: "#7A161B", accent: "#E6CD94" },
  gold: { base: "#C9A45C", light: "#F1DCA6", dark: "#8E6E2E", accent: "#B3282D" },
  pine: { base: "#2F6B4F", light: "#5FA07E", dark: "#173B2B", accent: "#E6CD94" },
  snow: { base: "#F3EBDD", light: "#FFFFFF", dark: "#CBBFA8", accent: "#B3282D" },
  blush: { base: "#D98C8C", light: "#F2BDB8", dark: "#A85A5D", accent: "#FBF6EC" },
  midnight: { base: "#2A3E6B", light: "#5A75AD", dark: "#16223F", accent: "#E6CD94" },
  plum: { base: "#7A3E5B", light: "#B06F8D", dark: "#4B2136", accent: "#F3EBDD" },
  silver: { base: "#B9C2C9", light: "#EEF2F5", dark: "#7D8790", accent: "#B3282D" },
} as const;
export type OrnamentColor = keyof typeof ORNAMENT_COLORS;
export const ORNAMENT_COLOR_KEYS = Object.keys(ORNAMENT_COLORS) as OrnamentColor[];

export interface OrnamentData {
  id: string;
  type: OrnamentType;
  color: OrnamentColor;
  seed: number;
}

// Each category leans toward a palette so trees feel meaningful, but every ornament stays unique.
const CATEGORY_COLORS: Partial<Record<Category, OrnamentColor[]>> = {
  Gratitude: ["gold", "berry"],
  Appreciation: ["berry", "gold"],
  Encouragement: ["pine", "midnight"],
  Friendship: ["blush", "plum"],
  "Christmas Greetings": ["berry", "pine", "snow"],
  "Words Left Unsaid": ["midnight", "silver", "plum"],
};

function randInt(max: number): number {
  const buf = new Uint32Array(1);
  globalThis.crypto.getRandomValues(buf);
  return buf[0] % max;
}

export function assignOrnament(category: Category | null): { type: OrnamentType; color: OrnamentColor; seed: number } {
  const type = ORNAMENT_TYPES[randInt(ORNAMENT_TYPES.length)];
  const preferred = category ? CATEGORY_COLORS[category] : undefined;
  const color =
    preferred && randInt(100) < 60 ? preferred[randInt(preferred.length)] : ORNAMENT_COLOR_KEYS[randInt(ORNAMENT_COLOR_KEYS.length)];
  const seed = randInt(1_000_000);
  return { type, color, seed };
}

/** Width/height of each ornament drawing, and whether it has its own hanging loop. */
export const ORNAMENT_ART: Record<OrnamentType | "star", { w: number; h: number; loop: boolean }> = {
  red: { w: 167, h: 220, loop: true },
  purple: { w: 174, h: 220, loop: true },
  zigzag: { w: 179, h: 220, loop: true },
  star: { w: 220, h: 209, loop: false },
  bell: { w: 170, h: 220, loop: true },
  candycane: { w: 110, h: 220, loop: true },
  snowflake: { w: 215, h: 220, loop: false },
  cat: { w: 210, h: 220, loop: false },
  catgift: { w: 205, h: 220, loop: false },
};

// Letters sent before the hand-drawn set keep a matching ornament.
const LEGACY_TYPES: Record<string, OrnamentType> = {
  bauble: "red",
  striped: "zigzag",
  dotted: "purple",
  star: "bell",
  bell: "bell",
  drop: "candycane",
  heart: "red",
  gift: "purple",
  snowflake: "snowflake",
  fox: "red",
};

export function safeType(t: string): OrnamentType {
  if ((ORNAMENT_TYPES as readonly string[]).includes(t)) return t as OrnamentType;
  return LEGACY_TYPES[t] ?? "red";
}

export function ornamentSrc(t: OrnamentType): string {
  return `/art/ornaments/${t}.png`;
}
export function safeColor(c: string): OrnamentColor {
  return c in ORNAMENT_COLORS ? (c as OrnamentColor) : "gold";
}

/** Small deterministic PRNG so an ornament always looks the same everywhere. */
export function seeded(seed: number) {
  let s = (seed >>> 0) + 0x6d2b79f5;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
