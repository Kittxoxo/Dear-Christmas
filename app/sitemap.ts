import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/constants";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  return ["", "/write", "/find"].map((p) => ({ url: `${base}${p}`, changeFrequency: "daily" as const }));
}
