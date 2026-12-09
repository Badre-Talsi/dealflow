import { Suspense } from "react";
import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getAppDictionary } from "@/i18n/app";
import { AuthForm } from "@/components/app/AuthForm";
import { Skeleton } from "@/components/ui/primitives";
import { updatePassword } from "../actions";

export default async function Page({ params }: PageProps<"/[lang]/update-password">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getAppDictionary(lang).auth;
  return (
    <Suspense fallback={<Skeleton className="h-80 w-full" />}>
      <AuthForm mode="update" lang={lang} t={t} action={updatePassword.bind(null, lang)} />
    </Suspense>
  );
}
