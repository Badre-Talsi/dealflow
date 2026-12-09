import { Suspense } from "react";
import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getAppDictionary } from "@/i18n/app";
import { AuthForm } from "@/components/app/AuthForm";
import { Skeleton } from "@/components/ui/primitives";
import { signIn } from "../actions";

export default async function Page({ params }: PageProps<"/[lang]/login">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getAppDictionary(lang).auth;
  return (
    <Suspense fallback={<Skeleton className="h-80 w-full" />}>
      <AuthForm mode="login" lang={lang} t={t} action={signIn.bind(null, lang)} />
    </Suspense>
  );
}
