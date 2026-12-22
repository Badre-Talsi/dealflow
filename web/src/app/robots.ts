import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/es/app", "/en/app", "/es/invite", "/en/invite"] }, sitemap: `${SITE_URL}/sitemap.xml` };
}
