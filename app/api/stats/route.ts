import { json } from "@/lib/http";
import { getStats } from "@/lib/public-data";

export const dynamic = "force-dynamic";

export async function GET() {
  return json(await getStats());
}
