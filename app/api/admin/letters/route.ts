import { requireAdmin } from "@/lib/admin-guard";
import { db } from "@/lib/db";
import { error, json, safe } from "@/lib/http";
import { normalizeName } from "@/lib/names";

export const dynamic = "force-dynamic";

const STATUSES = ["pending", "approved", "rejected", "archived", "all"] as const;

/** GET /api/admin/letters?status=pending&q=alex&flagged=1&page=0 */
export const GET = safe(async function getHandler(req: Request) {
  const admin = await requireAdmin(req);
  if (admin instanceof Response) return admin;

  const url = new URL(req.url);
  const status = (url.searchParams.get("status") ?? "pending") as (typeof STATUSES)[number];
  if (!STATUSES.includes(status)) return error("Unknown status filter.");
  const q = normalizeName(url.searchParams.get("q") ?? "").slice(0, 40);
  const flagged = url.searchParams.get("flagged") === "1";
  const page = Math.max(0, Math.min(200, Number(url.searchParams.get("page") ?? 0) || 0));
  const pageSize = 30;

  let query = db()
    .from("letters")
    .select(
      "letter_id, letter_category, letter_content, submission_date, moderation_status, ornament_type, ornament_color, ornament_seed, flags, moderation_note, reviewed_at, approved_at, recipients!inner(recipient_id, recipient_name, slug, normalized_name)",
      { count: "exact" },
    )
    .order("submission_date", { ascending: status === "pending" })
    .range(page * pageSize, page * pageSize + pageSize - 1);

  if (status !== "all") query = query.eq("moderation_status", status);
  if (q) query = query.like("recipients.normalized_name", `%${q}%`);
  if (flagged) query = query.neq("flags", "{}");

  const { data, error: err, count } = await query;
  if (err) return error(err.message, 500);
  return json({ letters: data, total: count ?? 0, page, pageSize });
});
