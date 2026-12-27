import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Public_Sans } from "next/font/google";
import { hasLocale, locales } from "@/i18n/config";
import { getSite } from "@/i18n/site";
import { pageMeta } from "@/lib/seo";
import "../globals.css";

const publicSans = Public_Sans({ variable: "--font-public-sans", subsets: ["latin"], display: "swap" });

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = getSite(lang).meta;
  return pageMeta(lang, "", t.title, t.description);
}

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  return (
    <html lang={lang} className={`${publicSans.variable} h-full`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
