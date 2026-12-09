import Link from "next/link";
import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getAppDictionary } from "@/i18n/app";
import { Logo } from "@/components/marketing/Logo";

export default async function AuthLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getAppDictionary(lang).auth;
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.05fr]">
      <div className="flex flex-col px-6 py-6 sm:px-12">
        <Link href={`/${lang}`} className="w-fit" aria-label="Dealflow"><Logo /></Link>
        <div className="mx-auto flex w-full max-w-[380px] flex-1 flex-col justify-center py-12">{children}</div>
      </div>
      <aside className="relative hidden overflow-hidden bg-ink-950 text-paper lg:block">
        <div className="ledger-grid absolute inset-0" />
        <div className="relative flex h-full flex-col justify-end p-14">
          <div className="mb-10 space-y-3" aria-hidden="true">
            {[88, 64, 76, 40].map((w, i) => (
              <div key={i} className={`h-3 rounded-sm ${i === 1 ? "bg-brass" : "bg-paper/10"}`} style={{ width: `${w}%` }} />
            ))}
          </div>
          <p className="font-display text-[44px] leading-[1.05]">{t.sideTitle}</p>
          <p className="mt-5 max-w-[440px] text-[15px] leading-7 text-muted-dark">{t.sideBody}</p>
        </div>
      </aside>
    </div>
  );
}
