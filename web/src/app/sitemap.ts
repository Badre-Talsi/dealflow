import type { MetadataRoute } from "next";
import { LEGAL_DOCS } from "@/i18n/legal";
import { SITE_URL } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["", "/seguridad", "/empresa", ...LEGAL_DOCS.map((d) => `/legal/${d}`)];
  return paths.flatMap((p) => (["es", "en"] as const).map((l) => ({
    url: `${SITE_URL}/${l}${p}`,
    alternates: { languages: { es: `${SITE_URL}/es${p}`, en: `${SITE_URL}/en${p}` } },
  })));
}
