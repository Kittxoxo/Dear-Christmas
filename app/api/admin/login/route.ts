import { ADMIN_COOKIE, createSessionToken, sessionCookieOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { error, rateLimit, readJson, sameOrigin, safe } from "@/lib/http";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export const POST = safe(async function postHandler(req: Request) {
  if (!sameOrigin(req)) return error("Cross-site request blocked.", 403);
  if (!(await rateLimit(req, "admin-login", 900, 10))) return error("Too many sign-in attempts. Try again in 15 minutes.", 429);

  const body = await readJson<{ username?: unknown; password?: unknown }>(req, 2000);
  const username = typeof body?.username === "string" ? body.username.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!username || !password || username.length > 32 || password.length > 200) return error("Wrong username or password.", 401);

  const { data, error: err } = await db().rpc("verify_admin", { p_username: username, p_password: password });
  if (err) return error("Sign-in is unavailable right now.", 500);
  const admin = Array.isArray(data) ? data[0] : null;
  if (!admin) return error("Wrong username or password.", 401);

  const { token, maxAge } = createSessionToken(admin.admin_id, admin.username);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, token, sessionCookieOptions(maxAge));
  return res;
});
