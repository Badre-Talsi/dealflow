import { Suspense } from "react";
import { notFound } from "next/navigation";
import { hasLocale, type Locale } from "@/i18n/config";
import { getModuleDictionary } from "@/i18n/modules";
import { requireOrg } from "@/lib/session";
import { Skeleton } from "@/components/ui/primitives";
import { ActionForm } from "@/components/app/ActionForm";
import { AssetFields } from "@/components/app/AssetFields";
import { PageHeader } from "@/components/app/PageHeader";
import { saveAsset } from "../../module-actions";

async function Form({ lang }: { lang: Locale }) {
  const t = getModuleDictionary(lang);
  const { org } = await requireOrg(lang);
  return (
    <ActionForm action={saveAsset.bind(null, lang, org.id, null)} errors={t.common.errors} submit={t.common.save} cancelHref={`/${lang}/app/assets`} cancelLabel={t.common.cancel}>
      {/* The creator is assigned to the asset automatically, so they may enter confidential data. */}
      <AssetFields t={t} conf={null} showConfidential />
    </ActionForm>
  );
}

export default async function Page({ params }: PageProps<"/[lang]/app/assets/new">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getModuleDictionary(lang);
  return (
    <div className="max-w-[860px]">
      <PageHeader title={t.assets.newTitle} back={{ href: `/${lang}/app/assets`, label: t.assets.title }} />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}><Form lang={lang} /></Suspense>
    </div>
  );
}
