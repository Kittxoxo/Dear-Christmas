import { requireAdmin } from "@/lib/admin-guard";
import { db } from "@/lib/db";
import { error, json, safe } from "@/lib/http";
import { normalizeName } from "@/lib/names";

export const dynamic = "force-dynamic";

/** GET /api/admin/recipients?q= → recipients with letter counts + possible duplicates */
export const GET = safe(async function getHandler(req: Request) {
  const admin = await requireAdmin(req);
  if (admin instanceof Response) return admin;
  const q = normalizeName(new URL(req.url).searchParams.get("q") ?? "").slice(0, 40);
  const [list, dupes] = await Promise.all([
    db().rpc("admin_recipients", { p_q: q }),
    db().rpc("possible_duplicate_recipients"),
  ]);
  if (list.error) return error(list.error.message, 500);
  return json({ recipients: list.data ?? [], duplicates: dupes.data ?? [] });
});
