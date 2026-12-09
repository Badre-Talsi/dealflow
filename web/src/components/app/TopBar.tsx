import { requireOrg } from "@/lib/session";
import { getAppDictionary } from "@/i18n/app";
import type { Locale } from "@/i18n/config";
import { signOut } from "@/app/[lang]/(auth)/actions";
import { switchOrganization } from "@/app/[lang]/app/actions";

/** Per-request header: organization switcher and user menu. Rendered inside <Suspense>. */
export async function TopBar({ lang }: { lang: Locale }) {
  const t = getAppDictionary(lang);
  const { org, orgs, email } = await requireOrg(lang);
  return (
    <div className="flex w-full items-center justify-between gap-4">
      {orgs.length > 1 ? (
        <form action={switchOrganization.bind(null, lang)} className="flex items-center gap-2">
          <select name="org_id" defaultValue={org.id} className="rounded-md border border-line bg-white px-2 py-1.5 text-[13px]">
            {orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
          <button className="text-[12px] text-muted underline">OK</button>
        </form>
      ) : (
        <div className="text-[14px] font-medium">{org.name}</div>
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
