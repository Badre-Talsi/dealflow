import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Instrument_Sans } from "next/font/google";
import { hasLocale, locales } from "@/i18n/config";
import { getHome } from "@/i18n/home";
import { pageMeta } from "@/lib/seo";
import "../globals.css";

/** One family for the whole public site. SIL Open Font License. */
const instrument = Instrument_Sans({ variable: "--font-instrument", subsets: ["latin"], display: "swap" });

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = getHome(lang).meta;
  return pageMeta(lang, "", t.title, t.description);
}

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  return (
    <html lang={lang} className={`${instrument.variable} h-full`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
