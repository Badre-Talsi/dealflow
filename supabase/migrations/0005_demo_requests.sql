-- =============================================================================
-- DEALFLOW — Migration 0005: demo requests from the public website
-- Leads are stored even when email is not configured. Visitors can only submit
-- through a validated, throttled function; nobody can read the table through the
-- public API (view it in the Supabase dashboard → Table Editor → demo_requests).
-- =============================================================================
create table if not exists public.demo_requests (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  name        text not null check (char_length(name) between 1 and 120),
  email       extensions.citext not null check (char_length(email) <= 200 and email ~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$'),
  company     text not null check (char_length(company) between 1 and 160),
  role        text check (char_length(role) <= 80),
  lang        text check (lang in ('es', 'en')),
  status      text not null default 'new' check (status in ('new', 'contacted', 'qualified', 'discarded'))
);
create index if not exists demo_requests_created_idx on public.demo_requests(created_at desc);
alter table public.demo_requests enable row level security;   -- no policies: no API access at all
revoke all on public.demo_requests from anon, authenticated;

create or replace function public.submit_demo_request(p_name text, p_email text, p_company text, p_role text, p_lang text)
returns void language plpgsql security definer set search_path = public, extensions, pg_temp as $$
begin
  -- Same email at most once every 10 minutes; at most 60 requests per hour overall (flood guard).
  if exists (select 1 from public.demo_requests where email = lower(trim(p_email))::citext and created_at > now() - interval '10 minutes')
     or (select count(*) from public.demo_requests where created_at > now() - interval '1 hour') >= 60 then
    raise exception 'Too many requests' using errcode = 'DF020';
  end if;
  insert into public.demo_requests(name, email, company, role, lang)
  values (trim(p_name), lower(trim(p_email)), trim(p_company), nullif(trim(p_role), ''), case when p_lang in ('es','en') then p_lang end);
end $$;
revoke all on function public.submit_demo_request(text, text, text, text, text) from public;
grant execute on function public.submit_demo_request(text, text, text, text, text) to anon, authenticated;
