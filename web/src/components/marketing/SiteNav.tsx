"use client";
import { useEffect, useRef, useState } from "react";
import { Logo } from "./Logo";
import { SiteLink } from "./SiteLink";
import type { SiteCopy } from "@/i18n/site";

/**
 * Fixed top bar. `path` is the page after the locale. `over` is the id of a dark opening: the bar
 * stays transparent on top of it and turns solid once the page has scrolled past.
 */
export function SiteNav({ lang, t, path = "", over }: { lang: string; t: SiteCopy["nav"]; path?: string; over?: string }) {
  const [solid, setSolid] = useState(!over);
  const menu = useRef<HTMLDialogElement>(null);
  const other = lang === "en" ? "es" : "en";
  useEffect(() => {
    const opening = over && document.getElementById(over);
    if (!opening) return;
    const watch = new IntersectionObserver(([e]) => setSolid(!e.isIntersecting), { rootMargin: "0px 0px -100% 0px", threshold: 0 });
    watch.observe(opening);
    return () => watch.disconnect();
  }, [over]);
  const home = `/${lang}`, demo = `${home}/demo#app`;
  const links: [string, string][] = [[`${home}#papeles`, t.papers], [`${home}#quien`, t.who], [`${home}#venta`, t.sale], [`${home}#servicios`, t.services], [`${home}#precio`, t.pricing], [`${home}/seguridad`, t.security]];
  const current = (href: string) => (path && href === `${home}/${path}` ? "page" as const : undefined);
  return (
    <header className="site-bar" data-solid={solid}>
      <a href="#contenido" className="skip">{t.skip}</a>
      <div className="wide flex h-[72px] items-center justify-between gap-6">
        <SiteLink href={home} aria-label="Lacrion"><Logo inverted /></SiteLink>
        <nav aria-label={t.main} className="hidden items-center gap-7 xl:flex">
          {links.map(([href, label]) => <SiteLink key={href} href={href} aria-current={current(href)} className="bar-link">{label}</SiteLink>)}
        </nav>
        <div className="flex items-center gap-4 sm:gap-6">
          <SiteLink href={`/${other}${path ? `/${path}` : ""}`} hrefLang={other} className="bar-link hidden sm:inline">{other.toUpperCase()}</SiteLink>
          <SiteLink href={`${home}/login`} className="bar-link hidden sm:inline">{t.signIn}</SiteLink>
          <a href={demo} className="btn btn-light btn-sm max-[359px]:hidden">{t.demo}</a>
          <button type="button" onClick={() => menu.current?.showModal()} className="-mr-2.5 grid h-11 w-11 place-items-center xl:hidden" aria-label={t.menu}>
            <svg viewBox="0 0 20 20" className="h-6 w-6" aria-hidden="true"><path d="M2 6.5h16M2 13.5h16" stroke="currentColor" strokeWidth="1.5" /></svg>
          </button>
        </div>
      </div>
      <dialog ref={menu} className="site-menu" aria-label={t.menu} onClick={(e) => { if ((e.target as HTMLElement).closest("a")) menu.current?.close(); }}>
        <div className="wide flex h-[72px] items-center justify-between">
          <Logo inverted />
          <button type="button" onClick={() => menu.current?.close()} className="-mr-2.5 grid h-11 w-11 place-items-center" aria-label={t.close}>
            <svg viewBox="0 0 20 20" className="h-6 w-6" aria-hidden="true"><path d="m4 4 12 12M16 4 4 16" stroke="currentColor" strokeWidth="1.5" /></svg>
          </button>
        </div>
        <nav aria-label={t.menu} className="wide grid pb-10 pt-4">
          {[...links, [`${home}/empresa`, t.company]].map(([href, label]) => <SiteLink key={href} href={href} className="border-b border-line-dark py-4 text-[24px] font-semibold leading-none">{label}</SiteLink>)}
          <div className="flex flex-wrap gap-4 pt-8"><a href={demo} className="btn btn-light">{t.demo}</a><SiteLink href={`${home}#demo`} className="btn btn-ghost">{t.meet}</SiteLink></div>
          <div className="flex gap-8 pt-6"><SiteLink href={`${home}/login`} className="py-2">{t.signIn}</SiteLink><SiteLink href={`/${other}`} hrefLang={other} className="py-2">{other === "en" ? "English" : "Español"}</SiteLink></div>
        </nav>
      </dialog>
    </header>
  );
}
