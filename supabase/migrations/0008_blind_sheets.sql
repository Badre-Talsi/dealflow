-- =============================================================================
-- LACRION — Migration 0008: blind sheets
-- One sheet per asset: a text without identifying data that an administrator must
-- approve before it can be downloaded. The database enforces the approval: any
-- change to the text sends the sheet back to draft, whoever makes it.
-- Idempotent: safe to run more than once.
-- =============================================================================

create table if not exists public.blind_sheets (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references public.organizations(id) on delete cascade,
  asset_id    uuid not null unique,
  -- Random, so the document never carries the internal reference of the asset.
  code        text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  lang        text not null default 'es' check (lang in ('es','en')),
  summary     text not null default '' check (length(summary) <= 900),
  highlights  text[] not null default '{}' check (cardinality(highlights) <= 6 and length(array_to_string(highlights, '')) <= 900),
  contact     text not null default '' check (length(contact) <= 160),
  status      text not null default 'draft' check (status in ('draft','approved')),
  facts       jsonb,                      -- the banded figures exactly as they were approved
  approved_by uuid references auth.users(id) on delete set null,
  approved_at timestamptz,
  created_by  uuid references auth.users(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  foreign key (asset_id, org_id) references public.assets(id, org_id) on delete cascade
);
create index if not exists blind_sheets_org_idx on public.blind_sheets(org_id);

create or replace function app.guard_blind_sheet() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  changed boolean := tg_op = 'INSERT' or (new.lang, new.summary, new.highlights, new.contact) is distinct from (old.lang, old.summary, old.highlights, old.contact);
begin
  if auth.uid() is null then return new; end if;   -- maintenance outside the application
  if tg_op = 'INSERT' then
    new.created_by := auth.uid(); new.created_at := now();
  end if;
  if new.status = 'approved' and (tg_op = 'INSERT' or not changed) then
    if tg_op = 'UPDATE' and old.status = 'approved' and new.facts is not distinct from old.facts then
      new.approved_by := old.approved_by; new.approved_at := old.approved_at;
      return new;
    end if;
    if not app.is_admin(new.org_id) then
      raise exception 'Only organization admins can approve a blind sheet' using errcode = '42501';
    end if;
    if new.facts is null then
      raise exception 'A sheet is approved together with its figures' using errcode = '23514';
    end if;
    new.approved_by := auth.uid(); new.approved_at := now();
  else
    new.status := 'draft'; new.facts := null; new.approved_by := null; new.approved_at := null;
  end if;
  return new;
end $$;

drop trigger if exists blind_sheets_guard on public.blind_sheets;
create trigger blind_sheets_guard before insert or update on public.blind_sheets
  for each row execute function app.guard_blind_sheet();
drop trigger if exists blind_sheets_touch on public.blind_sheets;
create trigger blind_sheets_touch before update on public.blind_sheets
  for each row execute function app.touch_updated_at();
drop trigger if exists blind_sheets_audit on public.blind_sheets;
create trigger blind_sheets_audit after insert or update or delete on public.blind_sheets
  for each row execute function app.audit();

alter table public.blind_sheets enable row level security;
drop policy if exists blind_sheets_sel on public.blind_sheets;
drop policy if exists blind_sheets_ins on public.blind_sheets;
drop policy if exists blind_sheets_upd on public.blind_sheets;
drop policy if exists blind_sheets_del on public.blind_sheets;
create policy blind_sheets_sel on public.blind_sheets for select to authenticated using (app.is_member(org_id));
create policy blind_sheets_ins on public.blind_sheets for insert to authenticated with check (app.can_write(org_id));
create policy blind_sheets_upd on public.blind_sheets for update to authenticated using (app.can_write(org_id)) with check (app.can_write(org_id));
create policy blind_sheets_del on public.blind_sheets for delete to authenticated using (app.is_admin(org_id));

revoke all on public.blind_sheets from anon, authenticated;
grant select, delete on public.blind_sheets to authenticated;
grant insert (org_id, asset_id, lang, summary, highlights, contact, status, facts) on public.blind_sheets to authenticated;
grant update (lang, summary, highlights, contact, status, facts) on public.blind_sheets to authenticated;
grant execute on function app.guard_blind_sheet() to authenticated;

notify pgrst, 'reload schema';
