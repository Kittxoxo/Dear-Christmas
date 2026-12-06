import { requireAdmin } from "@/lib/admin-guard";
import { db } from "@/lib/db";
import { error, json, UUID_RE, safe } from "@/lib/http";

export const dynamic = "force-dynamic";

export const GET = safe(async function getHandler(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin(req);
  if (admin instanceof Response) return admin;
  const { id } = await params;
  if (!UUID_RE.test(id)) return error("Letter not found.", 404);
  const { data, error: err } = await db()
    .from("moderation_history")
    .select("history_id, admin_username, action, from_status, to_status, note, created_at")
    .eq("letter_id", id)
    .order("created_at", { ascending: true });
  if (err) return error(err.message, 500);
  return json({ history: data });
});
