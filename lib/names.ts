import { NAME_MAX, NAME_MIN } from "./constants";

/**
 * One consistent naming system so "Alex", "  alex ", "ALEX" and "Álex" all
 * land on the same tree.
 *   normalizeName("  José  Dela-Cruz ") → "jose dela cruz"
 *   slugify("jose dela cruz")           → "jose-dela-cruz"
 */
export function normalizeName(raw: string): string {
  return raw
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "") // strip accents (é → e, ñ → n)
    .toLowerCase()
    .replace(/['’`]/g, "") // O'Neil → oneil
    .replace(/[^a-z0-9]+/g, " ") // dots, hyphens, emoji → space
    .replace(/\s+/g, " ")
    .trim();
}

export function slugify(normalized: string): string {
  return normalized.replace(/ /g, "-");
}

/** Tidy whitespace and fix ALL-CAPS / all-lowercase names; keep intentional casing like "DJ" or "McKenzie". */
export function displayName(raw: string): string {
  const cleaned = raw.replace(/\s+/g, " ").trim();
  const letters = cleaned.replace(/[^\p{L}]/gu, "");
  const allLower = letters === letters.toLowerCase();
  const allUpper = letters === letters.toUpperCase() && letters.length > 3;
  if (!allLower && !allUpper) return cleaned;
  return cleaned
    .toLowerCase()
    .replace(/(^|[\s\-'’.])(\p{L})/gu, (_m, sep: string, ch: string) => sep + ch.toUpperCase());
}

/** Turn a URL slug back into something readable for trees that don't exist yet. */
export function prettifySlug(slug: string): string {
  let s = slug;
  try {
    s = decodeURIComponent(slug);
  } catch {
    /* keep raw */
  }
  return displayName(s.replace(/-/g, " ")).slice(0, NAME_MAX);
}

const NAME_PATTERN = /^[\p{L}\p{M}0-9 .'’\-]+$/u;

export function validateRecipientName(raw: unknown): { ok: true; value: string } | { ok: false; error: string } {
  if (typeof raw !== "string") return { ok: false, error: "Please tell us who this letter is for." };
  const value = raw.replace(/\s+/g, " ").trim();
  if (value.length < NAME_MIN) return { ok: false, error: "The name needs at least 2 characters." };
  if (value.length > NAME_MAX) return { ok: false, error: `Names can be up to ${NAME_MAX} characters.` };
  if (!NAME_PATTERN.test(value)) return { ok: false, error: "Names can only use letters, numbers, spaces, periods, hyphens and apostrophes." };
  if (normalizeName(value).replace(/ /g, "").length < NAME_MIN) return { ok: false, error: "Please enter a real name." };
  return { ok: true, value };
}

export function isValidSlug(slug: string): boolean {
  return /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) && slug.length <= 60;
}
