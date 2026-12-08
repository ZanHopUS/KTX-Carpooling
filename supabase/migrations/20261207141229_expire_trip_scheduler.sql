-- Supabase may grant authenticated EXECUTE through default privileges when a
-- function is created. Trigger handlers and scheduler must revoke it explicitly.
begin;
revoke execute on function public.ktx_new_user(),public.ktx_prepare_trip(),
  public.ktx_notify_message(),public.ktx_expire_open_trips() from public,anon,authenticated;
grant execute on function public.ktx_expire_open_trips() to service_role;

create extension if not exists pg_cron with schema pg_catalog;
grant usage on schema cron to postgres;
grant all privileges on all tables in schema cron to postgres;
-- Never expose scheduler control to browser roles.
revoke all on schema cron from public,anon,authenticated;
select cron.schedule('ktx-expire-open-trips','*/5 * * * *',
  'select public.ktx_expire_open_trips();');
commit;
