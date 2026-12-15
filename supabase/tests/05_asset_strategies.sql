-- Asset strategies: valid values accepted, unknown values rejected.
set session_replication_role = replica; -- skip org/subscription triggers; CHECK constraints still apply
do $$
declare o uuid; a uuid;
begin
  insert into public.organizations(name, slug, country_code) values ('Strat Test', 'strat-test-'||substr(md5(random()::text),1,8), 'ES') returning id into o;
  insert into public.assets(org_id, reference, name, category, country_code, strategies)
    values (o, 'S-1', 'Strategy asset', 'hotel', 'ES', array['value_add','opportunistic']) returning id into a;
  if (select strategies from public.assets where id = a) <> array['value_add','opportunistic'] then raise exception 'strategies not stored'; end if;
  if (select strategies from public.assets where reference = 'S-1' and org_id = o) is null then raise exception 'default missing'; end if;
  begin
    update public.assets set strategies = array['moonshot'] where id = a;
    raise exception 'invalid strategy accepted';
  exception when check_violation then null;
  end;
  delete from public.organizations where id = o;
  raise notice 'PASS asset strategies (2 checks)';
end $$;
