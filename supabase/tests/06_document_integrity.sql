-- Tests for migration 0007: who uploaded a document, when, and its fingerprint cannot be rewritten
-- by anyone who works through the application or its API. Reuses the tests.* helpers.
\set ON_ERROR_STOP 1
\set QUIET 1
\o /dev/null
truncate tests.results;

insert into auth.users(id, email, raw_user_meta_data) values
 ('f1000000-0000-0000-0000-000000000001','owner@d.test','{}'),
 ('f1000000-0000-0000-0000-000000000002','member@d.test','{}'),
 ('f1000000-0000-0000-0000-000000000003','viewer@d.test','{}');
select tests.login('f1000000-0000-0000-0000-000000000001'); set role authenticated;
select public.create_organization('Docs Advisors','docs-adv') as org_d \gset
insert into public.memberships(org_id,user_id,role) values
 (:'org_d','f1000000-0000-0000-0000-000000000002','member'),
 (:'org_d','f1000000-0000-0000-0000-000000000003','viewer');
reset role;

-- A member registers a document pretending to be someone else, on another date.
select tests.login('f1000000-0000-0000-0000-000000000002'); set role authenticated;
insert into public.documents(org_id,name,storage_path,mime_type,size_bytes,sha256,uploaded_by,created_at)
  values (:'org_d','im.pdf',:'org_d' || '/1/im.pdf','application/pdf',10,repeat('a',64),'f1000000-0000-0000-0000-000000000001','2020-01-01') returning id as doc \gset
select tests.ok((select uploaded_by from public.documents where id = :'doc') = 'f1000000-0000-0000-0000-000000000002', 'author is the signed-in person, whatever was sent');
select tests.ok((select created_at from public.documents where id = :'doc') > now() - interval '1 minute', 'date is set by the database, whatever was sent');
insert into storage.objects(bucket_id, name) values ('documents', :'org_d' || '/1/im.pdf');
reset role;

-- Not even the owner can rewrite the evidence.
select tests.login('f1000000-0000-0000-0000-000000000001'); set role authenticated;
select tests.throws(format($$update public.documents set sha256 = repeat('b',64) where id = %L$$, :'doc'), '42501', 'owner cannot change the fingerprint');
select tests.throws(format($$update public.documents set created_at = now() where id = %L$$, :'doc'), '42501', 'owner cannot change the date');
select tests.throws(format($$update public.documents set uploaded_by = null where id = %L$$, :'doc'), '42501', 'owner cannot change the author');
select tests.throws(format($$update public.documents set storage_path = org_id || '/2/x.pdf' where id = %L$$, :'doc'), '42501', 'owner cannot point the record at another file');
select tests.throws(format($$update public.documents set size_bytes = 11 where id = %L$$, :'doc'), '42501', 'owner cannot change the size');
update public.documents set name = 'renamed.pdf' where id = :'doc';
select tests.ok((select name from public.documents where id = :'doc') = 'renamed.pdf', 'renaming still works');
-- A stored file cannot be overwritten or moved: no UPDATE policy applies to it.
update storage.objects set name = :'org_d' || '/1/other.pdf' where name = :'org_d' || '/1/im.pdf';
select tests.ok(tests.n(format($$select 1 from storage.objects where name = %L$$, :'org_d' || '/1/im.pdf')) = 1, 'owner cannot replace or move a stored file');
reset role;

select tests.login('f1000000-0000-0000-0000-000000000003'); set role authenticated;
select tests.ok(tests.n(format($$select 1 from public.documents where id = %L and sha256 = repeat('a',64)$$, :'doc')) = 1, 'viewer can read the record');
select tests.throws(format($$insert into public.documents(org_id,name,storage_path,mime_type,size_bytes) values (%L,'v.pdf',%L,'application/pdf',10)$$, :'org_d', :'org_d' || '/3/v.pdf'), '42501', 'viewer still cannot register documents');
reset role;

-- When the author's account is removed the record survives without a name.
delete from auth.users where id = 'f1000000-0000-0000-0000-000000000002';
select tests.ok((select uploaded_by is null and sha256 = repeat('a',64) from public.documents where id = :'doc'), 'removing an account keeps the document and its fingerprint');

\o
\set QUIET 0
select n, case when ok then 'PASS' else 'FAIL' end as result, name, detail from tests.results order by n;
select count(*) filter (where ok) as passed, count(*) filter (where not ok) as failed from tests.results;
do $$ begin if exists (select 1 from tests.results where not ok) then raise exception 'TEST FAILURES'; end if; end $$;
