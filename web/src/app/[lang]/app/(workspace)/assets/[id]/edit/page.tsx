import { Suspense } from "react";
import { notFound } from "next/navigation";
import { hasLocale, type Locale } from "@/i18n/config";
import { getModuleDictionary } from "@/i18n/modules";
import { requireOrg } from "@/lib/session";
import { Skeleton } from "@/components/ui/primitives";
import { ActionForm } from "@/components/app/ActionForm";
import { AssetFields } from "@/components/app/AssetFields";
import { PageHeader } from "@/components/app/PageHeader";
import { saveAsset } from "../../../module-actions";

async function Form({ params }: { params: Promise<{ lang: string; id: string }> }) {
  const { lang: raw, id } = await params;
  if (!hasLocale(raw)) notFound();
  const lang: Locale = raw;
  const t = getModuleDictionary(lang);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { supabase, org, isAdmin, userId } = await requireOrg(lang);
  const { data: a } = await supabase.from("assets").select("*").eq("id", id).eq("org_id", org.id).maybeSingle();
  if (!a) notFound();
  const [{ data: assigned }, { data: conf }] = await Promise.all([
    supabase.from("asset_assignments").select("user_id").eq("asset_id", id).eq("user_id", userId).maybeSingle(),
    supabase.from("asset_confidential").select("exact_address, owner_name, seller_name").eq("asset_id", id).maybeSingle(),
  ]);
  return (
    <>
      <PageHeader title={t.assets.editTitle} sub={a.name} back={{ href: `/${lang}/app/assets/${id}`, label: a.name }} />
      <ActionForm action={saveAsset.bind(null, lang, org.id, id)} errors={t.common.errors} submit={t.common.save} cancelHref={`/${lang}/app/assets/${id}`} cancelLabel={t.common.cancel}>
        <AssetFields t={t} a={a} conf={conf} showConfidential={isAdmin || Boolean(assigned)} />
      </ActionForm>
    </>
  );
}

export default function Page({ params }: PageProps<"/[lang]/app/assets/[id]/edit">) {
  return <div className="max-w-[860px]"><Suspense fallback={<Skeleton className="h-96 w-full" />}><Form params={params} /></Suspense></div>;
}
