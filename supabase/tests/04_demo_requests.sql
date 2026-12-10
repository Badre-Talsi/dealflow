\set ON_ERROR_STOP 1
\set QUIET 1
\o /dev/null
truncate tests.results;
set role anon;
select public.submit_demo_request('Ana', 'Ana@Example.test', 'Ibérica', 'Broker hotelero', 'es');
reset role;
select tests.ok(tests.n('select 1 from public.demo_requests where email = ''ana@example.test''') = 1, 'anon can submit a demo request (email normalised)');
set role anon;
select tests.throws('select public.submit_demo_request(''Ana'',''ana@example.test'',''Ibérica'','''',''es'')', 'DF020', 'same email throttled for 10 minutes');
select tests.throws('select public.submit_demo_request(''X'',''not-an-email'',''Co'','''',''es'')', '23514', 'invalid email rejected');
select tests.throws('select public.submit_demo_request('''',''b@example.test'',''Co'','''',''es'')', '23514', 'empty name rejected');
select tests.throws('select count(*) from public.demo_requests', '42501', 'anon cannot read demo requests');
select tests.throws('insert into public.demo_requests(name,email,company) values (''a'',''c@example.test'',''b'')', '42501', 'anon cannot insert directly');
reset role;
set role authenticated;
select tests.throws('select count(*) from public.demo_requests', '42501', 'signed-in users cannot read demo requests');
reset role;
\o
\set QUIET 0
select n, case when ok then 'PASS' else 'FAIL' end as result, name, detail from tests.results order by n;
select count(*) filter (where ok) as passed, count(*) filter (where not ok) as failed from tests.results;
do $$ begin if exists (select 1 from tests.results where not ok) then raise exception 'TEST FAILURES'; end if; end $$;
