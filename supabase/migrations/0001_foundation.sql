-- =============================================================================
-- DEALFLOW — Migration 0001: multi-tenant foundation
-- Target: Supabase (PostgreSQL 15+). Relies on Supabase's `auth` schema
-- (auth.users, auth.uid()) and the `authenticated` / `service_role` roles.
--
-- Security model (summary — see docs/00-foundation.md §7):
--   * Every business row carries org_id. RLS is ON for every table.
--   * Access is derived from `memberships` through SECURITY DEFINER helpers.
--   * Child rows use composite FKs (id, org_id) so a row can never point at
--     another tenant's asset/investor/deal, even through a buggy API call.
--   * Seller/owner identity and exact location live in `asset_confidential`,
--     readable only by owners/admins or users assigned to the asset.
--   * Billing tables are written only by the server (service_role / Stripe
--     webhook). Clients can read them, never modify them.
--   * Audit log is append-only and written by triggers.
--   * External investors NEVER get database sessions: deal-room access is
--     served by the backend after validating `deal_room_access` grants.
-- =============================================================================

-- Supabase keeps extensions in the `extensions` schema (not `public`).
create schema if not exists extensions;
create extension if not exists citext with schema extensions;

create schema if not exists app;          -- internal helpers (not exposed via API)

-- -----------------------------------------------------------------------------
-- Enums
-- -----------------------------------------------------------------------------
create type public.org_role          as enum ('owner','admin','member','viewer');
create type public.asset_category    as enum ('hotel','resort','commercial','office','residential_portfolio',
                                              'industrial','land','development','mixed_use','other');
create type public.asset_status      as enum ('draft','active','on_hold','under_offer','sold','withdrawn');
create type public.mandate_type      as enum ('sell_side','buy_side','advisory','introduction','other');
create type public.exclusivity       as enum ('exclusive','non_exclusive','co_exclusive','unknown');
create type public.signature_status  as enum ('not_signed','pending','signed','expired','cancelled');
-- IMPORTANT: a mandate record is NOT proof of legal authority.
create type public.mandate_verification as enum (
  'unverified',            -- registered by a user, no supporting document
  'document_attached',     -- a document is attached, nobody has reviewed it
  'reviewed_internally',   -- an admin of the org reviewed the document
  'legal_review_confirmed' -- the org records that counsel reviewed it (self-declared)
);
create type public.relationship_status as enum ('prospect','contacted','engaged','active','dormant','do_not_contact');
create type public.criteria_source   as enum ('stated_by_investor','inferred_by_user','imported','public_source');
create type public.disclosure_level  as enum ('L1_public_teaser','L2_qualified','L3_nda','L4_due_diligence');
create type public.nda_status        as enum ('not_requested','requested','sent','signed','declined','expired');
create type public.ai_output_status  as enum ('draft','pending_approval','approved','rejected','archived');
create type public.subscription_status as enum ('trialing','active','past_due','canceled','incomplete','unpaid','paused');
create type public.plan_code         as enum ('starter','professional','agency','enterprise');
create type public.task_status       as enum ('open','in_progress','done','cancelled');

-- -----------------------------------------------------------------------------
-- Generic helpers
-- -----------------------------------------------------------------------------
create or replace function app.touch_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at := now(); return new; end $$;

-- -----------------------------------------------------------------------------
-- Plans (reference data; public read)
-- -----------------------------------------------------------------------------
create table public.plans (
  code              public.plan_code primary key,
  name              text not null,
  monthly_price_eur integer,            -- cents; null = custom
  annual_price_eur  integer,            -- cents per year; null = custom
  max_users         integer,            -- null = unlimited
  max_assets        integer,
  max_investors     integer,
  max_deal_rooms    integer,
  ai_credits_month  integer
);

-- Hypotheses — to be validated with pilots (see docs §11). Prices in cents.
insert into public.plans values
 ('starter',      'Starter',       7900,  79000,  1,   15,   300,   2,   30),
 ('professional', 'Professional', 19900, 199000,  3,   75,  2000,  10,  150),
 ('agency',       'Agency',       44900, 449000, 10,  300, 10000,  50,  600),
 ('enterprise',   'Enterprise',    null,   null, null, null, null, null, null);

