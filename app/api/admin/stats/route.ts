import { requireAdmin } from "@/lib/admin-guard";
import { db } from "@/lib/db";
import { error, json, safe } from "@/lib/http";

export const dynamic = "force-dynamic";

export const GET = safe(async function getHandler(req: Request) {
  const admin = await requireAdmin(req);
  if (admin instanceof Response) return admin;
  const { data, error: err } = await db().rpc("admin_stats");
  if (err) return error(err.message, 500);
  return json(data);
});
