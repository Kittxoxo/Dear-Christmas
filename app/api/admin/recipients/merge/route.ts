import { requireAdmin } from "@/lib/admin-guard";
import { db } from "@/lib/db";
import { error, json, readJson, UUID_RE, safe } from "@/lib/http";

export const dynamic = "force-dynamic";

/** POST { sourceId, targetId } — moves every letter to the target tree; the old URL redirects. */
export const POST = safe(async function postHandler(req: Request) {
  const admin = await requireAdmin(req, { mutating: true });
  if (admin instanceof Response) return admin;
  const body = await readJson<{ sourceId?: unknown; targetId?: unknown }>(req);
  const sourceId = typeof body?.sourceId === "string" ? body.sourceId : "";
  const targetId = typeof body?.targetId === "string" ? body.targetId : "";
  if (!UUID_RE.test(sourceId) || !UUID_RE.test(targetId)) return error("Choose two recipients to merge.");
  if (sourceId === targetId) return error("Pick two different recipients.");
  const { error: err } = await db().rpc("merge_recipients", { p_source: sourceId, p_target: targetId, p_admin: admin.id });
  if (err) return error(err.message, 400);
  return json({ ok: true });
});
