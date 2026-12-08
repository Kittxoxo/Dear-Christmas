import { db } from "@/lib/db";
import { error, json, UUID_RE, safe } from "@/lib/http";

export const dynamic = "force-dynamic";

/** GET /api/letters/:id — returns ONE approved letter. Pending/rejected/archived → 404. */
export const GET = safe(async function getHandler(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return error("Letter not found.", 404);

  const { data, error: err } = await db()
    .from("public_ornaments")
    .select("letter_id, letter_category, letter_content, ornament_type, ornament_color, ornament_seed, signoff_name")
    .eq("letter_id", id)
    .maybeSingle();

  if (err) return error("Something went wrong opening this letter.", 500);
  if (!data) return error("This letter isn't on the tree anymore.", 404);

  return json({
    id: data.letter_id,
    category: data.letter_category,
    content: data.letter_content,
    signoff: data.signoff_name ?? null,
    ornament: { type: data.ornament_type, color: data.ornament_color, seed: data.ornament_seed },
  });
});
