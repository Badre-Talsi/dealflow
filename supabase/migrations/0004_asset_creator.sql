-- =============================================================================
-- DEALFLOW — Migration 0004: asset creator is recorded and assigned
-- Whoever registers an asset is stamped as its creator and assigned to it, so they
-- can see the confidential data (owner, exact address) they entered themselves.
-- =============================================================================
create or replace function app.stamp_creator() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is not null then new.created_by := auth.uid(); end if;
  return new;
end $$;

create or replace function app.assign_creator() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.created_by is not null then
    insert into public.asset_assignments(asset_id, org_id, user_id)
    values (new.id, new.org_id, new.created_by) on conflict do nothing;
  end if;
  return new;
end $$;

drop trigger if exists assets_stamp_creator on public.assets;
create trigger assets_stamp_creator before insert on public.assets
  for each row execute function app.stamp_creator();
drop trigger if exists investors_stamp_creator on public.investors;
create trigger investors_stamp_creator before insert on public.investors
  for each row execute function app.stamp_creator();
drop trigger if exists assets_assign_creator on public.assets;
create trigger assets_assign_creator after insert on public.assets
  for each row execute function app.assign_creator();

grant execute on all functions in schema app to authenticated;
