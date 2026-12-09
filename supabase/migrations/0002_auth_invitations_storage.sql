-- =============================================================================
-- DEALFLOW — Migration 0002: profiles on signup, team invitations, document storage
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Profile row created automatically for every new auth user
-- -----------------------------------------------------------------------------
-- Work email shown to colleagues in the Team screen (auth.users is not readable by clients).
alter table public.profiles add column if not exists email extensions.citext;

create or replace function app.handle_new_user() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  insert into public.profiles(id, email, full_name, locale)
  values (new.id, lower(new.email),
          left(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), 120),
          case when new.raw_user_meta_data->>'locale' in ('en','es') then new.raw_user_meta_data->>'locale' else 'es' end)
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function app.handle_new_user();

-- -----------------------------------------------------------------------------
-- 2. Invitations
--    The raw token is returned ONCE to the inviting admin's server and emailed;
--    only its SHA-256 is stored. Accepting requires being signed in with the
--    invited email address.
-- -----------------------------------------------------------------------------
create table public.invitations (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references public.organizations(id) on delete cascade,
  email       extensions.citext not null,
  role        public.org_role not null default 'member' check (role <> 'owner'),
  token_hash  text not null unique,
  invited_by  uuid references auth.users(id) on delete set null,
  expires_at  timestamptz not null default now() + interval '7 days',
  accepted_at timestamptz,
  accepted_by uuid references auth.users(id) on delete set null,
  revoked_at  timestamptz,
  created_at  timestamptz not null default now()
);
create unique index invitations_pending_uidx on public.invitations(org_id, email)
  where accepted_at is null and revoked_at is null;

alter table public.invitations enable row level security;
create policy invitations_admin_read on public.invitations for select to authenticated using (app.is_admin(org_id));
create policy invitations_admin_revoke on public.invitations for update to authenticated
  using (app.is_admin(org_id)) with check (app.is_admin(org_id));
revoke insert, delete on public.invitations from authenticated, anon;

create trigger invitations_audit after insert or update or delete on public.invitations
  for each row execute function app.audit();

create or replace function public.create_invitation(p_org uuid, p_email text, p_role public.org_role default 'member')
returns text language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_token text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  v_max integer; v_used integer;
begin
  if not app.is_admin(p_org) then
    raise exception 'Only organization admins can invite' using errcode = '42501';
  end if;
  if p_role = 'owner' then
    raise exception 'Ownership cannot be granted by invitation' using errcode = '22023';
  end if;
  if p_email !~* '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$' then
    raise exception 'Invalid email' using errcode = '22023';
  end if;
  if exists (select 1 from public.memberships m join auth.users u on u.id = m.user_id
             where m.org_id = p_org and lower(u.email) = lower(p_email)) then
    raise exception 'Already a member' using errcode = '23505';
  end if;

  select p.max_users into v_max from public.subscriptions s join public.plans p on p.code = s.plan where s.org_id = p_org;
  select (select count(*) from public.memberships where org_id = p_org)
       + (select count(*) from public.invitations where org_id = p_org and accepted_at is null
                and revoked_at is null and expires_at > now() and lower(email) <> lower(p_email))
    into v_used;
  if v_max is not null and v_used >= v_max then
    raise exception 'Plan limit reached for memberships' using errcode = 'DF003';
  end if;

  -- Re-inviting the same address replaces the previous pending invitation.
  update public.invitations set revoked_at = now()
   where org_id = p_org and lower(email) = lower(p_email) and accepted_at is null and revoked_at is null;

  insert into public.invitations(org_id, email, role, token_hash, invited_by)
  values (p_org, lower(p_email), p_role, encode(sha256(convert_to(v_token, 'UTF8')), 'hex'), auth.uid());
  return v_token;
end $$;

create or replace function public.accept_invitation(p_token text)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_inv public.invitations%rowtype;
  v_email text;
begin
  if auth.uid() is null then raise exception 'Not authenticated' using errcode = '42501'; end if;
  select * into v_inv from public.invitations
   where token_hash = encode(sha256(convert_to(coalesce(p_token,''), 'UTF8')), 'hex');
  if not found or v_inv.revoked_at is not null or v_inv.accepted_at is not null or v_inv.expires_at < now() then
    raise exception 'Invitation invalid or expired' using errcode = 'DF010';
  end if;
  select email into v_email from auth.users where id = auth.uid();
  if lower(v_email) <> lower(v_inv.email::text) then
    raise exception 'Invitation was sent to a different email address' using errcode = 'DF011';
  end if;

  perform set_config('app.accepting_invite', 'on', true);
  insert into public.memberships(org_id, user_id, role) values (v_inv.org_id, auth.uid(), v_inv.role)
    on conflict (org_id, user_id) do nothing;
  update public.invitations set accepted_at = now(), accepted_by = auth.uid() where id = v_inv.id;
  return v_inv.org_id;
