import type { MetadataRoute } from "next";
import { categories, publications } from "@/lib/data/research";

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://orvanta.vercel.app";
  const now = new Date();
  const staticPages = ["", "/research", "/library", "/about", "/privacy", "/terms", "/cookies", "/data-attribution", "/methods", "/licenses", "/contact"].map((p) => ({
    url: `${siteUrl}${p}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: p === "" ? 1 : 0.8,
  }));
  const catPages = categories.map((c) => ({
    url: `${siteUrl}/research/${c.slug}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));
  const pubPages = publications.map((p) => ({
    url: `${siteUrl}/library/${p.slug}`,
    lastModified: new Date(p.published_at),
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));
  return [...staticPages, ...catPages, ...pubPages];
}
