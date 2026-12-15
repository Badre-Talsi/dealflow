"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Logo } from "./Logo";

type Nav = { product: string; process: string; security: string; pricing: string; faq: string; signIn: string; demo: string };

/** Fixed top bar: transparent over the hero, frosted dark once the page scrolls. */
export function SiteNav({ lang, other, t }: { lang: string; other: string; t: Nav }) {
  const [solid, setSolid] = useState(false);
  useEffect(() => {
    const on = () => setSolid(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition-[background-color,border-color,backdrop-filter] duration-300 ${solid ? "border-b border-line-dark/70 bg-ink-950/95 backdrop-blur-xl" : "border-b border-transparent"}`}>
      <div className="mx-auto flex h-[68px] max-w-[1280px] items-center justify-between px-6 text-paper">
        <Link href={`/${lang}`} aria-label="Dealflow"><Logo inverted /></Link>
        <nav className="hidden items-center gap-8 text-[14px] text-muted-dark md:flex">
          <a href="#product" className="transition hover:text-paper">{t.product}</a>
          <a href="#process" className="transition hover:text-paper">{t.process}</a>
          <a href="#security" className="transition hover:text-paper">{t.security}</a>
          <a href="#pricing" className="transition hover:text-paper">{t.pricing}</a>
          <a href="#faq" className="transition hover:text-paper">{t.faq}</a>
        </nav>
        <div className="flex items-center gap-4 text-[14px]">
          <Link href={`/${other}`} className="font-mono text-[12px] uppercase text-muted-dark transition hover:text-paper">{other}</Link>
          <Link href={`/${lang}/login`} className="hidden text-muted-dark transition hover:text-paper sm:inline">{t.signIn}</Link>
          <a href="#demo" className={`rounded-md px-3.5 py-2 font-medium transition ${solid ? "bg-brass text-ink-950 hover:bg-brass-soft" : "bg-paper text-ink-900 hover:bg-brass-soft"}`}>{t.demo}</a>
        </div>
      </div>
    </header>
  );
}
