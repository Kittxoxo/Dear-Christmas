import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { siteUrl } from "@/lib/constants";
import { isValidSlug, prettifySlug } from "@/lib/names";
import { getTree } from "@/lib/public-data";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

async function nameFor(slug: string) {
  if (!isValidSlug(slug)) return null;
  try {
    const lookup = await getTree(slug);
    if (lookup.kind === "tree") return lookup.tree.name;
  } catch {
    /* fall through */
  }
  return prettifySlug(slug);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const name = (await nameFor(slug.toLowerCase())) ?? "someone";
  const title = `Send ${name} an anonymous Christmas letter`;
  return {
    title,
    description: `Hang a little gratitude on ${name}'s tree. Every letter is anonymous, but every feeling is real.`,
    openGraph: { title, url: `${siteUrl()}/to/${slug}`, images: [`/tree/${slug}/opengraph-image`] },
  };
}

/** The link people put on their Instagram story: /to/kitt-dumas → write a letter to Kitt Dumas. */
export default async function ToPage({ params }: Props) {
  const { slug } = await params;
  const name = await nameFor(slug.toLowerCase());
  redirect(name ? `/write?to=${encodeURIComponent(name)}` : "/write");
}
