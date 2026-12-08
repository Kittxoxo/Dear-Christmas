import "server-only";
import crypto from "crypto";
import { NextResponse } from "next/server";
import { db } from "./db";

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

export function error(message: string, status = 400) {
  return json({ error: message }, status);
}

/**
 * Wraps a route handler so unexpected crashes still answer with JSON
 * (and a clear server log), never an HTML error page.
 */
export function safe<A extends unknown[]>(handler: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await handler(...args);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      console.error("[dear-christmas] route crashed:", msg);
      const config = /SUPABASE|supabaseUrl|ADMIN_SESSION_SECRET/i.test(msg);
      return json(
        {
          error: config
            ? "The website isn't connected to its database yet. (Council: check the Vercel environment variables, then redeploy. See /api/health.)"
            : "Our elves dropped something. Please try again in a moment.",
        },
        500,
      );
    }
  };
}

export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "unknown";
}

/** Salted one-way hash; the raw IP is never stored. */
export function hashKey(value: string): string {
  const salt = process.env.RATE_LIMIT_SALT ?? process.env.ADMIN_SESSION_SECRET ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY ?? "dear-christmas";
  return crypto.createHmac("sha256", salt).update(value).digest("hex").slice(0, 40);
}

export async function rateLimit(req: Request, bucket: string, windowSeconds: number, max: number): Promise<boolean> {
  return rateLimitKey(bucket, clientIp(req), windowSeconds, max);
}

/** Same as rateLimit, but counts against any key (e.g. a device tag) instead of the network address. */
export async function rateLimitKey(bucket: string, key: string, windowSeconds: number, max: number): Promise<boolean> {
  const { data, error: err } = await db().rpc("check_rate_limit", {
    p_bucket: bucket,
    p_key: hashKey(`${bucket}:${key}`),
    p_window_seconds: windowSeconds,
    p_max: max,
  });
  if (err) {
    console.error("rate limit error", err.message);
    return true; // fail open so a DB hiccup doesn't block kindness; moderation still applies
  }
  return data === true;
}

/** Blocks cross-site form posts to admin endpoints (CSRF). */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export async function readJson<T = Record<string, unknown>>(req: Request, maxBytes = 16_000): Promise<T | null> {
  try {
    const text = await req.text();
    if (text.length > maxBytes) return null;
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
