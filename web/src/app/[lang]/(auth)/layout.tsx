import Link from "next/link";
import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getAppDictionary } from "@/i18n/app";
import { Logo } from "@/components/marketing/Logo";
import { VaultStage } from "@/components/app/VaultStage";

export default async function AuthLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getAppDictionary(lang).auth;
  return (
    <div className="relative isolate min-h-screen overflow-hidden bg-ink-950 text-paper">
      <div className="auth-glow pointer-events-none absolute inset-0 -z-10" />
      <div className="ledger-grid pointer-events-none absolute inset-0 -z-10 opacity-60" />
      <VaultStage className="pointer-events-none absolute -z-10 max-lg:inset-x-0 max-lg:top-0 max-lg:h-[360px] max-lg:opacity-40 lg:right-0 lg:top-0 lg:h-[74%] lg:w-[58%]" />

      <div className="mx-auto grid min-h-screen max-w-[1320px] lg:grid-cols-[minmax(0,500px)_1fr]">
        <div className="flex flex-col px-5 py-6 sm:px-10">
          <Link href={`/${lang}`} className="w-fit" aria-label="Dealflow"><Logo inverted /></Link>
          <div className="flex flex-1 items-center py-10">
            <div className="auth-card w-full max-w-[420px] rounded-2xl bg-paper p-7 text-ink-900 sm:p-9">{children}</div>
          </div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-dark/70">
            <span className="mr-2 inline-block h-1.5 w-1.5 rounded-full bg-verified align-middle" />
            {lang === "es" ? "Conexión cifrada · Datos alojados en la UE" : "Encrypted connection · Data hosted in the EU"}
          </p>
        </div>
        <aside className="relative hidden flex-col justify-end p-14 lg:flex">
          <p className="max-w-[560px] font-display text-[46px] leading-[1.04]">{t.sideTitle}</p>
          <p className="mt-5 max-w-[440px] text-[15px] leading-7 text-muted-dark">{t.sideBody}</p>
        </aside>
      </div>
    </div>
  );
}
