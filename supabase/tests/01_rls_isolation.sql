-- Security test suite: tenant isolation, roles, confidentiality, approvals, plan limits.
-- Run: scripts/test-db.sh  (creates a throwaway DB, applies migrations, runs this file)
\set ON_ERROR_STOP 1
\set QUIET 1
\o /dev/null
create schema tests;
grant usage on schema tests to public;
create table tests.results(n serial, name text, ok boolean, detail text);
grant all on tests.results to public; grant usage on sequence tests.results_n_seq to public;

create function tests.ok(p_cond boolean, p_name text) returns void language plpgsql as $$
begin insert into tests.results(name, ok) values (p_name, coalesce(p_cond,false)); end $$;
create function tests.throws(p_sql text, p_code text, p_name text) returns void language plpgsql as $$
begin
  execute p_sql;
  insert into tests.results(name, ok, detail) values (p_name, false, 'no error raised');
exception when others then
  insert into tests.results(name, ok, detail) values (p_name, sqlstate = p_code, sqlstate || ' ' || sqlerrm);
end $$;
create function tests.n(p_sql text) returns bigint language plpgsql as $$
declare v bigint; begin execute 'select count(*) from (' || p_sql || ') x' into v; return v; end $$;
grant execute on all functions in schema tests to public;

create function tests.login(p_user uuid) returns void language sql as $$
  select set_config('request.jwt.claim.sub', coalesce(p_user::text,''), false) $$;
grant execute on function tests.login(uuid) to public;

insert into auth.users values
 ('a0000000-0000-0000-0000-000000000001','alice@a.test'),  -- owner org A
 ('a0000000-0000-0000-0000-000000000002','dave@a.test'),   -- member org A
 ('a0000000-0000-0000-0000-000000000003','carol@a.test'),  -- viewer org A
 ('b0000000-0000-0000-0000-000000000001','bob@b.test');    -- owner org B

-- ---------------- Setup through the public RPC, as real users -----------------
select tests.login('a0000000-0000-0000-0000-000000000001'); set role authenticated;
select public.create_organization('Iberia Hotel Partners','iberia-hp') as org_a \gset
select tests.throws($$select public.create_organization('Dup','iberia-hp')$$, '23505', 'slug must be unique');
insert into public.memberships(org_id,user_id,role) values
 (:'org_a','a0000000-0000-0000-0000-000000000002','member'),
 (:'org_a','a0000000-0000-0000-0000-000000000003','viewer');
insert into public.assets(org_id,reference,name,category,country_code,city,asking_price)
  values (:'org_a','A-001','Costa Hotel 120 keys','hotel','ES','Málaga',24000000) returning id as asset_a \gset
insert into public.asset_confidential(asset_id,org_id,exact_address,owner_name)
  values (:'asset_a',:'org_a','Calle Secreta 1','Familia Propietaria SL');
reset role;

select tests.login('b0000000-0000-0000-0000-000000000001'); set role authenticated;
select public.create_organization('Lisbon Capital','lisbon-cap','PT','pt') as org_b \gset
insert into public.assets(org_id,reference,name,category,country_code)
  values (:'org_b','B-001','Office Lisbon','office','PT') returning id as asset_b \gset
reset role;

select tests.ok((select count(*) from public.deal_stages where org_id = :'org_a') = 15, 'default 15 pipeline stages created');
select tests.ok((select status::text from public.subscriptions where org_id = :'org_a') = 'trialing', 'org starts in trial');

-- ---------------- Cross-tenant isolation (Bob, org B) ------------------------
select tests.login('b0000000-0000-0000-0000-000000000001'); set role authenticated;
select tests.ok(tests.n($$select 1 from public.assets where org_id = '$$ || :'org_a' || $$'$$) = 0, 'B cannot read A assets');
select tests.ok(tests.n('select 1 from public.asset_confidential') = 0, 'B cannot read any A confidential data');
select tests.ok(tests.n('select 1 from public.organizations') = 1, 'B sees only its own organization');
select tests.ok(tests.n($$select 1 from public.memberships where org_id = '$$ || :'org_a' || $$'$$) = 0, 'B cannot list A members');
select tests.ok(tests.n('select 1 from public.audit_logs') > 0 and tests.n($$select 1 from public.audit_logs where org_id = '$$ || :'org_a' || $$'$$) = 0, 'B audit log excludes A');
select tests.throws(format($$insert into public.assets(org_id,reference,name,category,country_code) values (%L,'X','x','hotel','ES')$$, :'org_a'),
                    '42501', 'B cannot insert asset into A');
