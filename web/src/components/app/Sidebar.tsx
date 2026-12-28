"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { AppDictionary } from "@/i18n/app";
import { LogoMark } from "@/components/marketing/Logo";

type Item = { key: keyof AppDictionary["nav"]; href?: string; icon: string };
const items: Item[] = [
  { key: "dashboard", href: "", icon: "M3 12h7V3H3zm11 9h7v-9h-7zM3 21h7v-6H3zm11-18v6h7V3z" },
  { key: "assets", href: "assets", icon: "M4 21V5l8-3 8 3v16M9 21v-5h6v5M8 9h2M14 9h2M8 13h2M14 13h2" },
  { key: "mandates", href: "mandates", icon: "M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h4" },
  { key: "investors", href: "investors", icon: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M17 11a3 3 0 1 0 0-6M22 21a6 6 0 0 0-4-5.6" },
  { key: "pipeline", href: "pipeline", icon: "M4 4h4v16H4zM10 4h4v10h-4zM16 4h4v6h-4z" },
  { key: "matching", href: "matching", icon: "M6 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8 8l8 8M14 6h6M17 3v6" },
  { key: "documents", href: "documents", icon: "M6 2h8l4 4v16H6zM14 2v4h4M9 13h6M9 17h6M9 9h2" },
  { key: "studio", href: "blind", icon: "M4 6h16M4 12h9M4 18h12M17 10l3 2-3 2" },
  { key: "rooms", icon: "M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4" },
];

function Icon({ d }: { d: string }) {
  return <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
}

export function Sidebar({ lang, t }: { lang: string; t: AppDictionary["nav"] }) {
  const path = usePathname();
  const base = `/${lang}/app`;
  const link = (active: boolean) =>
    `flex h-8 items-center gap-2.5 rounded-md px-2.5 text-[13px] transition ${active ? "bg-line-dark font-medium text-white [&_svg]:text-sky" : "text-muted-dark hover:bg-line-dark hover:text-white"}`;
  return (
    <aside className="on-navy sticky top-0 hidden h-screen w-[212px] shrink-0 flex-col overflow-y-auto bg-ink-950 px-2 py-2.5 lg:flex">
      <Link href={base} className="mb-2.5 flex h-8 w-fit items-center gap-2 rounded-md px-1.5 text-[18px] font-semibold text-white" aria-label="Lacrion"><LogoMark inverted className="h-6 w-6" />Lacrion</Link>
      <nav className="grid gap-0.5">
        {items.filter((it) => it.href !== undefined).map((it) => {
          const active = it.href ? path.startsWith(`${base}/${it.href}`) : path === base;
          return (
            <Link key={it.key} href={`${base}${it.href ? "/" + it.href : ""}`} className={link(active)} aria-current={active ? "page" : undefined}>
              <Icon d={it.icon} />{t[it.key]}
            </Link>
          );
        })}
      </nav>
      <div className="mt-3 grid gap-0.5 border-t border-line-dark pt-3">
        {items.filter((it) => it.href === undefined).map((it) => (
          <span key={it.key} className="flex h-8 cursor-default items-center gap-2.5 px-2.5 text-[12px] text-[#7f8ca0]" aria-disabled="true">
            <Icon d={it.icon} />{t[it.key]}<span className="ml-auto">{t.soon}</span>
          </span>
        ))}
        <Link href={`${base}/settings/team`} className={link(path.startsWith(`${base}/settings`))} aria-current={path.startsWith(`${base}/settings`) ? "page" : undefined}>
          <Icon d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 15H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 9 4.6V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
          {t.team}
        </Link>
      </div>
    </aside>
  );
}

/** Compact navigation for screens narrower than the sidebar breakpoint. */
export function MobileNav({ lang, t }: { lang: string; t: AppDictionary["nav"] }) {
  const path = usePathname();
  const base = `/${lang}/app`;
  const links = [
    { href: base, label: t.dashboard, active: path === base },
    ...(["assets", "mandates", "investors", "matching", "pipeline", "documents"] as const).map((k) => ({ href: `${base}/${k}`, label: t[k], active: path.startsWith(`${base}/${k}`) })),
    { href: `${base}/blind`, label: t.studio, active: path.startsWith(`${base}/blind`) },
    { href: `${base}/settings/team`, label: t.team, active: path.startsWith(`${base}/settings`) },
  ];
  return (
    <nav className="on-navy flex gap-0.5 overflow-x-auto bg-ink-950 px-3 py-1.5 lg:hidden">
      {links.map((l) => (
        <Link key={l.href} href={l.href} aria-current={l.active ? "page" : undefined} className={`flex h-9 items-center whitespace-nowrap rounded-md px-3 text-[13px] ${l.active ? "bg-line-dark font-medium text-white underline decoration-sky decoration-2 underline-offset-[6px]" : "text-muted-dark"}`}>{l.label}</Link>
      ))}
    </nav>
  );
}
