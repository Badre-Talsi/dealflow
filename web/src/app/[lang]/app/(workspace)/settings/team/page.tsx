import { Suspense } from "react";
import { notFound } from "next/navigation";
import { hasLocale, type Locale } from "@/i18n/config";
import { getAppDictionary } from "@/i18n/app";
import { requireOrg } from "@/lib/session";
import { Badge, Button, Panel, Select, Skeleton } from "@/components/ui/primitives";
import { PageHeader } from "@/components/app/PageHeader";
import { InviteForm } from "@/components/app/InviteForm";
import { changeRole, inviteMember, removeMember, revokeInvitation } from "../../../actions";

type Member = { user_id: string; role: string; created_at: string };
type Profile = { id: string; full_name: string | null; email: string | null };
type Invitation = { id: string; email: string; role: string; expires_at: string };

async function Team({ lang }: { lang: Locale }) {
  const t = getAppDictionary(lang);
  const { supabase, org, userId, isAdmin } = await requireOrg(lang);
  const isOwner = org.role === "owner";

  const { data: members } = await supabase.from("memberships").select("user_id, role, created_at").eq("org_id", org.id).order("created_at");
  const ids = (members ?? []).map((m: Member) => m.user_id);
  const { data: profiles } = ids.length ? await supabase.from("profiles").select("id, full_name, email").in("id", ids) : { data: [] };
  const byId = new Map((profiles ?? []).map((p: Profile) => [p.id, p]));
  const { data: invites } = isAdmin
    ? await supabase.from("invitations").select("id, email, role, expires_at").eq("org_id", org.id).is("accepted_at", null).is("revoked_at", null).gt("expires_at", new Date().toISOString()).order("created_at")
    : { data: [] };
  const fmt = new Intl.DateTimeFormat(lang, { day: "numeric", month: "short", timeZone: "Europe/Madrid" });

  return (
    <div className="grid gap-4">
      {isAdmin ? (
        <Panel title={t.team.invite}><div className="p-3">
          <InviteForm t={t.team} generic={t.common.error} action={inviteMember.bind(null, lang, org.id, org.name)} />
        </div></Panel>
      ) : (
        <p className="text-[13px] text-muted">{t.team.adminOnly}</p>
      )}

      <Panel title={<>{t.team.members} <span className="font-normal text-muted">{members?.length ?? 0}</span></>}>
        <ul>
          {(members ?? []).map((m: Member) => {
            const p = byId.get(m.user_id);
            const self = m.user_id === userId;
            const canEdit = isAdmin && !self && (m.role !== "owner" || isOwner);
            return (
              <li key={m.user_id} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-line px-3 py-2 last:border-0">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] font-medium">{p?.full_name ?? p?.email ?? "—"} {self && <span className="text-muted">({t.team.you})</span>}</div>
                  <div className="truncate text-[12px] text-muted">{p?.email}</div>
                </div>
                {canEdit ? (
                  <form action={changeRole} className="flex items-center gap-2">
                    <input type="hidden" name="org_id" value={org.id} /><input type="hidden" name="user_id" value={m.user_id} />
                    <Select name="role" defaultValue={m.role} className="w-auto">
                      {(isOwner ? ["owner", "admin", "member", "viewer"] : ["admin", "member", "viewer"]).map((r) => <option key={r} value={r}>{t.team.roles[r]}</option>)}
                    </Select>
                    <Button variant="secondary">{t.common.save}</Button>
                  </form>
                ) : (
                  <Badge>{t.team.roles[m.role]}</Badge>
                )}
                {canEdit && (
                  <form action={removeMember}>
                    <input type="hidden" name="org_id" value={org.id} /><input type="hidden" name="user_id" value={m.user_id} />
                    <button className="text-[12px] text-danger hover:underline">{t.team.remove}</button>
                  </form>
                )}
              </li>
            );
          })}
        </ul>
      </Panel>

      {isAdmin && (
        <Panel title={t.team.invitations}>
          {(invites ?? []).length === 0 ? (
            <p className="px-3 py-2.5 text-[13px] text-muted">{t.team.none}</p>
          ) : (
            <ul>
              {(invites ?? []).map((i: Invitation) => (
                <li key={i.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-line px-3 py-2 last:border-0 text-[13px]">
                  <span className="flex-1">{i.email}</span>
                  <Badge>{t.team.roles[i.role]}</Badge>
                  <span className="text-[12px] text-muted">{t.team.expires} {fmt.format(new Date(i.expires_at))}</span>
                  <form action={revokeInvitation}><input type="hidden" name="id" value={i.id} /><button className="text-[12px] text-danger hover:underline">{t.team.revoke}</button></form>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      )}
    </div>
  );
}

export default async function Page({ params }: PageProps<"/[lang]/app/settings/team">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getAppDictionary(lang).team;
  return (
    <div>
      <PageHeader title={t.title} sub={t.sub} />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}><Team lang={lang} /></Suspense>
    </div>
  );
}
