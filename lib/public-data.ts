import "server-only";
import { db } from "./db";
import { isValidSlug } from "./names";
import { safeColor, safeType, type OrnamentData } from "./ornaments";

export interface TreeData {
  recipientId: string;
  name: string;
  slug: string;
  ornaments: (OrnamentData & { approvedAt: string })[];
}

export type TreeLookup = { kind: "tree"; tree: TreeData } | { kind: "redirect"; slug: string } | { kind: "missing" };

/** Approved-only. Reads from the public_ornaments view, never the raw letters table. */
export async function getTree(slug: string): Promise<TreeLookup> {
  if (!isValidSlug(slug)) return { kind: "missing" };
  const supabase = db();

  const { data: recipient } = await supabase
    .from("recipients")
    .select("recipient_id, recipient_name, slug")
    .eq("slug", slug)
    .maybeSingle();

  if (!recipient) {
    const { data: alias } = await supabase
      .from("recipient_aliases")
      .select("recipients(slug)")
      .eq("slug", slug)
      .maybeSingle();
    const target = (alias as { recipients?: { slug?: string } | null } | null)?.recipients?.slug;
    return target ? { kind: "redirect", slug: target } : { kind: "missing" };
  }

  const { data: rows, error } = await supabase
    .from("public_ornaments")
    .select("letter_id, ornament_type, ornament_color, ornament_seed, approved_at")
    .eq("recipient_id", recipient.recipient_id)
    .order("approved_at", { ascending: true })
    .order("letter_id", { ascending: true })
    .limit(1000);
  if (error) throw new Error(error.message);

  return {
    kind: "tree",
    tree: {
      recipientId: recipient.recipient_id,
      name: recipient.recipient_name,
      slug: recipient.slug,
      ornaments: ((rows ?? []) as Record<string, unknown>[]).map((r) => ({
        id: r.letter_id as string,
        type: safeType(r.ornament_type as string),
        color: safeColor(r.ornament_color as string),
        seed: r.ornament_seed as number,
        approvedAt: r.approved_at as string,
      })),
    },
  };
}

export interface PublicStats {
  letters: number;
  trees: number;
  ornaments: number;
}

export async function getStats(): Promise<PublicStats> {
  try {
    const { data } = await db().rpc("public_stats");
    const s = (data ?? {}) as Partial<PublicStats>;
    return { letters: s.letters ?? 0, trees: s.trees ?? 0, ornaments: s.ornaments ?? 0 };
  } catch {
    return { letters: 0, trees: 0, ornaments: 0 };
  }
}

export async function getRecentTrees(limit = 12): Promise<{ recipient_name: string; slug: string; letter_count: number }[]> {
  try {
    const { data } = await db().rpc("recent_trees", { p_limit: limit });
    return (data ?? []) as { recipient_name: string; slug: string; letter_count: number }[];
  } catch {
    return [];
  }
}
