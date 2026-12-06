import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import Snowfall from "@/components/Snowfall";
import TreeView from "@/components/TreeView";
import { SHARE_MESSAGE, siteUrl } from "@/lib/constants";
import { isValidSlug, prettifySlug } from "@/lib/names";
import { getTree } from "@/lib/public-data";

// Always render fresh so a shared link shows the latest approved ornaments.
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const lookup = isValidSlug(slug) ? await getTree(slug) : { kind: "missing" as const };
  const name = lookup.kind === "tree" ? lookup.tree.name : prettifySlug(slug);
  const count = lookup.kind === "tree" ? lookup.tree.ornaments.length : 0;
  const title = `${name}'s Christmas Tree`;
  const description = count > 0 ? `${SHARE_MESSAGE} ${count} anonymous letter${count === 1 ? "" : "s"} are hanging on ${name}'s tree.` : `Hang the first ornament on ${name}'s tree this Christmas.`;
  const url = `${siteUrl()}/tree/${slug}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title: `🎄 ${title}`, description, url, type: "website" },
    twitter: { card: "summary_large_image", title: `🎄 ${title}`, description },
  };
}

export default async function TreePage({ params }: Props) {
  const { slug: raw } = await params;
  let slug = raw.toLowerCase();
  try {
    slug = decodeURIComponent(raw).toLowerCase().trim();
  } catch {
    notFound();
  }
  if (!isValidSlug(slug)) notFound();
  if (slug !== raw) permanentRedirect(`/tree/${slug}`);

  const lookup = await getTree(slug);
  if (lookup.kind === "redirect") permanentRedirect(`/tree/${lookup.slug}`);

  const tree = lookup.kind === "tree" ? lookup.tree : null;
  const name = tree?.name ?? prettifySlug(slug);

  return (
    <div className="relative mx-auto max-w-5xl px-3 pt-6 sm:px-6">
      <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[36px]">
        <Snowfall density={0.7} />
      </div>
      <TreeView name={name} slug={slug} shareUrl={`${siteUrl()}/tree/${slug}`} ornaments={tree?.ornaments ?? []} exists={!!tree} />
    </div>
  );
}
