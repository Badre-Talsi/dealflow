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
        <div className="flex items-center gap-2 text-[14px] font-medium"><span className="grid h-6 w-6 place-items-center rounded bg-ink-900 font-display text-[13px] text-brass" aria-hidden="true">{org.name.charAt(0).toUpperCase()}</span>{org.name}</div>
      )}
      <div className="flex items-center gap-3 text-[13px]">
        <span className="hidden text-muted sm:inline">{email}</span>
        <form action={signOut.bind(null, lang)}>
          <button className="rounded-md border border-line px-2.5 py-1.5 text-[12.5px] text-ink-800 transition hover:border-ink-600">{t.nav.signOut}</button>
        </form>
      </div>
    </div>
  );
}
