import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { hasLocale, type Locale } from "@/i18n/config";
import { getAppDictionary } from "@/i18n/app";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { LogoMark } from "@/components/marketing/Logo";
import { appRoot } from "@/lib/app-font";
import { AcceptInvite } from "@/components/app/AcceptInvite";
import { buttonClass, Skeleton } from "@/components/ui/primitives";
import { acceptInvitation } from "../../app/actions";

async function InviteAction({ lang, token }: { lang: Locale; token: string }) {
  const t = getAppDictionary(lang).invite;
  let email: string | null = null;
  if (isSupabaseConfigured()) {
    const { data } = await (await createClient()).auth.getClaims();
    email = (data?.claims?.email as string | undefined) ?? null;
  }
  const next = encodeURIComponent(`/${lang}/invite/${token}`);
  if (!email) {
    return (
      <div className="flex gap-3">
        <Link href={`/${lang}/login?next=${next}`} className={buttonClass("primary", "flex-1")}>{t.login}</Link>
        <Link href={`/${lang}/signup?next=${next}`} className={buttonClass("secondary", "flex-1")}>{t.signup}</Link>
      </div>
    );
  }
  return (
    <div className="grid gap-3">
      <p className="text-[13px] text-muted">{email}</p>
      <AcceptInvite label={t.accept} invalid={t.invalid} action={acceptInvitation.bind(null, lang, token)} />
    </div>
  );
}

// Per-request page (token in the URL, session-dependent): no static shell to prerender.
export const instant = false;

export default async function Page({ params }: PageProps<"/[lang]/invite/[token]">) {
  const { lang, token } = await params;
  if (!hasLocale(lang) || !/^[a-f0-9]{64}$/.test(token)) notFound();
  const t = getAppDictionary(lang).invite;
  return (
    <div className={`${appRoot} min-h-screen px-4 py-4 sm:px-8`}>
      <span className="flex items-center gap-2 text-[18px] font-semibold"><LogoMark className="h-7 w-7" />Lacrion</span>
      <div className="mx-auto mt-10 max-w-[440px] rounded-md border border-line bg-white p-5">
        <h1>{t.title}</h1>
        <p className="mb-5 text-[13px] text-muted">{t.sub}</p>
        <Suspense fallback={<Skeleton className="h-11 w-full" />}><InviteAction lang={lang} token={token} /></Suspense>
      </div>
    </div>
  );
}
