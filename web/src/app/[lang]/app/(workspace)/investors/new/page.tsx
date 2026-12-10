import { Suspense } from "react";
import { notFound } from "next/navigation";
import { hasLocale, type Locale } from "@/i18n/config";
import { getModuleDictionary } from "@/i18n/modules";
import { requireOrg } from "@/lib/session";
import { Skeleton } from "@/components/ui/primitives";
import { ActionForm } from "@/components/app/ActionForm";
import { InvestorFields } from "@/components/app/InvestorFields";
import { PageHeader } from "@/components/app/PageHeader";
import { saveInvestor } from "../../module-actions";

async function Form({ lang }: { lang: Locale }) {
  const t = getModuleDictionary(lang);
  const { org } = await requireOrg(lang);
  return (
    <ActionForm action={saveInvestor.bind(null, lang, org.id, null)} errors={t.common.errors} submit={t.common.save} cancelHref={`/${lang}/app/investors`} cancelLabel={t.common.cancel}>
      <InvestorFields t={t} />
    </ActionForm>
  );
}

export default async function Page({ params }: PageProps<"/[lang]/app/investors/new">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getModuleDictionary(lang);
  return (
    <div className="max-w-[860px]">
      <PageHeader title={t.investors.newTitle} back={{ href: `/${lang}/app/investors`, label: t.investors.title }} />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}><Form lang={lang} /></Suspense>
    </div>
  );
}
