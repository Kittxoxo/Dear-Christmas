import { requireAdmin } from "@/lib/admin-guard";
import { db } from "@/lib/db";
import { error, json } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const admin = await requireAdmin(req);
  if (admin instanceof Response) return admin;
  const { data, error: err } = await db()
    .from("moderation_history")
    .select("history_id, letter_id, recipient_name, admin_username, action, from_status, to_status, note, created_at")
    .order("created_at", { ascending: false })
    .limit(40);
  if (err) return error(err.message, 500);
  return json({ history: data });
}
