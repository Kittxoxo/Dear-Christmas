export const SITE_NAME = "Project: Unsent Letters";
export const COUNCIL_NAME = "School of Computing College Student Council";
export const COUNCIL_SHORT = "HAU CSC-SOC";
export const UNIVERSITY = "Holy Angel University";

export const TAGLINES = [
  "A little letter, a little light, a lot of love.",
  "Some things deserve to be said this Christmas.",
  "Hang a little gratitude on someone's tree.",
  "Every name holds a little Christmas magic.",
];

export const CATEGORIES = [
  "Gratitude",
  "Appreciation",
  "Encouragement",
  "Friendship",
  "Christmas Greetings",
  "Words Left Unsaid",
  "Others",
] as const;
export type Category = (typeof CATEGORIES)[number];

export const LETTER_MIN = 10;
export const LETTER_MAX = 1000;
export const NAME_MIN = 2;
export const NAME_MAX = 40;
export const NOTE_MAX = 1000;

export const SHARE_MESSAGE = "Someone made your Christmas tree a little brighter!";

export function siteUrl(): string {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL;
  if (fromEnv) return fromEnv.replace(/\/+$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3000";
}