end $$;

revoke all on function public.create_invitation(uuid, text, public.org_role) from public, anon;
revoke all on function public.accept_invitation(text) from public, anon;
grant execute on function public.create_invitation(uuid, text, public.org_role) to authenticated;
grant execute on function public.accept_invitation(text) to authenticated;

-- Plan-limit trigger: let the accept RPC (which validated the invitation) through
-- the outsider check; the limit itself still applies.
create or replace function app.enforce_plan_limit() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_limit integer; v_count integer; v_status public.subscription_status;
begin
  if auth.uid() is not null and not app.can_write(new.org_id)
     and not (tg_table_name = 'memberships' and coalesce(current_setting('app.accepting_invite', true), '') = 'on') then
    raise exception 'new row violates row-level security policy for table "%"', tg_table_name using errcode = '42501';
  end if;
  select case tg_table_name
           when 'assets'      then p.max_assets
           when 'investors'   then p.max_investors
           when 'deal_rooms'  then p.max_deal_rooms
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
    execute format('select count(*) from public.%I where org_id = $1', tg_table_name)
         || case when tg_table_name = 'assets' then ' and status not in (''sold'',''withdrawn'')' else '' end
      into v_count using new.org_id;
    if v_count >= v_limit then
      raise exception 'Plan limit reached for %', tg_table_name using errcode = 'DF003';
    end if;
  end if;
  return new;
end $$;

-- Convenience view for the app: my organizations with my role.
create view public.my_organizations with (security_invoker = true) as
  select o.id, o.name, o.slug, o.country_code, o.default_locale, m.role, s.plan, s.status as subscription_status, s.trial_ends_at
  from public.organizations o
  join public.memberships m on m.org_id = o.id and m.user_id = auth.uid()
  left join public.subscriptions s on s.org_id = o.id;
grant select on public.my_organizations to authenticated;

-- -----------------------------------------------------------------------------
-- 3. Private document storage: path must start with the organization id
--    documents/<org_id>/<uuid>/<filename>
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('documents', 'documents', false, 104857600, array[
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create or replace function app.path_org(p_name text) returns uuid
language sql immutable as $$
  select case when split_part(p_name, '/', 1) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
              then split_part(p_name, '/', 1)::uuid end
$$;
grant execute on function app.path_org(text) to authenticated;

create policy documents_read on storage.objects for select to authenticated
  using (bucket_id = 'documents' and app.is_member(app.path_org(name)));
create policy documents_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'documents' and app.can_write(app.path_org(name)));
create policy documents_update on storage.objects for update to authenticated
  using (bucket_id = 'documents' and app.can_write(app.path_org(name)))
  with check (bucket_id = 'documents' and app.can_write(app.path_org(name)));
create policy documents_delete on storage.objects for delete to authenticated
  using (bucket_id = 'documents' and app.is_admin(app.path_org(name)));

-- Supabase grants new objects to `anon` by default: remove that explicitly.
revoke all on public.invitations, public.my_organizations from anon;

-- Users may edit their name and preferences, never the email shown to colleagues.
revoke update on public.profiles from authenticated;
grant update (full_name, locale, timezone) on public.profiles to authenticated;

-- Only owners can grant/remove the owner role or modify/remove another owner.
create or replace function app.guard_owner_changes() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null then return coalesce(new, old); end if;            -- server / service role
  if tg_op = 'UPDATE' and (old.role = 'owner' or new.role = 'owner') and old.role is distinct from new.role
     and not app.has_role(old.org_id, array['owner']::public.org_role[]) then
    raise exception 'Only owners can change ownership' using errcode = '42501';
  end if;
  if tg_op = 'DELETE' and old.role = 'owner' and old.user_id <> auth.uid()
     and not app.has_role(old.org_id, array['owner']::public.org_role[]) then
    raise exception 'Only owners can remove an owner' using errcode = '42501';
  end if;
  return coalesce(new, old);
end $$;
-- Name sorts before memberships_last_owner so this check runs first.
create trigger memberships_0_owner_guard before update or delete on public.memberships
  for each row execute function app.guard_owner_changes();
