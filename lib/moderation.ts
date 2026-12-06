/**
 * Lightweight automatic content screening, shared by the browser (gentle
 * heads-up while writing) and the server (flags for the council's review).
 * It never auto-publishes or auto-rejects: every letter is still reviewed by a person.
 */

export type FlagKind = "profanity" | "harassment" | "threat" | "personal-info" | "link" | "spam";

export interface FlagMatch {
  kind: FlagKind;
  text: string;
  index: number;
}

const PROFANITY = [
  // English
  "fuck", "fucking", "fucker", "shit", "bitch", "bastard", "asshole", "dick", "pussy", "cunt", "slut", "whore", "motherfucker", "wtf", "stfu",
  // Filipino / Kapampangan
  "putang ina", "putangina", "tangina", "tang ina", "pakyu", "gago", "gaga", "ulol", "olol", "tarantado", "puta", "punyeta", "leche", "bwisit",
  "kupal", "pokpok", "hayop ka", "inamo", "kingina", "kinginamo", "buset", "ampota", "pota", "lintik",
];

const HARASSMENT = [
  "ugly", "fat ass", "loser", "worthless", "nobody likes you", "everyone hates you", "i hate you", "you're stupid", "you are stupid", "retard", "retarded",
  "idiot", "dumbass", "pangit", "panget", "bobo", "tanga", "inutil", "walang kwenta", "walang kuwenta", "baboy", "kadiri", "salot", "malandi", "plastik",
];

const THREATS = [
  "kill you", "kill yourself", "kys", "go die", "hope you die", "i will hurt you", "beat you up", "watch your back", "i know where you live",
  "papatayin kita", "patayin kita", "mamatay ka", "sana mamatay", "bugbugin kita", "sasaktan kita", "abangan kita", "humanda ka",
];

const SPAM = ["click here", "free money", "buy now", "promo code", "subscribe to", "follow me", "giveaway"];

const PII_PATTERNS: { re: RegExp; label: string }[] = [
  { re: /[\w.+-]+@[\w-]+\.[\w.-]+/g, label: "email" },
  { re: /(?:\+?63|0)[\s-]?9\d{2}[\s-]?\d{3}[\s-]?\d{4}/g, label: "phone" },
  { re: /\b\d{3}[\s-]?\d{3}[\s-]?\d{4}\b/g, label: "phone" },
  { re: /\b\d{8,12}\b/g, label: "id-number" },
  { re: /(?:^|\s)@[a-z0-9_.]{3,30}\b/gi, label: "social-handle" },
  { re: /\b(?:blk|block|lot|purok|phase)\s*\.?\s*\d+|\b(?:brgy|barangay)\.?\s+\p{L}+|\b\d+\s+\p{L}+\s+(?:street|st\.|avenue|ave\.|road|rd\.)/giu, label: "address" },
];

const LINK = /\b(?:https?:\/\/|www\.)\S+|\b[a-z0-9-]+\.(?:com|net|org|ph|io|me|xyz|ly)\b(?:\/\S*)?/gi;

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function wordList(words: string[]): RegExp {
  // Allow light obfuscation: repeated letters, separators like "g@go" are not caught (keep it simple, humans review).
  const body = words.map((w) => escapeRe(w).replace(/ /g, "\\s+")).join("|");
  return new RegExp(`(?<![\\p{L}])(?:${body})(?![\\p{L}])`, "giu");
}

const RE_PROFANITY = wordList(PROFANITY);
const RE_HARASSMENT = wordList(HARASSMENT);
const RE_THREATS = wordList(THREATS);
const RE_SPAM = wordList(SPAM);

function collect(re: RegExp, text: string, kind: FlagKind, out: FlagMatch[]) {
  re.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    out.push({ kind, text: m[0].trim(), index: m.index });
    if (m[0].length === 0) re.lastIndex++;
  }
}

export function scanText(text: string): FlagMatch[] {
  const out: FlagMatch[] = [];
  collect(RE_THREATS, text, "threat", out);
  collect(RE_HARASSMENT, text, "harassment", out);
  collect(RE_PROFANITY, text, "profanity", out);
  collect(RE_SPAM, text, "spam", out);
  collect(LINK, text, "link", out);
  for (const p of PII_PATTERNS) collect(p.re, text, "personal-info", out);

  // Shouting or keyboard mashing
  const letters = text.replace(/[^A-Za-z]/g, "");
  if (letters.length > 40 && letters === letters.toUpperCase()) out.push({ kind: "spam", text: "ALL CAPS", index: 0 });
  if (/(.)\1{9,}/.test(text)) out.push({ kind: "spam", text: "repeated characters", index: 0 });

  return out.sort((a, b) => a.index - b.index);
}

/** Unique flag kinds, stored on the letter for the moderation queue. */
export function flagKinds(text: string): FlagKind[] {
  return Array.from(new Set(scanText(text).map((m) => m.kind)));
}

export const FLAG_LABELS: Record<FlagKind, string> = {
  profanity: "Inappropriate language",
  harassment: "Possible harassment",
  threat: "Possible threat",
  "personal-info": "Personal information",
  link: "Contains a link",
  spam: "Looks like spam",
};

/** Friendly, non-scolding hint for the writer while they type. */
export function writerHint(text: string): string | null {
  const kinds = new Set(scanText(text).map((m) => m.kind));
  if (kinds.has("threat") || kinds.has("harassment"))
    return "Some words here might hurt. Letters on Project: Unsent Letters are for kindness, so the council may not publish this one.";
  if (kinds.has("profanity")) return "A few words might not make it past the council's elves. Want to soften them?";
  if (kinds.has("personal-info"))
    return "It looks like your letter includes personal details (like a number, email, handle or address). For everyone's safety, please leave those out.";
  if (kinds.has("link")) return "Links aren't shown on trees, so the council may remove this letter or ask you to rewrite it.";
  return null;
}
