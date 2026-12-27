import type { Metadata } from "next";
import type { Locale } from "@/i18n/config";

// Set NEXT_PUBLIC_SITE_URL once the final domain is bought and answering. Vercel's own production-URL
// variable is not used: it already names a domain that was added to the project before being registered.
const fallback = process.env.VERCEL ? "https://dealflow-coral-eta.vercel.app" : "http://localhost:3100";
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || fallback).replace(/\/$/, "");

export function pageMeta(lang: Locale, path: string, title: string, description: string): Metadata {
  return {
    metadataBase: new URL(SITE_URL),
    title, description,
    alternates: { canonical: `/${lang}${path}`, languages: { es: `/es${path}`, en: `/en${path}` } },
    openGraph: { title, description, type: "website", siteName: "Lacrion", locale: lang === "es" ? "es_ES" : "en_GB", url: `/${lang}${path}`, images: [{ url: `/media/share-${lang}.jpg`, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title, description, images: [`/media/share-${lang}.jpg`] },
  };
}
