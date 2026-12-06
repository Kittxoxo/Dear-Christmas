import "server-only";
import { getAdmin, type AdminSession } from "./auth";
import { error, sameOrigin } from "./http";

/** Use at the top of every admin API route. Returns a session or an error Response. */
export async function requireAdmin(req: Request, opts: { mutating?: boolean } = {}): Promise<AdminSession | Response> {
  if (opts.mutating && !sameOrigin(req)) return error("Cross-site request blocked.", 403);
  const admin = await getAdmin();
  if (!admin) return error("Please sign in again.", 401);
  return admin;
}
