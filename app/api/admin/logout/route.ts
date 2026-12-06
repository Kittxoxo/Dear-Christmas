import { ADMIN_COOKIE, sessionCookieOptions } from "@/lib/auth";
import { error, sameOrigin } from "@/lib/http";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return error("Cross-site request blocked.", 403);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, "", { ...sessionCookieOptions(0), maxAge: 0 });
  return res;
}
