-- Tests for migration 0008: only administrators approve a blind sheet, and any edit undoes the approval.
\set ON_ERROR_STOP 1
\set QUIET 1
\o /dev/null
truncate tests.results;
insert into auth.users(id, email, raw_user_meta_data) values
 ('a8000000-0000-0000-0000-000000000001','owner@b.test','{}'), ('a8000000-0000-0000-0000-000000000002','member@b.test','{}'),
 ('a8000000-0000-0000-0000-000000000003','viewer@b.test','{}'), ('a8000000-0000-0000-0000-000000000004','other@b.test','{}');
select tests.login('a8000000-0000-0000-0000-000000000004'); set role authenticated;
select public.create_organization('Other Org','blind-other') as org_x \gset
reset role;
select tests.login('a8000000-0000-0000-0000-000000000001'); set role authenticated;
select public.create_organization('Blind Org','blind-org') as org_b \gset
insert into public.memberships(org_id,user_id,role) values (:'org_b','a8000000-0000-0000-0000-000000000002','member'), (:'org_b','a8000000-0000-0000-0000-000000000003','viewer');
insert into public.assets(org_id,reference,name,category,country_code) values (:'org_b','B-1','Blind Hotel','hotel','ES') returning id as a1 \gset
insert into public.assets(org_id,reference,name,category,country_code) values (:'org_b','B-2','Blind Hotel 2','hotel','ES') returning id as a2 \gset
reset role;

select tests.login('a8000000-0000-0000-0000-000000000002'); set role authenticated;
insert into public.blind_sheets(org_id,asset_id,summary) values (:'org_b',:'a1','Hotel en Andalucia') returning id as s1 \gset
select tests.ok((select status = 'draft' and created_by = 'a8000000-0000-0000-0000-000000000002' and code !~ 'B-1' from public.blind_sheets where id = :'s1'), 'member writes a draft; author set by the database');
select tests.throws(format($$update public.blind_sheets set status='approved', facts='{}' where id=%L$$, :'s1'), '42501', 'member cannot approve');
select tests.throws(format($$insert into public.blind_sheets(org_id,asset_id,status,facts) values (%L,%L,'approved','{}')$$, :'org_b', :'a2'), '42501', 'member cannot create an approved sheet');
select tests.throws(format($$update public.blind_sheets set approved_by=auth.uid() where id=%L$$, :'s1'), '42501', 'nobody writes the approval by hand');
select tests.throws(format($$update public.blind_sheets set code='X' where id=%L$$, :'s1'), '42501', 'the code cannot be changed');
reset role;

select tests.login('a8000000-0000-0000-0000-000000000001'); set role authenticated;
select tests.throws(format($$update public.blind_sheets set status='approved' where id=%L$$, :'s1'), '23514', 'no approval without its figures');
update public.blind_sheets set status='approved', facts='{"title":"x"}' where id = :'s1';
select tests.ok((select status='approved' and approved_by='a8000000-0000-0000-0000-000000000001' and approved_at is not null from public.blind_sheets where id=:'s1'), 'administrator approves; the database signs it');
reset role;

select tests.login('a8000000-0000-0000-0000-000000000002'); set role authenticated;
select tests.throws(format($$update public.blind_sheets set facts='{"title":"y"}' where id=%L$$, :'s1'), '42501', 'member cannot change approved figures');
update public.blind_sheets set summary='Otro texto', status='approved' where id = :'s1';
select tests.ok((select status='draft' and facts is null and approved_by is null and approved_at is null from public.blind_sheets where id=:'s1'), 'any edit goes back to draft, even if it asks to stay approved');
reset role;
select tests.login('a8000000-0000-0000-0000-000000000001'); set role authenticated;
update public.blind_sheets set summary='Texto nuevo', status='approved', facts='{}' where id = :'s1';
select tests.ok((select status='draft' from public.blind_sheets where id=:'s1'), 'not even an administrator edits and approves in one step');
reset role;

select tests.login('a8000000-0000-0000-0000-000000000003'); set role authenticated;
select tests.ok((select count(*)=1 from public.blind_sheets), 'viewer reads the sheet');
update public.blind_sheets set summary='hack' where id=:'s1';
select tests.ok((select summary <> 'hack' from public.blind_sheets where id=:'s1'), 'viewer cannot edit');
select tests.throws(format($$insert into public.blind_sheets(org_id,asset_id) values (%L,%L)$$, :'org_b', :'a2'), '42501', 'viewer cannot create');
reset role;
select tests.login('a8000000-0000-0000-0000-000000000004'); set role authenticated;
select tests.ok((select count(*)=0 from public.blind_sheets), 'another organisation sees nothing');
select tests.throws(format($$insert into public.blind_sheets(org_id,asset_id) values (%L,%L)$$, :'org_x', :'a2'), '23503', 'a sheet cannot point to an asset of another organisation');
reset role;
set role anon;
select tests.throws($$select * from public.blind_sheets$$, '42501', 'visitors have no access');
reset role;
\o
\set QUIET 0
select n, case when ok then 'PASS' else 'FAIL' end as result, name, detail from tests.results order by n;
select count(*) filter (where ok) as passed, count(*) filter (where not ok) as failed from tests.results;
do $$ begin if exists (select 1 from tests.results where not ok) then raise exception 'TEST FAILURES'; end if; end $$;
