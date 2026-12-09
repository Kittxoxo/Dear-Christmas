import { json, safe } from "@/lib/http";
import { getRecentLetters } from "@/lib/public-data";

export const dynamic = "force-dynamic";

/**
 * GET /api/letters/recent?page=0&size=24 — approved letters, newest first, plus the total count.
 * Never any sender data.
 */
export const GET = safe(async function getHandler(req: Request) {
  const params = new URL(req.url).searchParams;
  const page = Math.max(0, Math.min(500, Number(params.get("page") ?? 0) || 0));
  const size = Math.max(3, Math.min(24, Number(params.get("size") ?? 24) || 24));
  return json(await getRecentLetters(page, size));
});
