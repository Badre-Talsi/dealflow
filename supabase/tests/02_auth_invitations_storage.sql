-- Tests for migration 0002 (runs after 01, reuses the tests.* helpers).
\set ON_ERROR_STOP 1
\set QUIET 1
\o /dev/null
truncate tests.results;

insert into auth.users(id, email, raw_user_meta_data) values
 ('c0000000-0000-0000-0000-000000000001','owner@c.test','{"full_name":"Olga Owner","locale":"en"}'),
 ('c0000000-0000-0000-0000-000000000002','new.hire@c.test','{}'),
 ('c0000000-0000-0000-0000-000000000003','intruder@x.test','{}'),
 ('c0000000-0000-0000-0000-000000000004','viewer@c.test','{}');
select tests.ok((select full_name from public.profiles where id='c0000000-0000-0000-0000-000000000001') = 'Olga Owner', 'profile created on signup with name');
select tests.ok((select locale from public.profiles where id='c0000000-0000-0000-0000-000000000001') = 'en', 'profile keeps signup locale');
select tests.ok((select email::text from public.profiles where id='c0000000-0000-0000-0000-000000000001') = 'owner@c.test', 'profile stores work email');

select tests.login('c0000000-0000-0000-0000-000000000001'); set role authenticated;
select public.create_organization('Costa Advisors','costa-adv') as org_c \gset
select public.create_invitation(:'org_c','New.Hire@c.test','member') as tok \gset
select public.create_invitation(:'org_c','viewer@c.test','viewer') as tok_viewer \gset
select tests.ok(tests.n('select 1 from public.invitations') = 2, 'admin sees pending invitations');
select tests.ok(not exists (select 1 from public.invitations where token_hash = :'tok'), 'raw token is never stored');
select tests.throws(format($$select public.create_invitation(%L,'x@c.test','owner')$$, :'org_c'), '22023', 'cannot invite as owner');
select tests.throws(format($$select public.create_invitation(%L,'not-an-email','member')$$, :'org_c'), '22023', 'invalid email rejected');
select tests.throws(format($$select public.create_invitation(%L,'third@c.test','member')$$, :'org_c'), 'DF003', 'pending invites count toward user limit');
select tests.ok(tests.n('select 1 from public.my_organizations') = 1, 'my_organizations lists own org only');
reset role;

-- Outsider
select tests.login('c0000000-0000-0000-0000-000000000003'); set role authenticated;
select tests.throws(format($$select public.create_invitation(%L,'me@x.test','admin')$$, :'org_c'), '42501', 'outsider cannot create invitations');
select tests.ok(tests.n('select 1 from public.invitations') = 0, 'outsider cannot list invitations');
select tests.throws(format($$select public.accept_invitation(%L)$$, :'tok'), 'DF011', 'invitation bound to invited email');
select tests.throws($$select public.accept_invitation('forged-token')$$, 'DF010', 'forged token rejected');
select tests.ok(tests.n('select 1 from public.my_organizations') = 0, 'outsider has no organizations');
reset role;

-- Invitee
select tests.login('c0000000-0000-0000-0000-000000000002'); set role authenticated;
select tests.ok(public.accept_invitation(:'tok') = :'org_c'::uuid, 'invitee joins with matching email');
select tests.ok((select role::text from public.my_organizations) = 'member', 'invitee gets invited role');
select tests.throws(format($$select public.accept_invitation(%L)$$, :'tok'), 'DF010', 'invitation cannot be reused');
select tests.throws(format($$select public.create_invitation(%L,'z@c.test','member')$$, :'org_c'), '42501', 'member cannot invite');
reset role;

-- Ownership protection: promote invitee to admin (by owner), then admin tries to demote the owner
select tests.login('c0000000-0000-0000-0000-000000000001'); set role authenticated;
update public.memberships set role = 'admin' where user_id = 'c0000000-0000-0000-0000-000000000002';
reset role;
select tests.login('c0000000-0000-0000-0000-000000000002'); set role authenticated;
select tests.throws($$update public.memberships set role='member' where user_id='c0000000-0000-0000-0000-000000000001'$$, '42501', 'admin cannot demote owner');
select tests.throws($$update public.memberships set role='owner' where user_id='c0000000-0000-0000-0000-000000000002'$$, '42501', 'admin cannot self-promote to owner');
select tests.throws($$delete from public.memberships where user_id='c0000000-0000-0000-0000-000000000001'$$, '42501', 'admin cannot remove owner');
reset role;
select tests.login('c0000000-0000-0000-0000-000000000001'); set role authenticated;
update public.memberships set role = 'member' where user_id = 'c0000000-0000-0000-0000-000000000002';
reset role;

-- Expired invitation
update public.invitations set expires_at = now() - interval '1 minute' where email = 'viewer@c.test';
select tests.login('c0000000-0000-0000-0000-000000000004'); set role authenticated;
select tests.throws(format($$select public.accept_invitation(%L)$$, :'tok_viewer'), 'DF010', 'expired invitation rejected');
reset role;

-- Storage
select tests.login('c0000000-0000-0000-0000-000000000001'); set role authenticated;
insert into storage.objects(bucket_id, name) values ('documents', :'org_c' || '/doc1/im.pdf');
select tests.throws($$insert into storage.objects(bucket_id, name) values ('documents', 'no-org/im.pdf')$$, '42501', 'upload outside org folder rejected');
reset role;
select tests.login('c0000000-0000-0000-0000-000000000003'); set role authenticated;
select tests.ok(tests.n('select 1 from storage.objects') = 0, 'outsider cannot see org files');
select tests.throws(format($$insert into storage.objects(bucket_id, name) values ('documents', %L)$$, :'org_c' || '/x/evil.pdf'), '42501', 'outsider cannot upload into org folder');
reset role;
select tests.login('c0000000-0000-0000-0000-000000000002'); set role authenticated;
select tests.ok(tests.n('select 1 from storage.objects') = 1, 'member can see org files');
delete from storage.objects;
reset role;
select tests.ok((select count(*) from storage.objects) = 1, 'member cannot delete files (admin only)');

select tests.login('c0000000-0000-0000-0000-000000000002'); set role authenticated;
select tests.throws($$update public.profiles set email='ceo@c.test' where id='c0000000-0000-0000-0000-000000000002'$$, '42501', 'user cannot change displayed email');
update public.profiles set full_name = 'New Hire' where id = 'c0000000-0000-0000-0000-000000000002';
reset role;
select tests.ok((select full_name from public.profiles where id='c0000000-0000-0000-0000-000000000002') = 'New Hire', 'user can edit own name');
select tests.login(null); set role anon;
select tests.throws('select * from public.invitations', '42501', 'anon cannot read invitations');
reset role;

\o
\set QUIET 0
select n, case when ok then 'PASS' else 'FAIL' end as result, name, detail from tests.results order by n;
select count(*) filter (where ok) as passed, count(*) filter (where not ok) as failed from tests.results;
do $$ begin if exists (select 1 from tests.results where not ok) then raise exception 'TEST FAILURES'; end if; end $$;
