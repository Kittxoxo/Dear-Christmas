import "server-only";
import crypto from "crypto";
import { db } from "./db";
import { clientIp } from "./http";

/** How long network records and sender tags are kept. */
export const SENDER_RETENTION_DAYS = 45;

function secretBase(): string {
  return (
    process.env.SENDER_ENCRYPTION_KEY ??
    process.env.RATE_LIMIT_SALT ??
    process.env.SUPABASE_SERVICE_ROLE_KEY ??
    process.env.SUPABASE_SECRET_KEY ??
    "dear-christmas"
  );
}

function key(): Buffer {
  return crypto.createHash("sha256").update(`sender-encryption:${secretBase()}`).digest();
}

/** AES-256-GCM. Output: base64(iv).base64(tag).base64(ciphertext) */
export function encrypt(text: string): string {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv("aes-256-gcm", key(), iv);
  const enc = Buffer.concat([c.update(text, "utf8"), c.final()]);
  return [iv, c.getAuthTag(), enc].map((b) => b.toString("base64")).join(".");
}

export function decrypt(payload: string | null): string | null {
  if (!payload) return null;
  try {
    const [iv, tag, enc] = payload.split(".").map((p) => Buffer.from(p, "base64"));
    const d = crypto.createDecipheriv("aes-256-gcm", key(), iv);
    d.setAuthTag(tag);
    return Buffer.concat([d.update(enc), d.final()]).toString("utf8");
  } catch {
    return null;
  }
}

/** Short, one-way tag for "same network + same device". Can't be reversed into an IP. */
export function senderTag(req: Request): string {
  const ip = clientIp(req);
  const ua = (req.headers.get("user-agent") ?? "").slice(0, 300);
  return crypto
    .createHmac("sha256", `sender-tag:${secretBase()}`)
    .update(`${ip}|${ua}`)
    .digest("hex")
    .slice(0, 6)
    .toUpperCase();
}

export async function isBlocked(tag: string): Promise<boolean> {
  try {
    const { data } = await db().from("blocked_senders").select("sender_tag").eq("sender_tag", tag).maybeSingle();
    return !!data;
  } catch {
    return false;
  }
}

/** Saves the tag + encrypted network record for a new letter. Never blocks a submission if it fails. */
export async function recordSender(req: Request, letterId: string, tag: string): Promise<void> {
  try {
    const supabase = db();
    await supabase.from("sender_records").upsert({
      letter_id: letterId,
      sender_tag: tag,
      ip_encrypted: encrypt(clientIp(req)),
      ua_encrypted: encrypt((req.headers.get("user-agent") ?? "unknown").slice(0, 300)),
    });
    await supabase.rpc("purge_old_sender_records");
  } catch (e) {
    console.error("sender record failed", (e as Error).message);
  }
}

/** Plain-language device summary from a user-agent string. */
export function describeDevice(ua: string | null): string {
  if (!ua) return "Unknown device";
  const os = /iPhone/.test(ua)
    ? "iPhone"
    : /iPad/.test(ua)
      ? "iPad"
      : /Android/.test(ua)
        ? "Android phone"
        : /Windows/.test(ua)
          ? "Windows computer"
          : /Mac OS X/.test(ua)
            ? "Mac"
            : /Linux/.test(ua)
              ? "Linux computer"
              : "Unknown device";
  const browser = /Instagram/.test(ua)
    ? "Instagram in-app browser"
    : /FBAN|FBAV/.test(ua)
      ? "Facebook in-app browser"
      : /Edg\//.test(ua)
        ? "Edge"
        : /Chrome\//.test(ua)
          ? "Chrome"
          : /Safari\//.test(ua)
            ? "Safari"
            : /Firefox\//.test(ua)
              ? "Firefox"
              : "browser";
  return `${os}, ${browser}`;
}
