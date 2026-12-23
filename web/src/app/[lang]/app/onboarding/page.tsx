import { Suspense } from "react";
import { notFound } from "next/navigation";
import { hasLocale, type Locale } from "@/i18n/config";
import { getAppDictionary } from "@/i18n/app";
import { requireUser } from "@/lib/session";
import { LogoMark } from "@/components/marketing/Logo";
import { appRoot } from "@/lib/app-font";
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
    <div className={`${appRoot} min-h-screen px-4 py-4 sm:px-8`}>
      <span className="flex items-center gap-2 text-[18px] font-semibold"><LogoMark className="h-7 w-7" />Lacrion</span>
      <div className="mx-auto mt-10 max-w-[520px] rounded-md border border-line bg-white p-5">
        <h1>{t.title}</h1>
        <p className="mb-5 text-[13px] text-muted">{t.sub}</p>
        <Suspense fallback={<Skeleton className="h-72 w-full" />}><Gate lang={lang} /></Suspense>
      </div>
    </div>
  );
}
