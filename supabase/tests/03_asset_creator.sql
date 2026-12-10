\set ON_ERROR_STOP 1
\set QUIET 1
\o /dev/null
truncate tests.results;
insert into auth.users(id, email) values
 ('d0000000-0000-0000-0000-000000000001','own@d.test'), ('d0000000-0000-0000-0000-000000000002','mem@d.test'), ('d0000000-0000-0000-0000-000000000003','oth@d.test');
select tests.login('d0000000-0000-0000-0000-000000000001'); set role authenticated;
select public.create_organization('Delta','delta-org') as org_d \gset
insert into public.memberships(org_id,user_id,role) values (:'org_d','d0000000-0000-0000-0000-000000000002','member'), (:'org_d','d0000000-0000-0000-0000-000000000003','member');
reset role;
select tests.login('d0000000-0000-0000-0000-000000000002'); set role authenticated;
insert into public.assets(org_id,reference,name,category,country_code,created_by)
  values (:'org_d','D-1','Hotel D','hotel','ES','d0000000-0000-0000-0000-000000000003') returning id as asset_d \gset
insert into public.asset_confidential(asset_id,org_id,owner_name) values (:'asset_d',:'org_d','Owner SL');
select tests.ok(tests.n('select 1 from public.asset_confidential') = 1, 'creator can store and read confidential data');
select tests.ok((select created_by from public.assets where id = :'asset_d') = 'd0000000-0000-0000-0000-000000000002', 'created_by cannot be spoofed');
reset role;
select tests.login('d0000000-0000-0000-0000-000000000003'); set role authenticated;
select tests.ok(tests.n('select 1 from public.asset_confidential') = 0, 'other member still cannot read confidential data');
reset role;
\o
\set QUIET 0
select n, case when ok then 'PASS' else 'FAIL' end as result, name, detail from tests.results order by n;
select count(*) filter (where ok) as passed, count(*) filter (where not ok) as failed from tests.results;
do $$ begin if exists (select 1 from tests.results where not ok) then raise exception 'TEST FAILURES'; end if; end $$;
