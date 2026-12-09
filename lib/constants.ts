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

export const PRIMARY_SITE_URL = "https://cscsoc-unsentletters.vercel.app";

export function siteUrl(): string {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "");
  // Old addresses (dear-christmas, project-unsent-letters) now redirect, so always share the new one.
  const stale = !fromEnv || fromEnv.includes("dear-christmas.vercel.app") || fromEnv.includes("project-unsent-letters.vercel.app");
  if (fromEnv && !stale) return fromEnv;
  if (process.env.VERCEL_ENV === "production" || fromEnv) return PRIMARY_SITE_URL;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3000";
}

/** Letters per page in the homepage letters section. */
export const HOME_PAGE_SIZE = 9;
