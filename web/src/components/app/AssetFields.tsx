import type { ModuleDictionary } from "@/i18n/modules";
import { COUNTRY_OPTIONS } from "@/i18n/modules";
import { ASSET_STATUS, CATEGORIES, CURRENCIES, STRATEGIES } from "@/lib/forms";
import { Card, Field, Input, Select } from "@/components/ui/primitives";

export type AssetRow = {
  id?: string; reference?: string; name?: string; category?: string; property_type?: string | null; status?: string;
  country_code?: string; region?: string | null; city?: string | null; units?: number | null; surface_sqm?: number | null;
  currency?: string; strategies?: string[] | null; asking_price?: number | null; yield_pct?: number | null; occupancy_pct?: number | null; internal_notes?: string | null;
};
export type ConfidentialRow = { exact_address?: string | null; owner_name?: string | null; seller_name?: string | null } | null;

const Section = ({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) => (
  <Card className="p-6">
    <h2 className="text-[15px] font-medium">{title}</h2>
    {hint && <p className="mt-1 text-[12.5px] text-muted">{hint}</p>}
    <div className="mt-5 grid gap-4 sm:grid-cols-2">{children}</div>
  </Card>
);

export function AssetFields({ t, a = {}, conf, showConfidential }: { t: ModuleDictionary; a?: AssetRow; conf: ConfidentialRow; showConfidential: boolean }) {
  const f = t.assets.f;
  const v = (x: number | null | undefined) => (x === null || x === undefined ? "" : String(x));
  return (
    <>
      <Section title={t.assets.sections.general}>
        <Field label={`${f.reference} *`}><Input name="reference" required maxLength={40} defaultValue={a.reference} placeholder="H-2026-001" /></Field>
        <Field label={`${f.name} *`}><Input name="name" required maxLength={160} defaultValue={a.name} /></Field>
        <Field label={f.category}>
          <Select name="category" defaultValue={a.category ?? "hotel"}>{CATEGORIES.map((c) => <option key={c} value={c}>{t.categories[c]}</option>)}</Select>
        </Field>
        <Field label={f.status}>
          <Select name="status" defaultValue={a.status ?? "draft"}>{ASSET_STATUS.map((s) => <option key={s} value={s}>{t.assetStatus[s]}</option>)}</Select>
        </Field>
        <Field label={f.property_type}><Input name="property_type" maxLength={80} defaultValue={a.property_type ?? ""} placeholder="4★ urbano, nave logística…" /></Field>
        <Field label={f.units}><Input name="units" type="number" min={0} step={1} defaultValue={v(a.units)} /></Field>
        <fieldset className="sm:col-span-2">
          <legend className="mb-1 text-[12.5px] font-medium text-ink-800">{f.strategies}</legend>
          <p className="mb-2 text-[12px] text-muted">{f.strategiesHint}</p>
          <div className="flex flex-wrap gap-1.5">
            {STRATEGIES.map((s) => (
              <label key={s} className="relative cursor-pointer">
                <input type="checkbox" name="strategies" value={s} defaultChecked={(a.strategies ?? []).includes(s)} className="peer sr-only" />
                <span className="inline-block rounded-full border border-line bg-white px-2.5 py-1 text-[12.5px] transition peer-checked:border-ink-900 peer-checked:bg-ink-900 peer-checked:text-paper peer-focus-visible:ring-2 peer-focus-visible:ring-ink-600/30">{t.strategies[s]}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </Section>
      <Section title={t.assets.sections.location}>
        <Field label={f.country}>
          <Select name="country_code" defaultValue={a.country_code ?? "ES"}>{COUNTRY_OPTIONS.map(([c, n]) => <option key={c} value={c}>{n}</option>)}</Select>
        </Field>
        <Field label={f.region}><Input name="region" maxLength={80} defaultValue={a.region ?? ""} /></Field>
        <Field label={f.city}><Input name="city" maxLength={80} defaultValue={a.city ?? ""} /></Field>
        <Field label={f.surface}><Input name="surface_sqm" type="number" min={0} step="any" defaultValue={v(a.surface_sqm)} /></Field>
      </Section>
      <Section title={t.assets.sections.financial}>
        <Field label={f.asking_price}><Input name="asking_price" type="number" min={0} step="any" defaultValue={v(a.asking_price)} placeholder="24000000" /></Field>
        <Field label={f.currency}>
          <Select name="currency" defaultValue={a.currency ?? "EUR"}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</Select>
        </Field>
        <Field label={f.yield}><Input name="yield_pct" type="number" step="any" defaultValue={v(a.yield_pct)} /></Field>
        <Field label={f.occupancy}><Input name="occupancy_pct" type="number" min={0} max={100} step="any" defaultValue={v(a.occupancy_pct)} /></Field>
      </Section>
      {showConfidential && (
        <Section title={`🔒 ${t.assets.sections.confidential}`} hint={t.assets.confidentialHint}>
          <input type="hidden" name="has_confidential" value="1" />
          <Field label={f.owner_name}><Input name="owner_name" maxLength={160} defaultValue={conf?.owner_name ?? ""} /></Field>
          <Field label={f.seller_name}><Input name="seller_name" maxLength={160} defaultValue={conf?.seller_name ?? ""} /></Field>
          <div className="sm:col-span-2"><Field label={f.exact_address}><Input name="exact_address" maxLength={300} defaultValue={conf?.exact_address ?? ""} /></Field></div>
        </Section>
      )}
      <Card className="p-6">
        <Field label={t.assets.sections.notes}>
          <textarea name="internal_notes" rows={4} maxLength={4000} defaultValue={a.internal_notes ?? ""} className="w-full rounded-md border border-line bg-white px-3 py-2 text-[14px] outline-none focus:border-ink-600 focus:ring-2 focus:ring-ink-600/15" />
        </Field>
      </Card>
    </>
  );
}
