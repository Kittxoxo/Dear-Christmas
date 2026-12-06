import { json, safe } from "@/lib/http";
import { getRecentLetters } from "@/lib/public-data";

export const dynamic = "force-dynamic";

/** GET /api/letters/recent?page=0 — approved letters, newest first. No letter text, no sender data. */
export const GET = safe(async function getHandler(req: Request) {
  const page = Math.max(0, Math.min(500, Number(new URL(req.url).searchParams.get("page") ?? 0) || 0));
  return json(await getRecentLetters(page));
});
