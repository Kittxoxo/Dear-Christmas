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

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** One-way tag of the random device ID kept in the sender's browser. */
export function deviceTag(deviceId: unknown): string | null {
  if (typeof deviceId !== "string" || !UUID.test(deviceId)) return null;
  return crypto.createHmac("sha256", `device-tag:${secretBase()}`).update(deviceId.toLowerCase()).digest("hex").slice(0, 6).toUpperCase();
}

/** Rough location from Vercel's network headers, e.g. "Angeles City, Pampanga, PH". */
export function roughLocation(req: Request): string | null {
  const dec = (v: string | null) => {
    if (!v) return "";
    try {
      return decodeURIComponent(v);
    } catch {
      return v;
    }
  };
  const parts = [dec(req.headers.get("x-vercel-ip-city")), dec(req.headers.get("x-vercel-ip-country-region")), dec(req.headers.get("x-vercel-ip-country"))].filter(Boolean);
  return parts.length ? parts.join(", ") : null;
}

/** Blocked if either the network+device tag or the browser device tag is on the block list. */
export async function isBlocked(tag: string, device: string | null = null): Promise<boolean> {
  try {
    const tags = device ? [tag, device] : [tag];
    const { data } = await db().from("blocked_senders").select("sender_tag").in("sender_tag", tags).limit(1);
    return !!data && data.length > 0;
  } catch {
    return false;
  }
}

/** Saves the tag + encrypted network record for a new letter. Never blocks a submission if it fails. */
export async function recordSender(req: Request, letterId: string, tag: string, device: string | null = null): Promise<void> {
  try {
    const supabase = db();
    const location = roughLocation(req);
    const base = {
      letter_id: letterId,
      sender_tag: tag,
      ip_encrypted: encrypt(clientIp(req)),
      ua_encrypted: encrypt((req.headers.get("user-agent") ?? "unknown").slice(0, 300)),
    };
    const { error } = await supabase
      .from("sender_records")
      .upsert({ ...base, device_tag: device, location_encrypted: location ? encrypt(location) : null });
    // Migration 003 not run yet: save what we can.
    if (error && /device_tag|location_encrypted/.test(error.message)) await supabase.from("sender_records").upsert(base);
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
