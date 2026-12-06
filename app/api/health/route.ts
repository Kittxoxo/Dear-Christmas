import { db } from "@/lib/db";
import { json } from "@/lib/http";

export const dynamic = "force-dynamic";

/**
 * GET /api/health — setup check for the council.
 * Shows only yes/no answers, never any secret values.
 */
export async function GET() {
  const env = {
    SUPABASE_URL: !!(process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL),
    SUPABASE_SECRET_KEY: !!(process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY),
    ADMIN_SESSION_SECRET: (process.env.ADMIN_SESSION_SECRET ?? "").length >= 32,
    RATE_LIMIT_SALT: !!process.env.RATE_LIMIT_SALT,
    NEXT_PUBLIC_SITE_URL: !!process.env.NEXT_PUBLIC_SITE_URL,
  };

  let database = "not checked";
  let schema = "not checked";
  if (env.SUPABASE_URL && env.SUPABASE_SECRET_KEY) {
    try {
      const { error } = await db().rpc("public_stats");
      if (!error) {
        database = "connected";
        schema = "installed";
      } else if (/function|does not exist|schema cache/i.test(error.message)) {
        database = "connected";
        schema = "MISSING: run supabase/schema.sql in the Supabase SQL Editor";
      } else if (/JWT|apikey|Invalid API key|401/i.test(error.message)) {
        database = "WRONG KEY: check SUPABASE_SECRET_KEY (use the secret key sb_secret_..., not the publishable key)";
      } else {
        database = `error: ${error.message}`;
      }
    } catch (e) {
      database = `cannot connect: ${(e as Error).message}`;
    }
  }

  const ok = Object.entries(env).every(([k, v]) => v || k === "NEXT_PUBLIC_SITE_URL") && schema === "installed";
  return json({
    ok,
    env,
    database,
    schema,
    tip: ok ? "Everything looks good. 🎄" : "Fix the items marked false or MISSING in Vercel → Settings → Environment Variables, then Redeploy.",
  });
}
