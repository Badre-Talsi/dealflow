import type { Metadata } from "next";
import type { Locale } from "@/i18n/config";

const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || (vercelHost ? `https://${vercelHost}` : "http://localhost:3100")).replace(/\/$/, "");

export function pageMeta(lang: Locale, path: string, title: string, description: string): Metadata {
  return {
    metadataBase: new URL(SITE_URL),
    title, description,
    alternates: { canonical: `/${lang}${path}`, languages: { es: `/es${path}`, en: `/en${path}` } },
    openGraph: { title, description, type: "website", siteName: "Lacrion", locale: lang === "es" ? "es_ES" : "en_GB", url: `/${lang}${path}`, images: [{ url: `/media/og-${lang}.jpg`, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title, description, images: [`/media/og-${lang}.jpg`] },
  };
}
