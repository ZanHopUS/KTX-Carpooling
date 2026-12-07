-- READ ONLY: run with the project owner's SQL access before reviewing the existing-database upgrade.
-- Returns schema/configuration and aggregate counts only. No names, email addresses or object paths.
begin transaction read only;

select current_database() as database_name, current_setting('server_version') as postgres_version;

select table_name,column_name,data_type,udt_name,is_nullable,column_default
from information_schema.columns
where table_schema='public' and table_name in
  ('profiles','trips','trip_requests','messages','ratings','vehicles','document_verifications','notifications','trip_reports','locations','routes','admin_actions')
order by table_name,ordinal_position;

select p.proname,pg_get_function_identity_arguments(p.oid) as arguments,p.prosecdef as security_definer,
  p.provolatile,p.proacl as privileges,p.proconfig as settings
from pg_proc p join pg_namespace n on n.oid=p.pronamespace
where n.nspname='public' order by p.proname;

select n.nspname as schema_name,c.relname as table_name,t.tgname,pg_get_triggerdef(t.oid) as definition,
  pn.nspname as function_schema,p.proname as function_name
from pg_trigger t join pg_class c on c.oid=t.tgrelid join pg_namespace n on n.oid=c.relnamespace
join pg_proc p on p.oid=t.tgfoid join pg_namespace pn on pn.oid=p.pronamespace
where not t.tgisinternal and n.nspname in ('public','auth') order by n.nspname,c.relname,t.tgname;

select n.nspname,c.relname,c.relrowsecurity
from pg_class c join pg_namespace n on n.oid=c.relnamespace
where n.nspname='public' and c.relkind='r' order by c.relname;
select tablename,policyname,roles,cmd,qual,with_check from pg_policies
where schemaname='public' or (schemaname='storage' and tablename='objects') order by schemaname,tablename,policyname;
select grantee,table_name,privilege_type from information_schema.role_table_grants
where table_schema='public' and grantee in ('anon','authenticated','PUBLIC') order by table_name,grantee,privilege_type;
select grantee,table_name,column_name,privilege_type from information_schema.column_privileges
where table_schema='public' and grantee in ('anon','authenticated','PUBLIC') and privilege_type in ('INSERT','UPDATE') order by table_name,column_name;

select id,public,file_size_limit,allowed_mime_types from storage.buckets order by id;
select schemaname,tablename,pubname from pg_publication_tables order by pubname,schemaname,tablename;

select account_status,verification_status,role,count(*) as profiles from public.profiles group by 1,2,3;
select count(*) as auth_without_profile from auth.users u left join public.profiles p on p.id=u.id where p.id is null;
select status,count(*) as trips from public.trips group by status;
select status,count(*) as requests from public.trip_requests group by status;
select count(*) as mismatched_accepted_request from public.trips t join public.trip_requests r on r.id=t.accepted_request_id
where r.trip_id<>t.id or r.passenger_id is distinct from t.accepted_passenger_id;
select count(*) as trips_with_multiple_accepted_requests from
  (select trip_id from public.trip_requests where status::text='accepted' group by trip_id having count(*)>1) bad;
select status,document_type,count(*) as documents from public.document_verifications group by 1,2;
select area_code,institution_type,campus_name,count(*) as locations from public.locations group by 1,2,3;
select status,provider,count(*) as routes from public.routes group by 1,2;

commit;
