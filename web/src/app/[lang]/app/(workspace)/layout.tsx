import { Suspense } from "react";
import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getAppDictionary } from "@/i18n/app";
import { MobileNav, Sidebar } from "@/components/app/Sidebar";
import { TopBar } from "@/components/app/TopBar";
import { Skeleton } from "@/components/ui/primitives";

export default async function WorkspaceLayout({ children, params }: LayoutProps<"/[lang]/app">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getAppDictionary(lang);
  return (
    <div className="flex min-h-screen bg-paper">
      <Sidebar lang={lang} t={t.nav} />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center border-b border-line bg-white/70 px-5 backdrop-blur sm:px-8">
          <Suspense fallback={<Skeleton className="h-5 w-48" />}><TopBar lang={lang} /></Suspense>
        </header>
        <MobileNav lang={lang} t={t.nav} />
        <main className="mx-auto w-full max-w-[1120px] flex-1 px-5 py-8 sm:px-8">{children}</main>
      </div>
    </div>
  );
}
