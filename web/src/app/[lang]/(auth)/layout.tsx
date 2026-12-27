import Link from "next/link";
import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getAppDictionary } from "@/i18n/app";
import { LogoMark } from "@/components/marketing/Logo";
import { Seal } from "@/components/marketing/Seal";
import { appRoot } from "@/lib/app-font";

export default async function AuthLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getAppDictionary(lang).auth;
  return (
    <div className={`${appRoot} grid min-h-screen lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]`}>
      <div className="flex flex-col px-4 py-4 sm:px-8">
        <Link href={`/${lang}`} className="flex w-fit items-center gap-2 text-[18px] font-semibold" aria-label="Lacrion"><LogoMark className="h-7 w-7" />Lacrion</Link>
        <div className="flex flex-1 items-center justify-center py-8">
          <div className="w-full max-w-[380px] rounded-md border border-line bg-white p-5">{children}</div>
        </div>
        <p className="flex items-center gap-2 text-[12px] text-muted">
          <span className="h-1.5 w-1.5 rounded-full bg-verified" aria-hidden="true" />
          {lang === "es" ? "Conexión cifrada · Datos alojados en la UE" : "Encrypted connection · Data hosted in the EU"}
        </p>
      </div>
      <aside className="hidden flex-col justify-end bg-ink-950 p-10 text-white lg:flex">
        <Seal className="my-auto max-w-[280px] self-center" />
        <p className="max-w-[460px] text-[24px] font-semibold leading-8">{t.sideTitle}</p>
        <p className="mt-2 max-w-[460px] text-[13px] text-muted-dark">{t.sideBody}</p>
      </aside>
    </div>
  );
}
