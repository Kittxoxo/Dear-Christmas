import { db } from "@/lib/db";
import { json, safe } from "@/lib/http";
import { normalizeName } from "@/lib/names";

export const dynamic = "force-dynamic";

/** GET /api/recipients/search?q=alex — only names whose trees have approved ornaments. */
export const GET = safe(async function getHandler(req: Request) {
  const q = normalizeName(new URL(req.url).searchParams.get("q") ?? "").slice(0, 40);
  if (q.length < 1) return json({ results: [] });
  const { data, error } = await db().rpc("search_trees", { p_q: q, p_limit: 8 });
  if (error) return json({ results: [] });
  return json({
    results: (data ?? []).map((r: { recipient_name: string; slug: string; letter_count: number }) => ({
      name: r.recipient_name,
      slug: r.slug,
      count: Number(r.letter_count),
    })),
  });
});
