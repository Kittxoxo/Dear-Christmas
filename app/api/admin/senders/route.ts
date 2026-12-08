import { requireAdmin } from "@/lib/admin-guard";
import { db } from "@/lib/db";
import { error, json, readJson, safe } from "@/lib/http";

export const dynamic = "force-dynamic";

const cleanTag = (v: unknown) => (typeof v === "string" ? v.toUpperCase().replace(/[^0-9A-F]/g, "").slice(0, 6) : "");

/** POST { tag, reason } — block a sender: their future letters are rejected automatically. */
export const POST = safe(async function postHandler(req: Request) {
  const admin = await requireAdmin(req, { mutating: true });
  if (admin instanceof Response) return admin;
  const body = await readJson<{ tag?: unknown; reason?: unknown }>(req);
  const tag = cleanTag(body?.tag);
  if (tag.length !== 6) return error("Unknown sender.");
  const reason = typeof body?.reason === "string" ? body.reason.trim().slice(0, 500) : null;
  const { error: err } = await db()
    .from("blocked_senders")
    .upsert({ sender_tag: tag, reason, admin_id: admin.id, admin_username: admin.username });
  if (err) return error(err.message, 500);
  await db().from("moderation_history").insert({
    admin_id: admin.id,
    admin_username: admin.username,
    action: "block",
    note: `Blocked sender #${tag}${reason ? `. Reason: ${reason}` : ""}`,
  });
  return json({ ok: true });
});

/** DELETE { tag } — unblock a sender. */
export const DELETE = safe(async function deleteHandler(req: Request) {
  const admin = await requireAdmin(req, { mutating: true });
  if (admin instanceof Response) return admin;
  const body = await readJson<{ tag?: unknown }>(req);
  const tag = cleanTag(body?.tag);
  if (tag.length !== 6) return error("Unknown sender.");
  const { error: err } = await db().from("blocked_senders").delete().eq("sender_tag", tag);
  if (err) return error(err.message, 500);
  await db().from("moderation_history").insert({ admin_id: admin.id, admin_username: admin.username, action: "unblock", note: `Unblocked sender #${tag}` });
  return json({ ok: true });
});