-- -----------------------------------------------------------------------------
-- Organizations, profiles, memberships
-- -----------------------------------------------------------------------------
create table public.organizations (
  id               uuid primary key default gen_random_uuid(),
  name             text not null check (length(name) between 2 and 120),
  slug             extensions.citext unique not null check (slug ~ '^[a-z0-9][a-z0-9-]{1,62}$'),
  country_code     char(2) not null default 'ES',
  default_currency char(3) not null default 'EUR',
  default_locale   text    not null default 'es',
  timezone         text    not null default 'Europe/Madrid',
  data_retention_days integer check (data_retention_days is null or data_retention_days >= 30),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text,
  locale      text not null default 'es',
  timezone    text not null default 'Europe/Madrid',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.memberships (
  org_id     uuid not null references public.organizations(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  role       public.org_role not null default 'member',
  created_at timestamptz not null default now(),
  primary key (org_id, user_id)
);
create index memberships_user_idx on public.memberships(user_id);

-- Access helpers. SECURITY DEFINER avoids RLS recursion on memberships.
create or replace function app.is_member(p_org uuid) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from public.memberships m
                 where m.org_id = p_org and m.user_id = auth.uid());
$$;

create or replace function app.has_role(p_org uuid, p_roles public.org_role[]) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from public.memberships m
                 where m.org_id = p_org and m.user_id = auth.uid() and m.role = any(p_roles));
$$;

create or replace function app.can_write(p_org uuid) returns boolean
language sql stable as $$ select app.has_role(p_org, array['owner','admin','member']::public.org_role[]) $$;

create or replace function app.is_admin(p_org uuid) returns boolean
language sql stable as $$ select app.has_role(p_org, array['owner','admin']::public.org_role[]) $$;

-- -----------------------------------------------------------------------------
-- Billing (written only by backend/service_role)
-- -----------------------------------------------------------------------------
create table public.subscriptions (
  org_id                 uuid primary key references public.organizations(id) on delete cascade,
  plan                   public.plan_code not null default 'professional',
  status                 public.subscription_status not null default 'trialing',
  billing_interval       text check (billing_interval in ('month','year')),
  stripe_customer_id     text unique,
  stripe_subscription_id text unique,
  trial_ends_at          timestamptz,
  current_period_end     timestamptz,
  cancel_at_period_end   boolean not null default false,
  updated_at             timestamptz not null default now()
);

create table public.usage_records (
  id         bigint generated always as identity primary key,
  org_id     uuid not null references public.organizations(id) on delete cascade,
  metric     text not null check (metric in ('ai_credit','document_storage_mb','deal_room_view')),
  quantity   integer not null check (quantity > 0),
  period     date not null default date_trunc('month', now())::date,
  created_at timestamptz not null default now()
);
create index usage_records_org_period_idx on public.usage_records(org_id, period, metric);

