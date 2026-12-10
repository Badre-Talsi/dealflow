import type { ModuleDictionary } from "@/i18n/modules";
import { COUNTRY_OPTIONS } from "@/i18n/modules";
import { INVESTOR_TYPES, RELATIONSHIP } from "@/lib/forms";
import { Card, Field, Input, Select } from "@/components/ui/primitives";

export type InvestorRow = {
  name?: string; company?: string | null; investor_type?: string | null; country_code?: string | null; website?: string | null;
  contact_person?: string | null; email?: string | null; phone_e164?: string | null; relationship_status?: string;
  source?: string | null; next_follow_up_at?: string | null; internal_notes?: string | null;
};

export function InvestorFields({ t, i = {} }: { t: ModuleDictionary; i?: InvestorRow }) {
  const f = t.investors.f;
  return (
    <>
      <Card className="grid gap-4 p-6 sm:grid-cols-2">
        <Field label={`${f.name} *`}><Input name="name" required maxLength={160} defaultValue={i.name} /></Field>
        <Field label={f.company}><Input name="company" maxLength={160} defaultValue={i.company ?? ""} /></Field>
        <Field label={f.type}><Select name="investor_type" defaultValue={i.investor_type ?? "family_office"}>{INVESTOR_TYPES.map((x) => <option key={x} value={x}>{t.investorType[x]}</option>)}</Select></Field>
        <Field label={f.country}><Select name="country_code" defaultValue={i.country_code ?? "ES"}>{COUNTRY_OPTIONS.map(([c, n]) => <option key={c} value={c}>{n}</option>)}</Select></Field>
        <Field label={f.contact}><Input name="contact_person" maxLength={160} defaultValue={i.contact_person ?? ""} /></Field>
        <Field label={f.email}><Input name="email" type="email" maxLength={320} defaultValue={i.email ?? ""} /></Field>
        <Field label={f.phone}><Input name="phone_e164" type="tel" maxLength={20} defaultValue={i.phone_e164 ?? ""} placeholder="+34600000000" /></Field>
        <Field label={f.website}><Input name="website" maxLength={200} defaultValue={i.website ?? ""} /></Field>
        <Field label={f.relationship}><Select name="relationship_status" defaultValue={i.relationship_status ?? "prospect"}>{RELATIONSHIP.map((x) => <option key={x} value={x}>{t.relationship[x]}</option>)}</Select></Field>
        <Field label={f.followup}><Input name="next_follow_up_at" type="date" defaultValue={i.next_follow_up_at?.slice(0, 10) ?? ""} /></Field>
        <div className="sm:col-span-2"><Field label={f.source}><Input name="source" maxLength={160} defaultValue={i.source ?? ""} placeholder="SIMA 2026, LinkedIn, referido…" /></Field></div>
        <div className="sm:col-span-2"><Field label={f.notes}>
          <textarea name="internal_notes" rows={3} maxLength={4000} defaultValue={i.internal_notes ?? ""} className="w-full rounded-md border border-line bg-white px-3 py-2 text-[14px] outline-none focus:border-ink-600" />
        </Field></div>
      </Card>
      <p className="text-[12px] text-muted">{t.investors.gdpr}</p>
    </>
  );
}
