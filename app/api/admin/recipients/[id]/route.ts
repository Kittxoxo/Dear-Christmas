import { requireAdmin } from "@/lib/admin-guard";
import { db } from "@/lib/db";
import { error, json, readJson, UUID_RE, safe } from "@/lib/http";
import { displayName, validateRecipientName } from "@/lib/names";

export const dynamic = "force-dynamic";

/** PATCH { name } — change how the name is displayed. The tree URL never changes. */
export const PATCH = safe(async function patchHandler(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin(req, { mutating: true });
  if (admin instanceof Response) return admin;
  const { id } = await params;
  if (!UUID_RE.test(id)) return error("Recipient not found.", 404);
  const body = await readJson<{ name?: unknown }>(req);
  const v = validateRecipientName(body?.name);
  if (!v.ok) return error(v.error);
  const { error: err } = await db().rpc("rename_recipient", { p_recipient: id, p_name: displayName(v.value), p_admin: admin.id });
  if (err) return error(err.message, 400);
  return json({ ok: true });
});

/** DELETE — only for recipients with no letters at all (e.g. empty duplicates). */
export const DELETE = safe(async function deleteHandler(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin(req, { mutating: true });
  if (admin instanceof Response) return admin;
  const { id } = await params;
  if (!UUID_RE.test(id)) return error("Recipient not found.", 404);
  const { count } = await db().from("letters").select("letter_id", { count: "exact", head: true }).eq("recipient_id", id);
  if ((count ?? 0) > 0) return error("This recipient still has letters. Merge them into another profile instead.");
  const { error: err } = await db().from("recipients").delete().eq("recipient_id", id);
  if (err) return error(err.message, 400);
  return json({ ok: true });
});
