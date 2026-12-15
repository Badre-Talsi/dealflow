"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { AppDictionary } from "@/i18n/app";
import { Logo } from "@/components/marketing/Logo";

type Item = { key: keyof AppDictionary["nav"]; href?: string; icon: string };
const items: Item[] = [
  { key: "dashboard", href: "", icon: "M3 12h7V3H3zm11 9h7v-9h-7zM3 21h7v-6H3zm11-18v6h7V3z" },
  { key: "assets", href: "assets", icon: "M4 21V5l8-3 8 3v16M9 21v-5h6v5M8 9h2M14 9h2M8 13h2M14 13h2" },
  { key: "mandates", href: "mandates", icon: "M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h4" },
  { key: "investors", href: "investors", icon: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M17 11a3 3 0 1 0 0-6M22 21a6 6 0 0 0-4-5.6" },
  { key: "pipeline", href: "pipeline", icon: "M4 4h4v16H4zM10 4h4v10h-4zM16 4h4v6h-4z" },
  { key: "matching", href: "matching", icon: "M6 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8 8l8 8M14 6h6M17 3v6" },
  { key: "documents", href: "documents", icon: "M6 2h8l4 4v16H6zM14 2v4h4M9 13h6M9 17h6M9 9h2" },
  { key: "studio", icon: "M4 6h16M4 12h9M4 18h12M17 10l3 2-3 2" },
  { key: "rooms", icon: "M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4" },
];

function Icon({ d }: { d: string }) {
  return <svg viewBox="0 0 24 24" className="h-[17px] w-[17px] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
}

export function Sidebar({ lang, t }: { lang: string; t: AppDictionary["nav"] }) {
  const path = usePathname();
  const base = `/${lang}/app`;
  const link = (active: boolean) =>
    `relative flex items-center gap-2.5 rounded-md px-2.5 py-[8px] text-[13.5px] transition ${active ? "bg-ink-800 font-medium text-paper ring-1 ring-line-dark before:absolute before:-left-3 before:top-1.5 before:h-[calc(100%-12px)] before:w-[3px] before:rounded-r before:bg-brass [&_svg]:text-brass" : "text-muted-dark hover:bg-ink-900 hover:text-paper"}`;
  return (
    <aside className="sticky top-0 hidden h-screen w-[236px] shrink-0 flex-col border-r border-line-dark bg-ink-950 px-3 py-4 text-paper lg:flex">
      <Link href={base} className="mb-7 px-2 pt-1" aria-label="Dealflow"><Logo inverted /></Link>
      <nav className="grid gap-0.5">
        {items.map((it) =>
          it.href !== undefined ? (
            <Link key={it.key} href={`${base}${it.href ? "/" + it.href : ""}`} className={link(it.href ? path.startsWith(`${base}/${it.href}`) : path === base)}>
              <Icon d={it.icon} />{t[it.key]}
            </Link>
          ) : (
            <span key={it.key} className="flex cursor-default items-center gap-2.5 rounded-md px-2.5 py-[8px] text-[13.5px] text-muted-dark/50" aria-disabled="true">
              <Icon d={it.icon} />{t[it.key]}
              <span className="ml-auto rounded border border-line-dark px-1.5 py-px text-[9.5px] uppercase tracking-wide">{t.soon}</span>
            </span>
          ),
        )}
      </nav>
      <div className="mt-auto grid gap-0.5 border-t border-line-dark pt-3">
        <Link href={`${base}/settings/team`} className={link(path.startsWith(`${base}/settings`))}>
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
    { href: `${base}/settings/team`, label: t.team, active: path.startsWith(`${base}/settings`) },
  ];
  return (
    <nav className="flex gap-1 overflow-x-auto border-b border-line-dark bg-ink-950 px-4 py-2 lg:hidden">
      {links.map((l) => (
        <Link key={l.href} href={l.href} className={`whitespace-nowrap rounded-md px-3 py-1.5 text-[13px] ${l.active ? "bg-ink-800 font-medium text-paper ring-1 ring-brass/50" : "text-muted-dark"}`}>{l.label}</Link>
      ))}
    </nav>
  );
}
