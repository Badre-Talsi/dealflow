import { Suspense } from "react";
import { notFound } from "next/navigation";
import { hasLocale, type Locale } from "@/i18n/config";
import { getAppDictionary } from "@/i18n/app";
import { requireUser } from "@/lib/session";
import { Logo } from "@/components/marketing/Logo";
import { OnboardingForm } from "@/components/app/OnboardingForm";
import { Skeleton } from "@/components/ui/primitives";
import { createOrganization } from "../actions";

async function Gate({ lang }: { lang: Locale }) {
  await requireUser(lang);
  const t = getAppDictionary(lang);
  return <OnboardingForm t={t.onboarding} lang={lang} errors={{ generic: t.common.error }} action={createOrganization.bind(null, lang)} />;
}

export default async function Page({ params }: PageProps<"/[lang]/app/onboarding">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getAppDictionary(lang).onboarding;
  return (
    <div className="min-h-screen bg-paper px-6 py-6">
      <Logo />
      <div className="mx-auto mt-16 max-w-[520px]">
        <div className="mb-3 font-mono text-[12px] uppercase tracking-[0.12em] text-brass">1 / 1</div>
        <h1 className="font-display text-[40px] leading-tight">{t.title}</h1>
        <p className="mb-8 mt-2 text-[14.5px] leading-6 text-muted">{t.sub}</p>
        <Suspense fallback={<Skeleton className="h-72 w-full" />}><Gate lang={lang} /></Suspense>
      </div>
    </div>
  );
}
