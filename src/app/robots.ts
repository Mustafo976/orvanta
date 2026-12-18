import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://orvanta.vercel.app";
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/auth/callback", "/account"] },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
