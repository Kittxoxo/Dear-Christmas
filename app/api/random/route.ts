import { db } from "@/lib/db";
import { json, UUID_RE, safe } from "@/lib/http";

export const dynamic = "force-dynamic";

/** GET /api/random — "A Little Christmas Surprise": one random APPROVED letter. */
export const GET = safe(async function getHandler(req: Request) {
  const exclude = new URL(req.url).searchParams.get("exclude");
  const { data, error } = await db().rpc("random_letter", { p_exclude: exclude && UUID_RE.test(exclude) ? exclude : null });
  if (error || !data || data.length === 0) return json({ letter: null });

  const row = data[0];
  const showRecipient = process.env.RANDOM_LETTER_SHOW_RECIPIENT === "true";
  return json({
    letter: {
      id: row.letter_id,
      category: row.letter_category,
      content: row.letter_content,
      signoff: row.signoff_name ?? null,
      ornament: { type: row.ornament_type, color: row.ornament_color, seed: row.ornament_seed },
      recipient: showRecipient ? { name: row.recipient_name, slug: row.slug } : null,
    },
  });
});
