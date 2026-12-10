-- =============================================================================
-- DEALFLOW — Migration 0003: explicit API privileges
-- Newer Supabase projects no longer grant table privileges to the `anon` and
-- `authenticated` roles automatically. Grant them explicitly here.
-- Row Level Security still decides WHICH rows each user can see or change;
-- these grants only allow the API roles to reach the tables at all.
-- Safe to run more than once.
-- =============================================================================

grant usage on schema public to anon, authenticated;

-- Signed-in users: base privileges on every table and view (RLS filters rows).
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- Re-apply the restrictions defined in 0001/0002 (the blanket grant above widened them).
revoke insert, update, delete on public.plans, public.subscriptions, public.usage_records,
       public.audit_logs, public.deal_room_events from authenticated;
revoke insert, delete on public.invitations from authenticated;
revoke insert, update, delete on public.my_organizations, public.mandate_alerts from authenticated;
revoke update on public.profiles from authenticated;
grant update (full_name, locale, timezone) on public.profiles to authenticated;

-- Visitors without an account: only the public price list.
revoke all on all tables in schema public from anon;
grant select on public.plans to anon;

-- Internal helper functions used by the security policies.
grant usage on schema app to authenticated;
grant execute on all functions in schema app to authenticated;
