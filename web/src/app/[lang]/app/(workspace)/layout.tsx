import { Suspense } from "react";
import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getAppDictionary } from "@/i18n/app";
import { MobileNav, Sidebar } from "@/components/app/Sidebar";
import { TopBar } from "@/components/app/TopBar";
import { Skeleton } from "@/components/ui/primitives";
import { appRoot } from "@/lib/app-font";

export default async function WorkspaceLayout({ children, params }: LayoutProps<"/[lang]/app">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getAppDictionary(lang);
  return (
    <div className={`${appRoot} flex min-h-screen`}>
      <Suspense fallback={<div className="hidden w-[212px] shrink-0 bg-ink-950 lg:block" />}><Sidebar lang={lang} t={t.nav} /></Suspense>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-11 items-center border-b border-line bg-white px-4 lg:px-5">
          <Suspense fallback={<Skeleton className="h-5 w-48" />}><TopBar lang={lang} /></Suspense>
        </header>
        <Suspense fallback={<div className="h-12 bg-ink-950 lg:hidden" />}><MobileNav lang={lang} t={t.nav} /></Suspense>
        <main className="w-full max-w-[1280px] flex-1 px-4 py-4 lg:px-5">{children}</main>
      </div>
    </div>
  );
}
