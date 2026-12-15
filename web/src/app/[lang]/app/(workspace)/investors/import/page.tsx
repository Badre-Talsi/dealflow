import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getModuleDictionary } from "@/i18n/modules";
import { PageHeader } from "@/components/app/PageHeader";
import { InvestorImport } from "@/components/app/InvestorImport";
import { importInvestors } from "./actions";

export default async function Page({ params }: PageProps<"/[lang]/app/investors/import">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getModuleDictionary(lang);
  return (
    <div>
      <PageHeader title={t.importer.title} sub={t.importer.sub} back={{ href: `/${lang}/app/investors`, label: t.investors.title }} />
      <InvestorImport lang={lang} importAction={importInvestors} />
    </div>
  );
}
