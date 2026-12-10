import { Suspense } from "react";
import { notFound } from "next/navigation";
import { hasLocale, type Locale } from "@/i18n/config";
import { getModuleDictionary } from "@/i18n/modules";
import { requireOrg } from "@/lib/session";
import { Skeleton } from "@/components/ui/primitives";
import { ActionForm } from "@/components/app/ActionForm";
import { InvestorFields } from "@/components/app/InvestorFields";
import { PageHeader } from "@/components/app/PageHeader";
import { saveInvestor } from "../../../module-actions";

async function Form({ params }: { params: Promise<{ lang: string; id: string }> }) {
  const { lang: raw, id } = await params;
  if (!hasLocale(raw)) notFound();
  const lang: Locale = raw;
  const t = getModuleDictionary(lang);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { supabase, org } = await requireOrg(lang);
  const { data: i } = await supabase.from("investors").select("*").eq("id", id).eq("org_id", org.id).maybeSingle();
  if (!i) notFound();
  return (
    <>
      <PageHeader title={t.investors.editTitle} back={{ href: `/${lang}/app/investors/${id}`, label: i.name }} />
      <ActionForm action={saveInvestor.bind(null, lang, org.id, id)} errors={t.common.errors} submit={t.common.save} cancelHref={`/${lang}/app/investors/${id}`} cancelLabel={t.common.cancel}>
        <InvestorFields t={t} i={i} />
      </ActionForm>
    </>
  );
}

export default function Page({ params }: PageProps<"/[lang]/app/investors/[id]/edit">) {
  return <div className="max-w-[860px]"><Suspense fallback={<Skeleton className="h-96 w-full" />}><Form params={params} /></Suspense></div>;
}
