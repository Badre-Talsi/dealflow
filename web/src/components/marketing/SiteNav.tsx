"use client";
import { useEffect, useRef, useState } from "react";
import { Logo } from "./Logo";
import { SiteLink } from "./SiteLink";
import type { SiteCopy } from "@/i18n/site";

/** Fixed top bar: transparent over the opening scene, solid once the page scrolls. `path` is the page after the locale. */
export function SiteNav({ lang, t, path = "" }: { lang: string; t: SiteCopy["nav"]; path?: string }) {
  const [solid, setSolid] = useState(false);
  const menu = useRef<HTMLDialogElement>(null);
  const other = lang === "en" ? "es" : "en";
  useEffect(() => {
    const on = () => setSolid(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  const home = `/${lang}`;
  const links: [string, string][] = [[`${home}#product`, t.product], [`${home}#pasaporte`, t.passport], [`${home}#cruce`, t.matching], [`${home}/seguridad`, t.security], [`${home}#pricing`, t.pricing], [`${home}/empresa`, t.company]];
  const current = (href: string) => (path && href === `${home}/${path}` ? "page" as const : undefined);
  return (
    <header className={`fixed inset-x-0 top-0 z-50 border-b transition-colors duration-300 ${solid || path ? "border-line-dark/70 bg-ink-950/[.985]" : "border-transparent"}`}>
      <a href="#contenido" className="skip">{t.skip}</a>
      <div className="mx-auto flex h-[68px] max-w-[1240px] items-center justify-between px-5 text-paper sm:px-8">
        <SiteLink href={home} aria-label="Lacrion"><Logo inverted /></SiteLink>
        <nav className="hidden items-center gap-7 text-[15px] text-paper/85 lg:flex">
          {links.map(([href, label]) => <SiteLink key={href} href={href} aria-current={current(href)} className="transition-colors hover:text-paper aria-[current=page]:text-paper">{label}</SiteLink>)}
        </nav>
        <div className="flex items-center gap-5 text-[14.5px]">
          <SiteLink href={`/${other}${path ? `/${path}` : ""}`} hrefLang={other} className="hidden text-paper/85 transition-colors hover:text-paper sm:inline">{other.toUpperCase()}</SiteLink>
          <SiteLink href={`${home}/login`} className="hidden text-paper/85 transition-colors hover:text-paper sm:inline">{t.signIn}</SiteLink>
          <SiteLink href={`${home}#demo`} className="btn btn-light btn-sm">{t.demo}</SiteLink>
          <button type="button" onClick={() => menu.current?.showModal()} className="-mr-2 grid h-11 w-11 place-items-center lg:hidden" aria-label={t.menu}>
            <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden="true"><path d="M2 6.5h16M2 13.5h16" stroke="currentColor" strokeWidth="1.5" /></svg>
          </button>
        </div>
      </div>
      <dialog ref={menu} className="site-menu" onClick={(e) => { if ((e.target as HTMLElement).closest("a")) menu.current?.close(); }}>
        <div className="flex h-[68px] items-center justify-between px-5 sm:px-8">
          <Logo inverted />
          <button type="button" onClick={() => menu.current?.close()} className="-mr-2 grid h-11 w-11 place-items-center" aria-label={t.close}>
            <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden="true"><path d="m4 4 12 12M16 4 4 16" stroke="currentColor" strokeWidth="1.5" /></svg>
          </button>
        </div>
        <nav className="grid px-5 pt-4 sm:px-8">
          {links.map(([href, label]) => <SiteLink key={href} href={href} className="border-b border-line-dark py-4 text-[24px] font-semibold leading-none">{label}</SiteLink>)}
          <div className="flex gap-6 pt-7 text-[16px]"><SiteLink href={`${home}/login`}>{t.signIn}</SiteLink><SiteLink href={`/${other}`} hrefLang={other}>{other === "en" ? "English" : "Español"}</SiteLink></div>
        </nav>
      </dialog>
    </header>
  );
}
