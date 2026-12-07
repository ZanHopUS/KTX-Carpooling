-- Upgrade the previously manual production schema after v1_workflows.
-- Definitions and grants were captured in tests/fixtures/production-*-20261207.json.
begin;

-- A single trigger owns profile creation, including non-privileged signup fields.
drop trigger if exists on_auth_user_created on auth.users;

-- ktx_rate_trip locks the recipient profile and owns rating aggregates.
drop trigger if exists ratings_update_profile_statistics on public.ratings;

-- Retire legacy mutation endpoints: they bypass the new state machine and use a
-- different lock order. Revoking PUBLIC is essential (anon inherits PUBLIC).
do $$ declare f record; begin
  for f in select oid::regprocedure as signature from pg_proc
    where pronamespace='public'::regnamespace and proname in
      ('accept_trip_request','cancel_trip','expire_unfilled_trips','can_rate_trip',
       'handle_new_user','update_rating_statistics','set_updated_at','update_updated_at_column')
  loop
    execute format('alter function %s set search_path=public,pg_temp',f.signature);
    execute format('revoke execute on function %s from public,anon,authenticated',f.signature);
  end loop;
end $$;
revoke execute on function public.is_admin(),public.is_verified_user() from public,anon;
grant execute on function public.is_admin(),public.is_verified_user() to authenticated;

-- Auxiliary tables have no direct browser write workflow in the MVP.
revoke insert,update,delete on public.cancellations,public.return_trip_requests,
  public.contact_logs,public.verified_student_records,public.locations,public.routes,
  public.route_prices,public.pricing_rules from public,anon,authenticated;

commit;