select tests.throws(format($$insert into public.mandates(org_id,asset_id,reference,client_name,intermediary_name) values (%L,%L,'M-X','c','i')$$, :'org_b', :'asset_a'),
                    '23503', 'B cannot link own mandate to A asset (composite FK)');
select tests.throws(format($$insert into public.memberships(org_id,user_id,role) values (%L,'b0000000-0000-0000-0000-000000000001','admin')$$, :'org_a'),
                    '42501', 'B cannot add itself to org A');
update public.assets set name = 'hacked' where org_id = :'org_a';
delete from public.assets where org_id = :'org_a';
reset role;
select tests.ok((select name from public.assets where id = :'asset_a') = 'Costa Hotel 120 keys', 'B update/delete on A assets has no effect');

-- ---------------- Viewer (Carol) --------------------------------------------
select tests.login('a0000000-0000-0000-0000-000000000003'); set role authenticated;
select tests.ok(tests.n('select 1 from public.assets') = 1, 'viewer can read assets');
select tests.ok(tests.n('select 1 from public.asset_confidential') = 0, 'viewer cannot read confidential data');
select tests.throws(format($$insert into public.investors(org_id,name) values (%L,'x')$$, :'org_a'), '42501', 'viewer cannot create investors');
reset role;

-- ---------------- Member (Dave): confidentiality by assignment ---------------
select tests.login('a0000000-0000-0000-0000-000000000002'); set role authenticated;
select tests.ok(tests.n('select 1 from public.asset_confidential') = 0, 'unassigned member cannot read confidential data');
select tests.throws(format($$insert into public.asset_assignments(asset_id,org_id,user_id) values (%L,%L,'a0000000-0000-0000-0000-000000000002')$$, :'asset_a', :'org_a'),
                    '42501', 'member cannot self-assign to asset');
select tests.throws(format($$insert into public.mandates(org_id,asset_id,reference,client_name,intermediary_name,verification) values (%L,%L,'M-1','Owner','Us','reviewed_internally')$$, :'org_a', :'asset_a'),
                    '42501', 'member cannot mark mandate as reviewed');
insert into public.mandates(org_id,asset_id,reference,client_name,intermediary_name,end_date)
  values (:'org_a',:'asset_a','M-1','Owner','Us', current_date + 10);
select tests.ok((select alert from public.mandate_alerts where reference='M-1') = 'expiring_30d', 'expiring mandate flagged');
select tests.ok((select verification::text from public.mandates where reference='M-1') = 'unverified', 'new mandate defaults to unverified');
select tests.ok(tests.n('select 1 from public.audit_logs') = 0, 'member cannot read audit log');
insert into public.ai_outputs(org_id,asset_id,kind,content,leak_findings)
  values (:'org_a',:'asset_a','blind_teaser','{"s":[]}', '[{"type":"owner_name","severity":"high","resolved":false}]') returning id as ai1 \gset
select tests.throws(format($$update public.ai_outputs set status='approved' where id=%L$$, :'ai1'), '42501', 'member cannot approve AI output');
reset role;

