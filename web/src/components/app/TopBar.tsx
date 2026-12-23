import { requireOrg } from "@/lib/session";
import { getAppDictionary } from "@/i18n/app";
import type { Locale } from "@/i18n/config";
import { signOut } from "@/app/[lang]/(auth)/actions";
import { switchOrganization } from "@/app/[lang]/app/actions";
import { OrgSwitcher } from "@/components/app/OrgSwitcher";

/** Per-request header: organization switcher and user menu. Rendered inside <Suspense>. */
export async function TopBar({ lang }: { lang: Locale }) {
  const t = getAppDictionary(lang);
  const { org, orgs, email } = await requireOrg(lang);
  return (
    <div className="flex w-full items-center justify-between gap-4">
      {orgs.length > 1 ? (
        <OrgSwitcher action={switchOrganization.bind(null, lang)} current={org.id} orgs={orgs.map((o) => ({ id: o.id, name: o.name }))} label={t.nav.settings} />
      ) : (
        <div className="truncate text-[13px] font-medium">{org.name}</div>
      )}
      <div className="flex items-center gap-3 text-[12px]">
        <span className="hidden text-muted sm:inline">{email}</span>
        <form action={signOut.bind(null, lang)}>
          <button className="whitespace-nowrap rounded-md py-1 font-medium text-ink-900 hover:underline">{t.nav.signOut}</button>
        </form>
      </div>
    </div>
  );
}