-- -----------------------------------------------------------------------------
-- Assets
-- -----------------------------------------------------------------------------
create table public.assets (
  id               uuid primary key default gen_random_uuid(),
  org_id           uuid not null references public.organizations(id) on delete cascade,
  reference        text not null,
  name             text not null,
  category         public.asset_category not null,
  property_type    text,
  country_code     char(2) not null,
  region           text,
  city             text,
  units            integer check (units is null or units >= 0),   -- rooms / keys / units
  surface_sqm      numeric(12,2) check (surface_sqm is null or surface_sqm >= 0),
  currency         char(3) not null default 'EUR',
  asking_price     numeric(16,2) check (asking_price is null or asking_price >= 0),
  estimated_value  numeric(16,2),
  value_source     text check (value_source in ('seller','broker_estimate','appraisal','ai_estimate')),
  yield_pct        numeric(6,3),
  operating_status text,
  occupancy_pct    numeric(5,2) check (occupancy_pct is null or occupancy_pct between 0 and 100),
  financials       jsonb not null default '{}'::jsonb,   -- {year: {revenue, ebitda, noi, adr, revpar}, source}
  custom_fields    jsonb not null default '{}'::jsonb,
  status           public.asset_status not null default 'draft',
  internal_notes   text,
  created_by       uuid references auth.users(id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (org_id, reference),
  unique (id, org_id)
);
create index assets_org_status_idx on public.assets(org_id, status);
create index assets_org_category_country_idx on public.assets(org_id, category, country_code);

-- Highly sensitive: identity + exact location. Separate table = separate policy.
create table public.asset_confidential (
  asset_id        uuid primary key,
  org_id          uuid not null,
  exact_address   text,
  postal_code     text,
  latitude        numeric(9,6),
  longitude       numeric(9,6),
  owner_name      text,
  owner_company   text,
  seller_name     text,
  seller_contact  jsonb not null default '{}'::jsonb,
  notes           text,
  updated_at      timestamptz not null default now(),
  foreign key (asset_id, org_id) references public.assets(id, org_id) on delete cascade
);

create table public.asset_assignments (
  asset_id uuid not null,
  org_id   uuid not null,
  user_id  uuid not null references auth.users(id) on delete cascade,
  primary key (asset_id, user_id),
  foreign key (asset_id, org_id) references public.assets(id, org_id) on delete cascade
);

create or replace function app.can_see_confidential(p_org uuid, p_asset uuid) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select app.is_admin(p_org) or exists (
    select 1 from public.asset_assignments a
    where a.asset_id = p_asset and a.org_id = p_org and a.user_id = auth.uid()
  );
$$;

-- Custom field definitions per org and category
create table public.custom_field_defs (
  id        uuid primary key default gen_random_uuid(),
  org_id    uuid not null references public.organizations(id) on delete cascade,
  category  public.asset_category,          -- null = all categories
  key       text not null check (key ~ '^[a-z][a-z0-9_]{0,40}$'),
  label     jsonb not null,                 -- {"en": "...", "es": "..."}
  field_type text not null check (field_type in ('text','number','money','percent','date','boolean','select')),
  options   jsonb,
  unique (org_id, category, key)
);

-- -----------------------------------------------------------------------------
-- Mandates
-- -----------------------------------------------------------------------------
create table public.mandates (
  id                  uuid primary key default gen_random_uuid(),
  org_id              uuid not null references public.organizations(id) on delete cascade,
  asset_id            uuid not null,
  reference           text not null,
  client_name         text not null,
  intermediary_name   text not null,
  mandate_type        public.mandate_type not null default 'sell_side',
  exclusivity         public.exclusivity not null default 'unknown',
  start_date          date,
  end_date            date,
  commission          jsonb not null default '{}'::jsonb,   -- {type:'pct'|'fixed', value, notes}
  geographic_scope    text[] not null default '{}',
  scope_description   text,
  signature_status    public.signature_status not null default 'not_signed',
  verification        public.mandate_verification not null default 'unverified',
  verified_by         uuid references auth.users(id) on delete set null,
  verified_at         timestamptz,
  auto_renewal        boolean not null default false,
  renewal_notes       text,
  internal_notes      text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  unique (org_id, reference),
  unique (id, org_id),
  check (end_date is null or start_date is null or end_date >= start_date),
  check (verification in ('unverified','document_attached') or (verified_by is not null and verified_at is not null)),
  foreign key (asset_id, org_id) references public.assets(id, org_id) on delete cascade
);
create index mandates_org_end_idx on public.mandates(org_id, end_date);

-- Only admins can raise verification above 'document_attached'.
create or replace function app.guard_mandate_verification() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.verification in ('reviewed_internally','legal_review_confirmed')
     and (tg_op = 'INSERT' or new.verification is distinct from old.verification) then
    if auth.uid() is not null and not app.is_admin(new.org_id) then
      raise exception 'Only organization admins can mark a mandate as reviewed' using errcode = '42501';
    end if;
    new.verified_by := coalesce(auth.uid(), new.verified_by);
    new.verified_at := now();
  end if;
  return new;
end $$;
create trigger mandates_verification_guard before insert or update on public.mandates
  for each row execute function app.guard_mandate_verification();

create view public.mandate_alerts with (security_invoker = true) as
  select m.id, m.org_id, m.asset_id, m.reference, m.end_date,
         case when m.end_date is null then 'no_end_date'
              when m.end_date < current_date then 'expired'
              when m.end_date <= current_date + 30 then 'expiring_30d'
              when m.end_date <= current_date + 60 then 'expiring_60d'
              else 'ok' end as alert,
         m.verification, m.signature_status
  from public.mandates m;

-- -----------------------------------------------------------------------------
-- Investors (personal data → GDPR fields)
-- -----------------------------------------------------------------------------
create table public.investors (
  id                  uuid primary key default gen_random_uuid(),
  org_id              uuid not null references public.organizations(id) on delete cascade,
  name                text not null,
  company             text,
  investor_type       text,           -- family_office, private_equity, reit, hotel_operator, hnwi, fund...
  country_code        char(2),
  website             text,
  contact_person      text,
  email               extensions.citext,
  phone_e164          text check (phone_e164 is null or phone_e164 ~ '^\+[1-9][0-9]{6,14}$'),
  relationship_status public.relationship_status not null default 'prospect',
  source              text,
  lawful_basis        text not null default 'legitimate_interest'
                      check (lawful_basis in ('legitimate_interest','consent','contract')),
  last_interaction_at timestamptz,
  next_follow_up_at   timestamptz,
  internal_notes      text,
  created_by          uuid references auth.users(id) on delete set null,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  unique (id, org_id)
);
create index investors_org_status_idx on public.investors(org_id, relationship_status);
create index investors_org_followup_idx on public.investors(org_id, next_follow_up_at);
create unique index investors_org_email_uidx on public.investors(org_id, email) where email is not null;

create table public.investor_criteria (
  id              uuid primary key default gen_random_uuid(),
  org_id          uuid not null,
  investor_id     uuid not null,
  categories      public.asset_category[] not null default '{}',
  countries       char(2)[] not null default '{}',
  regions         text[] not null default '{}',
  currency        char(3) not null default 'EUR',
  min_ticket      numeric(16,2),
  max_ticket      numeric(16,2),
  strategies      text[] not null default '{}',   -- core, core_plus, value_add, opportunistic, development
  min_yield_pct   numeric(6,3),
  notes           text,
  source          public.criteria_source not null,   -- mandatory: where does this preference come from?
  evidence        text,                              -- e.g. "Email 2026-11-02 from J. Smith"
  confirmed_at    date,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  check (min_ticket is null or max_ticket is null or max_ticket >= min_ticket),
  foreign key (investor_id, org_id) references public.investors(id, org_id) on delete cascade
);
create index investor_criteria_categories_gin on public.investor_criteria using gin(categories);
create index investor_criteria_countries_gin on public.investor_criteria using gin(countries);
create index investor_criteria_org_idx on public.investor_criteria(org_id);

-- -----------------------------------------------------------------------------
-- Pipeline
-- -----------------------------------------------------------------------------
create table public.deal_stages (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references public.organizations(id) on delete cascade,
  name        jsonb not null,           -- {"en":"NDA signed","es":"NDA firmado"}
  position    integer not null,
  kind        text not null default 'open' check (kind in ('open','won','lost')),
  unique (org_id, position) deferrable initially deferred,
  unique (id, org_id)
);

create table public.deals (
  id                uuid primary key default gen_random_uuid(),
  org_id            uuid not null references public.organizations(id) on delete cascade,
  asset_id          uuid not null,
  mandate_id        uuid,
  stage_id          uuid not null,
  title             text not null,
  owner_id          uuid references auth.users(id) on delete set null,
  currency          char(3) not null default 'EUR',
  deal_value        numeric(16,2),
  commission_pct    numeric(6,3),
  probability_pct   integer check (probability_pct between 0 and 100),
  expected_close    date,
  lost_reason       text,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  unique (id, org_id),
  foreign key (asset_id, org_id)  references public.assets(id, org_id) on delete cascade,
  foreign key (mandate_id, org_id) references public.mandates(id, org_id),
  foreign key (stage_id, org_id)  references public.deal_stages(id, org_id)
);
create index deals_org_stage_idx on public.deals(org_id, stage_id);

-- Investors attached to a deal (matching → approval → outreach → NDA)
create table public.deal_investors (
  deal_id        uuid not null,
  investor_id    uuid not null,
  org_id         uuid not null,
  match_score    integer check (match_score between 0 and 100),
  match_reasons  jsonb not null default '[]'::jsonb,
  status         text not null default 'suggested'
                 check (status in ('suggested','approved_for_contact','contacted','interested','declined','nda','dd','offer')),
  approved_by    uuid references auth.users(id) on delete set null,
  approved_at    timestamptz,
  max_disclosure public.disclosure_level not null default 'L1_public_teaser',
  created_at     timestamptz not null default now(),
  primary key (deal_id, investor_id),
  check (status = 'suggested' or status = 'declined' or approved_by is not null),
  foreign key (deal_id, org_id)     references public.deals(id, org_id) on delete cascade,
  foreign key (investor_id, org_id) references public.investors(id, org_id) on delete cascade
);

create table public.ndas (
  id           uuid primary key default gen_random_uuid(),
  org_id       uuid not null,
  deal_id      uuid not null,
  investor_id  uuid not null,
  status       public.nda_status not null default 'requested',
  signed_at    timestamptz,
  expires_at   timestamptz,
  document_id  uuid,
  notes        text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (deal_id, investor_id),
  foreign key (deal_id, org_id)     references public.deals(id, org_id) on delete cascade,
  foreign key (investor_id, org_id) references public.investors(id, org_id) on delete cascade
);

-- -----------------------------------------------------------------------------
-- Documents & AI outputs
-- -----------------------------------------------------------------------------
create table public.documents (
  id            uuid primary key default gen_random_uuid(),
  org_id        uuid not null references public.organizations(id) on delete cascade,
  asset_id      uuid,
  deal_id       uuid,
  name          text not null,
  storage_path  text not null unique,      -- "<org_id>/<uuid>/<filename>" in private bucket
  mime_type     text not null,
  size_bytes    bigint not null check (size_bytes > 0 and size_bytes <= 104857600),
  sha256        text,
  min_level     public.disclosure_level not null default 'L4_due_diligence',
  metadata_scrubbed boolean not null default false,
  uploaded_by   uuid references auth.users(id) on delete set null,
  created_at    timestamptz not null default now(),
  unique (id, org_id),
  check (storage_path like org_id::text || '/%'),
  foreign key (asset_id, org_id) references public.assets(id, org_id) on delete cascade,
  foreign key (deal_id, org_id)  references public.deals(id, org_id) on delete cascade
);
alter table public.ndas add foreign key (document_id, org_id) references public.documents(id, org_id);

create table public.ai_outputs (
  id               uuid primary key default gen_random_uuid(),
  org_id           uuid not null references public.organizations(id) on delete cascade,
  asset_id         uuid,
  kind             text not null check (kind in ('blind_teaser','executive_summary','im_section','email','summary','extraction')),
  disclosure_level public.disclosure_level not null default 'L1_public_teaser',
  locale           text not null default 'en',
  source_document_ids uuid[] not null default '{}',
  content          jsonb not null,          -- each statement tagged: verified | user_assumption | ai_estimate
  leak_findings    jsonb not null default '[]'::jsonb,
  status           public.ai_output_status not null default 'draft',
  model            text,
  created_by       uuid references auth.users(id) on delete set null,
  approved_by      uuid references auth.users(id) on delete set null,
  approved_at      timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  check (status <> 'approved' or (approved_by is not null and approved_at is not null)),
  foreign key (asset_id, org_id) references public.assets(id, org_id) on delete cascade
);

-- Human-in-the-loop: only admins approve; unresolved high-severity findings block approval.
create or replace function app.guard_ai_approval() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.status = 'approved' and (tg_op = 'INSERT' or old.status is distinct from 'approved') then
    if auth.uid() is null or not app.is_admin(new.org_id) then
      raise exception 'Approval requires an organization admin' using errcode = '42501';
    end if;
    if exists (select 1 from jsonb_array_elements(new.leak_findings) f
               where f->>'severity' = 'high' and coalesce((f->>'resolved')::boolean,false) = false) then
      raise exception 'Unresolved high-severity confidentiality findings' using errcode = '23514';
    end if;
    new.approved_by := auth.uid();
    new.approved_at := now();
  end if;
  return new;
end $$;
create trigger ai_outputs_approval_guard before insert or update on public.ai_outputs
  for each row execute function app.guard_ai_approval();

-- -----------------------------------------------------------------------------
-- Deal rooms (external access is served by the backend, never via RLS)
-- -----------------------------------------------------------------------------
create table public.deal_rooms (
  id         uuid primary key default gen_random_uuid(),
  org_id     uuid not null references public.organizations(id) on delete cascade,
  deal_id    uuid not null,
  name       text not null,
  is_open    boolean not null default true,
  watermark  boolean not null default true,
  created_at timestamptz not null default now(),
  unique (id, org_id),
  foreign key (deal_id, org_id) references public.deals(id, org_id) on delete cascade
);

create table public.deal_room_documents (
  room_id     uuid not null,
  document_id uuid not null,
  org_id      uuid not null,
  primary key (room_id, document_id),
  foreign key (room_id, org_id)     references public.deal_rooms(id, org_id) on delete cascade,
  foreign key (document_id, org_id) references public.documents(id, org_id) on delete cascade
);

create table public.deal_room_access (
  id            uuid primary key default gen_random_uuid(),
  org_id        uuid not null,
  room_id       uuid not null,
  investor_id   uuid,
  grantee_email extensions.citext not null,
  max_level     public.disclosure_level not null default 'L1_public_teaser',
  can_download  boolean not null default false,
  token_hash    text not null unique,          -- sha256 of magic-link token; raw token never stored
  expires_at    timestamptz not null,
  revoked_at    timestamptz,
  granted_by    uuid references auth.users(id) on delete set null,
  created_at    timestamptz not null default now(),
  foreign key (room_id, org_id)     references public.deal_rooms(id, org_id) on delete cascade,
  foreign key (investor_id, org_id) references public.investors(id, org_id) on delete set null (investor_id)
);
create index deal_room_access_room_idx on public.deal_room_access(room_id);

create table public.deal_room_events (
  id          bigint generated always as identity primary key,
  org_id      uuid not null references public.organizations(id) on delete cascade,
  access_id   uuid references public.deal_room_access(id) on delete set null,
  document_id uuid,
  event       text not null check (event in ('room_view','doc_view','doc_download','access_denied')),
  ip          inet,
  user_agent  text,
  created_at  timestamptz not null default now()
);
create index deal_room_events_org_idx on public.deal_room_events(org_id, created_at desc);

-- -----------------------------------------------------------------------------
-- Work management
-- -----------------------------------------------------------------------------
create table public.tasks (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references public.organizations(id) on delete cascade,
  title       text not null,
  status      public.task_status not null default 'open',
  due_at      timestamptz,
  assignee_id uuid references auth.users(id) on delete set null,
  deal_id     uuid,
  asset_id    uuid,
  investor_id uuid,
  created_by  uuid references auth.users(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  foreign key (deal_id, org_id)     references public.deals(id, org_id) on delete cascade,
  foreign key (asset_id, org_id)    references public.assets(id, org_id) on delete cascade,
  foreign key (investor_id, org_id) references public.investors(id, org_id) on delete cascade
);
create index tasks_org_assignee_idx on public.tasks(org_id, assignee_id, status, due_at);

create table public.activities (
  id          bigint generated always as identity primary key,
  org_id      uuid not null references public.organizations(id) on delete cascade,
  actor_id    uuid references auth.users(id) on delete set null,
  kind        text not null,            -- note, email_logged, call, meeting, stage_change, ...
  body        text,
  deal_id     uuid,
  asset_id    uuid,
  investor_id uuid,
  occurred_at timestamptz not null default now(),
  foreign key (deal_id, org_id)     references public.deals(id, org_id) on delete cascade,
  foreign key (asset_id, org_id)    references public.assets(id, org_id) on delete cascade,
  foreign key (investor_id, org_id) references public.investors(id, org_id) on delete cascade
);
create index activities_org_time_idx on public.activities(org_id, occurred_at desc);

create table public.notifications (
  id         bigint generated always as identity primary key,
  org_id     uuid not null references public.organizations(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  kind       text not null,
  payload    jsonb not null default '{}'::jsonb,
  read_at    timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications(user_id, read_at, created_at desc);

-- -----------------------------------------------------------------------------
-- Audit log (append-only)
-- -----------------------------------------------------------------------------
create table public.audit_logs (
  id         bigint generated always as identity primary key,
  org_id     uuid not null,
  actor_id   uuid,
  action     text not null,          -- INSERT / UPDATE / DELETE / custom
  entity     text not null,
  entity_id  text,
  changed    text[],
  created_at timestamptz not null default now()
);
create index audit_logs_org_time_idx on public.audit_logs(org_id, created_at desc);

create or replace function app.audit() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_row jsonb := to_jsonb(coalesce(new, old));
  v_changed text[];
begin
  if tg_op = 'UPDATE' then
    select array_agg(key) into v_changed
    from jsonb_each(to_jsonb(new)) n
    where n.value is distinct from (to_jsonb(old) -> n.key) and key <> 'updated_at';
  end if;
  -- Store column NAMES only, never values: the audit log must not become a leak vector.
  insert into public.audit_logs(org_id, actor_id, action, entity, entity_id, changed)
  values ((v_row->>'org_id')::uuid, auth.uid(), tg_op, tg_table_name,
          coalesce(v_row->>'id', v_row->>'asset_id', v_row->>'deal_id'), v_changed);
  return coalesce(new, old);
end $$;

-- -----------------------------------------------------------------------------
-- Plan limits enforced in the database (not only in the UI)
-- -----------------------------------------------------------------------------
create or replace function app.enforce_plan_limit() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_limit integer; v_count integer; v_status public.subscription_status;
begin
  -- Membership check FIRST: never reveal plan/usage information to outsiders.
  if auth.uid() is not null and not app.can_write(new.org_id) then
    raise exception 'new row violates row-level security policy for table "%"', tg_table_name using errcode = '42501';
  end if;
  select case tg_table_name
           when 'assets'     then p.max_assets
           when 'investors'  then p.max_investors
           when 'deal_rooms' then p.max_deal_rooms
           when 'memberships' then p.max_users end,
         s.status
    into v_limit, v_status
  from public.subscriptions s join public.plans p on p.code = s.plan
  where s.org_id = new.org_id;

  if v_status is null then
    raise exception 'Organization has no subscription record' using errcode = 'DF001';
  end if;
  if v_status in ('canceled','unpaid','paused') then
    raise exception 'Subscription inactive: read-only mode' using errcode = 'DF002';
  end if;
  if v_limit is not null then
    -- Assets: only live ones count (sold/withdrawn assets stay in history for free).
    execute format('select count(*) from public.%I where org_id = $1', tg_table_name)
         || case when tg_table_name = 'assets' then ' and status not in (''sold'',''withdrawn'')' else '' end
      into v_count using new.org_id;
    if v_count >= v_limit then
      raise exception 'Plan limit reached for %', tg_table_name using errcode = 'DF003';
    end if;
  end if;
  return new;
end $$;

create trigger assets_plan_limit      before insert on public.assets      for each row execute function app.enforce_plan_limit();
create trigger investors_plan_limit   before insert on public.investors   for each row execute function app.enforce_plan_limit();
create trigger deal_rooms_plan_limit  before insert on public.deal_rooms  for each row execute function app.enforce_plan_limit();

-- -----------------------------------------------------------------------------
-- Onboarding RPC: create an organization (the only way for clients)
-- -----------------------------------------------------------------------------
create or replace function public.create_organization(p_name text, p_slug text,
  p_country char(2) default 'ES', p_locale text default 'es')
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare v_org uuid; v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'Not authenticated' using errcode = '42501'; end if;
  insert into public.organizations(name, slug, country_code, default_locale)
    values (p_name, lower(p_slug), upper(p_country), p_locale) returning id into v_org;
  insert into public.memberships(org_id, user_id, role) values (v_org, v_uid, 'owner');
  insert into public.subscriptions(org_id, plan, status, trial_ends_at)
    values (v_org, 'professional', 'trialing', now() + interval '14 days');
  insert into public.deal_stages(org_id, name, position, kind)
  select v_org, jsonb_build_object('en', en, 'es', es), ord, k
  from (values
    (1,'New opportunity','Nueva oportunidad','open'),
    (2,'Mandate under review','Mandato en revisión','open'),
    (3,'Asset validated','Activo validado','open'),
    (4,'Documentation prepared','Documentación preparada','open'),
    (5,'Investor matching','Matching de inversores','open'),
    (6,'Opportunity distributed','Oportunidad distribuida','open'),
    (7,'Investor interested','Inversor interesado','open'),
    (8,'NDA requested','NDA solicitado','open'),
    (9,'NDA signed','NDA firmado','open'),
    (10,'Due diligence','Due diligence','open'),
    (11,'Negotiation','Negociación','open'),
    (12,'Offer received','Oferta recibida','open'),
    (13,'Under contract','Contrato firmado','open'),
    (14,'Closed','Cerrada','won'),
    (15,'Lost','Perdida','lost')) as s(ord, en, es, k);
  return v_org;
end $$;
revoke all on function public.create_organization(text, text, char, text) from public, anon;
grant execute on function public.create_organization(text, text, char, text) to authenticated;

-- Membership plan limit must apply AFTER the owner exists → only for later inserts
create trigger memberships_plan_limit before insert on public.memberships
  for each row when (new.role <> 'owner') execute function app.enforce_plan_limit();

-- Prevent the last owner from being removed/demoted
create or replace function app.protect_last_owner() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if old.role = 'owner' and (tg_op = 'DELETE' or new.role <> 'owner') then
    if (select count(*) from public.memberships where org_id = old.org_id and role = 'owner') <= 1
       and exists (select 1 from public.organizations where id = old.org_id) then
      raise exception 'An organization must keep at least one owner' using errcode = 'DF004';
    end if;
  end if;
  return coalesce(new, old);
end $$;
create trigger memberships_last_owner before update or delete on public.memberships
  for each row execute function app.protect_last_owner();

-- -----------------------------------------------------------------------------
-- updated_at + audit triggers
-- -----------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['organizations','profiles','assets','asset_confidential','mandates','investors',
                           'investor_criteria','deals','ndas','ai_outputs','tasks','subscriptions']
  loop
    execute format('create trigger %I before update on public.%I for each row execute function app.touch_updated_at()',
                   t || '_touch', t);
  end loop;
  foreach t in array array['assets','asset_confidential','mandates','investors','investor_criteria','deals',
                           'deal_investors','ndas','documents','ai_outputs','deal_rooms','deal_room_access',
                           'deal_room_documents','memberships']
  loop
    execute format('create trigger %I after insert or update or delete on public.%I for each row execute function app.audit()',
                   t || '_audit', t);
  end loop;
end $$;

-- -----------------------------------------------------------------------------
-- Row Level Security
-- -----------------------------------------------------------------------------
alter table public.plans enable row level security;
create policy plans_read on public.plans for select to anon, authenticated using (true);

alter table public.organizations enable row level security;
create policy org_select on public.organizations for select to authenticated using (app.is_member(id));
create policy org_update on public.organizations for update to authenticated
  using (app.is_admin(id)) with check (app.is_admin(id));
create policy org_delete on public.organizations for delete to authenticated
  using (app.has_role(id, array['owner']::public.org_role[]));

alter table public.profiles enable row level security;
create policy profiles_self on public.profiles for all to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
create policy profiles_colleagues on public.profiles for select to authenticated using (
  exists (select 1 from public.memberships a join public.memberships b on a.org_id = b.org_id
          where a.user_id = auth.uid() and b.user_id = profiles.id));

alter table public.memberships enable row level security;
create policy memberships_select on public.memberships for select to authenticated using (app.is_member(org_id));
create policy memberships_admin_insert on public.memberships for insert to authenticated
  with check (app.is_admin(org_id) and role <> 'owner');
create policy memberships_admin_update on public.memberships for update to authenticated
  using (app.is_admin(org_id)) with check (app.is_admin(org_id));
create policy memberships_delete on public.memberships for delete to authenticated
  using (app.is_admin(org_id) or user_id = auth.uid());

-- Billing: read-only for members; writes only via service_role (bypasses RLS)
alter table public.subscriptions enable row level security;
create policy subscriptions_read on public.subscriptions for select to authenticated using (app.is_member(org_id));
alter table public.usage_records enable row level security;
create policy usage_read on public.usage_records for select to authenticated using (app.is_member(org_id));

-- Audit log: admins read; nobody updates/deletes via API
alter table public.audit_logs enable row level security;
create policy audit_read on public.audit_logs for select to authenticated using (app.is_admin(org_id));

-- Confidential asset data
alter table public.asset_confidential enable row level security;
create policy asset_conf_all on public.asset_confidential for all to authenticated
  using (app.can_see_confidential(org_id, asset_id))
  with check (app.can_see_confidential(org_id, asset_id) and app.can_write(org_id));

-- Assignments: members read; admins manage
alter table public.asset_assignments enable row level security;
create policy asset_assign_read on public.asset_assignments for select to authenticated using (app.is_member(org_id));
create policy asset_assign_write on public.asset_assignments for all to authenticated
  using (app.is_admin(org_id)) with check (app.is_admin(org_id));

-- Mandates: commission data → members (not viewers) only
alter table public.mandates enable row level security;
create policy mandates_select on public.mandates for select to authenticated using (app.can_write(org_id));
create policy mandates_insert on public.mandates for insert to authenticated with check (app.can_write(org_id));
create policy mandates_update on public.mandates for update to authenticated using (app.can_write(org_id)) with check (app.can_write(org_id));
create policy mandates_delete on public.mandates for delete to authenticated using (app.is_admin(org_id));

-- Deal room access grants & events: admins + members manage; events read-only
alter table public.deal_room_events enable row level security;
create policy room_events_read on public.deal_room_events for select to authenticated using (app.can_write(org_id));

alter table public.notifications enable row level security;
create policy notif_own on public.notifications for select to authenticated using (user_id = auth.uid() and app.is_member(org_id));
create policy notif_mark_read on public.notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Standard tenant tables: members read, writers write, admins delete
do $$
declare t text;
begin
  foreach t in array array['assets','custom_field_defs','investors','investor_criteria','deal_stages','deals',
                           'deal_investors','ndas','documents','ai_outputs','deal_rooms','deal_room_documents',
                           'deal_room_access','tasks','activities']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy %I on public.%I for select to authenticated using (app.is_member(org_id))', t||'_sel', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (app.can_write(org_id))', t||'_ins', t);
    execute format('create policy %I on public.%I for update to authenticated using (app.can_write(org_id)) with check (app.can_write(org_id))', t||'_upd', t);
    execute format('create policy %I on public.%I for delete to authenticated using (app.is_admin(org_id))', t||'_del', t);
  end loop;
end $$;

-- Lock the internal schema; grant only what the API needs.
revoke all on schema app from public;
grant usage on schema app to authenticated;
grant execute on all functions in schema app to authenticated;
revoke insert, update, delete on public.subscriptions, public.usage_records, public.audit_logs,
       public.deal_room_events, public.plans from authenticated, anon;
revoke all on all tables in schema public from anon;
grant select on public.plans to anon;
