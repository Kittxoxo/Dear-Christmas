import { json, safe } from "@/lib/http";
import { getRecentTrees } from "@/lib/public-data";

export const dynamic = "force-dynamic";

export const GET = safe(async function getHandler() {
  const rows = await getRecentTrees(12);
  return json({ results: rows.map((r) => ({ name: r.recipient_name, slug: r.slug, count: Number(r.letter_count) })) });
});