select tests.login('a0000000-0000-0000-0000-000000000001'); set role authenticated;
insert into public.asset_assignments(asset_id,org_id,user_id) values (:'asset_a',:'org_a','a0000000-0000-0000-0000-000000000002');
select tests.throws(format($$update public.ai_outputs set status='approved' where id=%L$$, :'ai1'), '23514', 'admin cannot approve with unresolved high findings');
update public.ai_outputs set leak_findings = '[{"type":"owner_name","severity":"high","resolved":true}]' where id = :'ai1';
update public.ai_outputs set status = 'approved' where id = :'ai1';
select tests.ok((select approved_by from public.ai_outputs where id=:'ai1') = 'a0000000-0000-0000-0000-000000000001', 'admin approval recorded with approver');
update public.mandates set verification = 'reviewed_internally' where reference = 'M-1';
select tests.ok((select verified_by from public.mandates where reference='M-1') is not null, 'admin review stamps verified_by');
select tests.throws($$update public.subscriptions set plan='enterprise', status='active'$$, '42501', 'user cannot self-upgrade subscription');
select tests.throws($$delete from public.audit_logs$$, '42501', 'audit log cannot be deleted');
select tests.throws($$delete from public.memberships where user_id='a0000000-0000-0000-0000-000000000001'$$, 'DF004', 'last owner cannot leave');
select tests.throws(format($$insert into public.documents(org_id,name,storage_path,mime_type,size_bytes) values (%L,'f.pdf',%L,'application/pdf',10)$$, :'org_a', :'org_b' || '/x/f.pdf'),
                    '23514', 'document path must live under own org prefix');
select tests.ok(not exists (select 1 from public.audit_logs where changed::text ilike '%Secreta%'), 'audit log stores no field values');
select tests.ok(exists (select 1 from public.audit_logs where entity='asset_confidential'), 'confidential changes are audited');
reset role;

select tests.login('a0000000-0000-0000-0000-000000000002'); set role authenticated;
select tests.ok(tests.n('select 1 from public.asset_confidential') = 1, 'assigned member can read confidential data');
insert into public.deals(org_id,asset_id,stage_id,title)
  select :'org_a', :'asset_a', id, 'Sale Costa Hotel' from public.deal_stages where org_id = :'org_a' and position = 1
  returning id as deal_a \gset
insert into public.investors(org_id,name) values (:'org_a','Family Office X') returning id as inv_a \gset
select tests.throws(format($$insert into public.deal_investors(deal_id,investor_id,org_id,status) values (%L,%L,%L,'contacted')$$, :'deal_a', :'inv_a', :'org_a'),
                    '23514', 'investor cannot be contacted without recorded approval');
select tests.throws(format($$insert into public.investor_criteria(org_id,investor_id,categories) values (%L,%L,'{hotel}')$$, :'org_a', :'inv_a'),
                    '23502', 'investor criteria require a source');
reset role;

-- ---------------- Plan limits & inactive subscriptions -----------------------
update public.subscriptions set plan = 'starter' where org_id = :'org_a';
select tests.login('a0000000-0000-0000-0000-000000000001'); set role authenticated;
insert into public.assets(org_id,reference,name,category,country_code)
  select :'org_a', 'L-' || g, 'Asset ' || g, 'land', 'ES' from generate_series(2,15) g;
select tests.throws(format($$insert into public.assets(org_id,reference,name,category,country_code) values (%L,'L-16','x','land','ES')$$, :'org_a'),
                    'DF003', 'starter plan blocks 16th asset');
update public.assets set status = 'sold' where reference = 'L-2';
insert into public.assets(org_id,reference,name,category,country_code) values (:'org_a','L-16','x','land','ES');
select tests.ok(tests.n('select 1 from public.assets') = 16, 'sold assets do not count toward plan limit');
reset role;
update public.subscriptions set status = 'canceled' where org_id = :'org_b';
select tests.login('b0000000-0000-0000-0000-000000000001'); set role authenticated;
select tests.throws(format($$insert into public.investors(org_id,name) values (%L,'x')$$, :'org_b'), 'DF002', 'canceled subscription is read-only for new records');
select tests.ok(tests.n('select 1 from public.assets') = 1, 'canceled org can still read its data (export right)');
reset role;

-- ---------------- Anonymous ------------------------------------------------
select tests.login(null); set role anon;
select tests.ok(tests.n('select 1 from public.plans') = 4, 'anon can read public plans');
select tests.throws('select * from public.assets', '42501', 'anon cannot read assets');
select tests.throws($$select public.create_organization('x','anon-org')$$, '42501', 'anon cannot create organizations');
reset role;

\o
\set QUIET 0
select n, case when ok then 'PASS' else 'FAIL' end as result, name, detail from tests.results order by n;
select count(*) filter (where ok) as passed, count(*) filter (where not ok) as failed from tests.results;
do $$ begin if exists (select 1 from tests.results where not ok) then raise exception 'TEST FAILURES'; end if; end $$;
