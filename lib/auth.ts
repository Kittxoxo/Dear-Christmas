import "server-only";
import crypto from "crypto";
import { cookies } from "next/headers";
import { db } from "./db";

export const ADMIN_COOKIE = "dc_admin";
const SESSION_HOURS = 12;

export interface AdminSession {
  id: string;
  username: string;
  exp: number;
}

function secret(): string {
  const s = process.env.ADMIN_SESSION_SECRET;
  if (s && s.length >= 32) return s;
  // No separate secret set: derive one from the Supabase server key (never leaves the server).
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY;
  if (!key) throw new Error("ADMIN_SESSION_SECRET or SUPABASE_SECRET_KEY must be set.");
  return crypto.createHash("sha256").update(`dear-christmas-admin-session:${key}`).digest("hex");
}

function sign(payload: string): string {
  return crypto.createHmac("sha256", secret()).update(payload).digest("base64url");
}

export function createSessionToken(id: string, username: string): { token: string; maxAge: number } {
  const maxAge = SESSION_HOURS * 3600;
  const payload = Buffer.from(JSON.stringify({ id, username, exp: Date.now() + maxAge * 1000 })).toString("base64url");
  return { token: `${payload}.${sign(payload)}`, maxAge };
}

export function verifySessionToken(token: string | undefined): AdminSession | null {
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = sign(payload);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString()) as AdminSession;
    if (typeof data.exp !== "number" || data.exp < Date.now()) return null;
    return data;
  } catch {
    return null;
  }
}

/** Reads and verifies the admin cookie, and confirms the admin still exists. */
export async function getAdmin(): Promise<AdminSession | null> {
  const jar = await cookies();
  const session = verifySessionToken(jar.get(ADMIN_COOKIE)?.value);
  if (!session) return null;
  const { data } = await db().from("admins").select("admin_id").eq("admin_id", session.id).maybeSingle();
  return data ? session : null;
}

export function sessionCookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict" as const,
    path: "/",
    maxAge,
  };
}
