import { json, safe } from "@/lib/http";
import { getStats } from "@/lib/public-data";

export const dynamic = "force-dynamic";

export const GET = safe(async function getHandler() {
  return json(await getStats());
});
