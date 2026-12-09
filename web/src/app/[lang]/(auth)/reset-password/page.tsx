import { Suspense } from "react";
import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getAppDictionary } from "@/i18n/app";
import { AuthForm } from "@/components/app/AuthForm";
import { Skeleton } from "@/components/ui/primitives";
import { requestPasswordReset } from "../actions";

export default async function Page({ params }: PageProps<"/[lang]/reset-password">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getAppDictionary(lang).auth;
  return (
    <Suspense fallback={<Skeleton className="h-80 w-full" />}>
      <AuthForm mode="reset" lang={lang} t={t} action={requestPasswordReset.bind(null, lang)} />
    </Suspense>
  );
}
