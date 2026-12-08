-- Fresh-install baseline reconstructed from docs/database/evidence-20260922.md.
-- Review and test on an empty Supabase instance before applying. Never replaces existing tables.
begin;
do $$ begin create type public.account_status as enum ('active', 'suspended', 'banned', 'pending'); exception when duplicate_object then null; end $$;
do $$ begin create type public.cancellation_reason as enum ('no_passenger', 'driver_cancelled', 'passenger_cancelled', 'schedule_changed', 'vehicle_problem', 'weather', 'other'); exception when duplicate_object then null; end $$;
do $$ begin create type public.document_type as enum ('dorm_card', 'vehicle_registration'); exception when duplicate_object then null; end $$;
do $$ begin create type public.location_type as enum ('dormitory', 'university'); exception when duplicate_object then null; end $$;
do $$ begin create type public.notification_type as enum ('trip_created', 'trip_request_received', 'trip_request_accepted', 'trip_request_rejected', 'trip_cancelled', 'trip_expired', 'trip_starting', 'late_reminder', 'return_trip_request', 'return_trip_accepted', 'return_trip_rejected', 'rating_available', 'verification_result', 'phone_shared', 'system'); exception when duplicate_object then null; end $$;
do $$ begin create type public.report_status as enum ('pending', 'reviewing', 'resolved', 'rejected'); exception when duplicate_object then null; end $$;
do $$ begin create type public.return_request_status as enum ('pending', 'accepted', 'rejected', 'cancelled', 'expired'); exception when duplicate_object then null; end $$;
do $$ begin create type public.route_status as enum ('active', 'inactive'); exception when duplicate_object then null; end $$;
do $$ begin create type public.travel_mode as enum ('motorcycle'); exception when duplicate_object then null; end $$;
do $$ begin create type public.trip_request_status as enum ('pending', 'accepted', 'rejected', 'cancelled', 'expired'); exception when duplicate_object then null; end $$;
do $$ begin create type public.trip_status as enum ('open', 'full', 'expired', 'in_progress', 'completed', 'cancelled'); exception when duplicate_object then null; end $$;
do $$ begin create type public.user_role as enum ('user', 'admin'); exception when duplicate_object then null; end $$;
do $$ begin create type public.vehicle_type as enum ('motorbike', 'electric_motorbike', 'other'); exception when duplicate_object then null; end $$;
do $$ begin create type public.verification_status as enum ('unverified', 'pending', 'verified', 'rejected', 'expired'); exception when duplicate_object then null; end $$;

create table if not exists public.admin_actions (
  id uuid not null default gen_random_uuid(),
  admin_id uuid not null,
  action_type text not null,
  target_table text,
  target_id uuid,
  old_data jsonb,
  new_data jsonb,
  note text,
  created_at timestamp with time zone not null default now()
);

create table if not exists public.cancellations (
  id uuid not null default gen_random_uuid(),
  trip_id uuid,
  trip_request_id uuid,
  cancelled_by uuid not null,
  reason public.cancellation_reason not null,
  note text,
  created_at timestamp with time zone not null default now()
);

create table if not exists public.contact_logs (
  id uuid not null default gen_random_uuid(),
  trip_id uuid not null,
  requester_id uuid not null,
  target_user_id uuid not null,
  contact_type text not null default 'phone'::text,
  messenger_message_id text,
  created_at timestamp with time zone not null default now()
);

create table if not exists public.document_verifications (
  id uuid not null default gen_random_uuid(),
  user_id uuid not null,
  vehicle_id uuid,
  document_type public.document_type not null,
  document_url text not null,
  ocr_data jsonb,
  extracted_full_name text,
  extracted_date_of_birth date,
  extracted_student_id text,
  extracted_university text,
  extracted_license_plate text,
  extracted_vehicle_type text,
  extracted_vehicle_color text,
  matching_result jsonb,
  status public.verification_status not null default 'pending'::verification_status,
  rejection_reason text,
  reviewed_by uuid,
  reviewed_at timestamp with time zone,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now()
);

create table if not exists public.locations (
  id uuid not null default gen_random_uuid(),
  name text not null,
  address text not null,
  latitude double precision,
  longitude double precision,
  area_code text,
  is_predefined boolean not null default true,
  is_active boolean not null default true,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now(),
  institution_type text,
  campus_name text,
  source_url text,
  verification_status text default 'pending'::text,
  verified_at timestamp with time zone
);

create table if not exists public.notifications (
  id uuid not null default gen_random_uuid(),
  user_id uuid not null,
  type public.notification_type not null,
  title text not null,
  content text not null,
  related_trip_id uuid,
  related_request_id uuid,
  is_read boolean not null default false,
  sent_to_messenger boolean not null default false,
  messenger_message_id text,
  created_at timestamp with time zone not null default now()
);

create table if not exists public.pricing_rules (
  id uuid not null default gen_random_uuid(),
  name text not null,
  base_fare integer not null default 0,
  price_per_km integer not null default 0,
  minimum_fare integer not null default 0,
  maximum_fare integer,
  rounding_unit integer not null default 1000,
  effective_from timestamp with time zone not null default now(),
  effective_to timestamp with time zone,
  is_active boolean not null default true,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now(),
  code character varying
);

create table if not exists public.profiles (
  id uuid not null,
  full_name text not null,
  student_id text,
  email text,
  phone text,
  university text,
  date_of_birth date,
  avatar_url text,
  role public.user_role not null default 'user'::user_role,
  account_status public.account_status not null default 'pending'::account_status,
  verification_status public.verification_status not null default 'unverified'::verification_status,
  dorm_area text,
  dorm_building text,
  dorm_room text,
  dorm_status text,
  messenger_user_id text,
  average_rating numeric not null default 0,
  rating_count integer not null default 0,
  completed_trip_count integer not null default 0,
  cancelled_trip_count integer not null default 0,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now()
);

create table if not exists public.ratings (
  id uuid not null default gen_random_uuid(),
  trip_id uuid not null,
  from_user_id uuid not null,
  to_user_id uuid not null,
  score integer not null,
  comment text,
  available_at timestamp with time zone not null,
  created_at timestamp with time zone not null default now()
);

create table if not exists public.return_trip_requests (
  id uuid not null default gen_random_uuid(),
  original_trip_id uuid not null,
  passenger_id uuid not null,
  driver_id uuid not null,
  status public.return_request_status not null default 'pending'::return_request_status,
  requested_at timestamp with time zone not null default now(),
  responded_at timestamp with time zone,
  response_note text,
  messenger_message_id text,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now()
);

create table if not exists public.route_prices (
  id uuid not null default gen_random_uuid(),
  route_id uuid not null,
  pricing_rule_id uuid,
  suggested_price integer not null,
  currency text not null default 'VND'::text,
  is_active boolean not null default true,
  calculated_at timestamp with time zone not null default now(),
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now()
);

create table if not exists public.routes (
  id uuid not null default gen_random_uuid(),
  start_location_id uuid not null,
  destination_location_id uuid not null,
  travel_mode public.travel_mode not null default 'motorcycle'::travel_mode,
  distance_meters integer not null,
  duration_seconds integer not null,
  provider text,
  provider_route_id text,
  route_geometry jsonb,
  status public.route_status not null default 'active'::route_status,
  calculated_at timestamp with time zone not null default now(),
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now(),
  route_code text
);

create table if not exists public.trip_reports (
  id uuid not null default gen_random_uuid(),
  trip_id uuid not null,
  reporter_id uuid not null,
  reported_user_id uuid not null,
  reason text not null,
  description text,
  status public.report_status not null default 'pending'::report_status,
  reviewed_by uuid,
  reviewed_at timestamp with time zone,
  resolution_note text,
  created_at timestamp with time zone not null default now()
);

create table if not exists public.trip_requests (
  id uuid not null default gen_random_uuid(),
  trip_id uuid not null,
  passenger_id uuid not null,
  message text,
  status public.trip_request_status not null default 'pending'::trip_request_status,
  responded_at timestamp with time zone,
  responded_by uuid,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now()
);

create table if not exists public.trips (
  id uuid not null default gen_random_uuid(),
  driver_id uuid not null,
  vehicle_id uuid not null,
  route_id uuid not null,
  pickup_location_id uuid not null,
  trip_date date not null,
  departure_time time without time zone not null,
  class_start_time time without time zone not null,
  class_end_time time without time zone not null,
  distance_meters_snapshot integer not null,
  duration_seconds_snapshot integer not null,
  price_snapshot integer not null,
  currency text not null default 'VND'::text,
  note text,
  status public.trip_status not null default 'open'::trip_status,
  accepted_passenger_id uuid,
  accepted_request_id uuid,
  cancelled_by uuid,
  cancelled_at timestamp with time zone,
  cancellation_reason public.cancellation_reason,
  cancellation_note text,
  expired_at timestamp with time zone,
  started_at timestamp with time zone,
  completed_at timestamp with time zone,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now(),
  date date,
  pickup_time text,
  pickup_area text,
  pickup_building text,
  pickup_point text,
  destination_university text,
  destination_campus text,
  destination_building text,
  distance_km numeric,
  suggested_price numeric,
  available_seats integer not null default 1,
  payment_method text default 'CASH'::text,
  notes text
);

create table if not exists public.vehicles (
  id uuid not null default gen_random_uuid(),
  owner_id uuid not null,
  vehicle_type public.vehicle_type not null,
  brand text,
  model text,
  license_plate text not null,
  color text,
  registration_document_url text,
  verification_status public.verification_status not null default 'unverified'::verification_status,
  verification_note text,
  verified_by uuid,
  verified_at timestamp with time zone,
  is_active boolean not null default true,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now()
);

create table if not exists public.verified_student_records (
  id uuid not null default gen_random_uuid(),
  full_name text not null,
  date_of_birth date not null,
  university text not null,
  student_id text,
  dorm_area text,
  dorm_building text,
  is_active boolean not null default true,
  imported_by uuid,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now()
);

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.admin_actions'::regclass and conname = 'admin_actions_pkey') then alter table public.admin_actions add constraint admin_actions_pkey PRIMARY KEY (id); end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.cancellations'::regclass and conname = 'cancellation_target_required') then alter table public.cancellations add constraint cancellation_target_required CHECK (((trip_id IS NOT NULL) OR (trip_request_id IS NOT NULL))); end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.cancellations'::regclass and conname = 'cancellations_pkey') then alter table public.cancellations add constraint cancellations_pkey PRIMARY KEY (id); end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.contact_logs'::regclass and conname = 'contact_logs_pkey') then alter table public.contact_logs add constraint contact_logs_pkey PRIMARY KEY (id); end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.contact_logs'::regclass and conname = 'contact_users_different') then alter table public.contact_logs add constraint contact_users_different CHECK ((requester_id <> target_user_id)); end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.document_verifications'::regclass and conname = 'document_vehicle_required') then alter table public.document_verifications add constraint document_vehicle_required CHECK ((((document_type = 'vehicle_registration'::document_type) AND (vehicle_id IS NOT NULL)) OR ((document_type = 'dorm_card'::document_type) AND (vehicle_id IS NULL)))); end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.document_verifications'::regclass and conname = 'document_verifications_pkey') then alter table public.document_verifications add constraint document_verifications_pkey PRIMARY KEY (id); end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.locations'::regclass and conname = 'locations_institution_type_check') then alter table public.locations add constraint locations_institution_type_check CHECK ((institution_type = ANY (ARRAY['university'::text, 'university_school'::text, 'university_branch'::text, 'college'::text, 'academy'::text, 'representative_office'::text, 'dormitory'::text, 'other'::text]))); end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.locations'::regclass and conname = 'locations_pkey') then alter table public.locations add constraint locations_pkey PRIMARY KEY (id); end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.locations'::regclass and conname = 'locations_verification_status_check') then alter table public.locations add constraint locations_verification_status_check CHECK ((verification_status = ANY (ARRAY['pending'::text, 'needs_review'::text, 'verified'::text, 'rejected'::text]))); end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.notifications'::regclass and conname = 'notifications_pkey') then alter table public.notifications add constraint notifications_pkey PRIMARY KEY (id); end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.pricing_rules'::regclass and conname = 'pricing_rules_base_fare_check') then alter table public.pricing_rules add constraint pricing_rules_base_fare_check CHECK ((base_fare >= 0)); end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.pricing_rules'::regclass and conname = 'pricing_rules_check') then alter table public.pricing_rules add constraint pricing_rules_check CHECK (((maximum_fare IS NULL) OR (maximum_fare >= minimum_fare))); end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.pricing_rules'::regclass and conname = 'pricing_rules_minimum_fare_check') then alter table public.pricing_rules add constraint pricing_rules_minimum_fare_check CHECK ((minimum_fare >= 0)); end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.pricing_rules'::regclass and conname = 'pricing_rules_pkey') then alter table public.pricing_rules add constraint pricing_rules_pkey PRIMARY KEY (id); end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.pricing_rules'::regclass and conname = 'pricing_rules_price_per_km_check') then alter table public.pricing_rules add constraint pricing_rules_price_per_km_check CHECK ((price_per_km >= 0)); end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.pricing_rules'::regclass and conname = 'pricing_rules_rounding_unit_check') then alter table public.pricing_rules add constraint pricing_rules_rounding_unit_check CHECK ((rounding_unit > 0)); end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.profiles'::regclass and conname = 'profiles_average_rating_check') then alter table public.profiles add constraint profiles_average_rating_check CHECK (((average_rating >= (0)::numeric) AND (average_rating <= (5)::numeric))); end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.profiles'::regclass and conname = 'profiles_cancelled_trip_count_check') then alter table public.profiles add constraint profiles_cancelled_trip_count_check CHECK ((cancelled_trip_count >= 0)); end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.profiles'::regclass and conname = 'profiles_completed_trip_count_check') then alter table public.profiles add constraint profiles_completed_trip_count_check CHECK ((completed_trip_count >= 0)); end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.profiles'::regclass and conname = 'profiles_pkey') then alter table public.profiles add constraint profiles_pkey PRIMARY KEY (id); end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.profiles'::regclass and conname = 'profiles_rating_count_check') then alter table public.profiles add constraint profiles_rating_count_check CHECK ((rating_count >= 0)); end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.ratings'::regclass and conname = 'one_rating_per_trip_user') then alter table public.ratings add constraint one_rating_per_trip_user UNIQUE (trip_id, from_user_id); end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.ratings'::regclass and conname = 'rating_not_self') then alter table public.ratings add constraint rating_not_self CHECK ((from_user_id <> to_user_id)); end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.ratings'::regclass and conname = 'ratings_pkey') then alter table public.ratings add constraint ratings_pkey PRIMARY KEY (id); end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.ratings'::regclass and conname = 'ratings_score_check') then alter table public.ratings add constraint ratings_score_check CHECK (((score >= 1) AND (score <= 5))); end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.return_trip_requests'::regclass and conname = 'one_return_request_per_trip') then alter table public.return_trip_requests add constraint one_return_request_per_trip UNIQUE (original_trip_id, passenger_id); end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.return_trip_requests'::regclass and conname = 'return_driver_passenger_different') then alter table public.return_trip_requests add constraint return_driver_passenger_different CHECK ((driver_id <> passenger_id)); end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.return_trip_requests'::regclass and conname = 'return_trip_requests_pkey') then alter table public.return_trip_requests add constraint return_trip_requests_pkey PRIMARY KEY (id); end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.route_prices'::regclass and conname = 'route_prices_pkey') then alter table public.route_prices add constraint route_prices_pkey PRIMARY KEY (id); end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.route_prices'::regclass and conname = 'route_prices_suggested_price_check') then alter table public.route_prices add constraint route_prices_suggested_price_check CHECK ((suggested_price >= 0)); end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.routes'::regclass and conname = 'routes_different_locations') then alter table public.routes add constraint routes_different_locations CHECK ((start_location_id <> destination_location_id)); end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.routes'::regclass and conname = 'routes_distance_meters_check') then alter table public.routes add constraint routes_distance_meters_check CHECK ((distance_meters > 0)); end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.routes'::regclass and conname = 'routes_duration_seconds_check') then alter table public.routes add constraint routes_duration_seconds_check CHECK ((duration_seconds > 0)); end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.routes'::regclass and conname = 'routes_pkey') then alter table public.routes add constraint routes_pkey PRIMARY KEY (id); end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.routes'::regclass and conname = 'routes_unique_pair') then alter table public.routes add constraint routes_unique_pair UNIQUE (start_location_id, destination_location_id, travel_mode); end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.trip_reports'::regclass and conname = 'report_users_different') then alter table public.trip_reports add constraint report_users_different CHECK ((reporter_id <> reported_user_id)); end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.trip_reports'::regclass and conname = 'trip_reports_pkey') then alter table public.trip_reports add constraint trip_reports_pkey PRIMARY KEY (id); end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.trip_requests'::regclass and conname = 'passenger_cannot_be_driver') then alter table public.trip_requests add constraint passenger_cannot_be_driver CHECK ((passenger_id IS NOT NULL)); end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.trip_requests'::regclass and conname = 'trip_requests_pkey') then alter table public.trip_requests add constraint trip_requests_pkey PRIMARY KEY (id); end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.trips'::regclass and conname = 'pickup_must_exist') then alter table public.trips add constraint pickup_must_exist CHECK ((pickup_location_id IS NOT NULL)); end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.trips'::regclass and conname = 'trips_distance_meters_snapshot_check') then alter table public.trips add constraint trips_distance_meters_snapshot_check CHECK ((distance_meters_snapshot > 0)); end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.trips'::regclass and conname = 'trips_duration_seconds_snapshot_check') then alter table public.trips add constraint trips_duration_seconds_snapshot_check CHECK ((duration_seconds_snapshot > 0)); end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.trips'::regclass and conname = 'trips_pkey') then alter table public.trips add constraint trips_pkey PRIMARY KEY (id); end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.trips'::regclass and conname = 'trips_price_snapshot_check') then alter table public.trips add constraint trips_price_snapshot_check CHECK ((price_snapshot >= 0)); end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.trips'::regclass and conname = 'valid_class_time') then alter table public.trips add constraint valid_class_time CHECK ((class_end_time > class_start_time)); end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.vehicles'::regclass and conname = 'vehicles_pkey') then alter table public.vehicles add constraint vehicles_pkey PRIMARY KEY (id); end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.verified_student_records'::regclass and conname = 'verified_student_records_pkey') then alter table public.verified_student_records add constraint verified_student_records_pkey PRIMARY KEY (id); end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.admin_actions'::regclass and conname = 'admin_actions_admin_id_fkey') then alter table public.admin_actions add constraint admin_actions_admin_id_fkey FOREIGN KEY (admin_id) REFERENCES profiles(id) ON DELETE RESTRICT; end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.cancellations'::regclass and conname = 'cancellations_cancelled_by_fkey') then alter table public.cancellations add constraint cancellations_cancelled_by_fkey FOREIGN KEY (cancelled_by) REFERENCES profiles(id) ON DELETE RESTRICT; end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.cancellations'::regclass and conname = 'cancellations_trip_id_fkey') then alter table public.cancellations add constraint cancellations_trip_id_fkey FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE SET NULL; end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.cancellations'::regclass and conname = 'cancellations_trip_request_id_fkey') then alter table public.cancellations add constraint cancellations_trip_request_id_fkey FOREIGN KEY (trip_request_id) REFERENCES trip_requests(id) ON DELETE SET NULL; end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.contact_logs'::regclass and conname = 'contact_logs_requester_id_fkey') then alter table public.contact_logs add constraint contact_logs_requester_id_fkey FOREIGN KEY (requester_id) REFERENCES profiles(id) ON DELETE RESTRICT; end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.contact_logs'::regclass and conname = 'contact_logs_target_user_id_fkey') then alter table public.contact_logs add constraint contact_logs_target_user_id_fkey FOREIGN KEY (target_user_id) REFERENCES profiles(id) ON DELETE RESTRICT; end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.contact_logs'::regclass and conname = 'contact_logs_trip_id_fkey') then alter table public.contact_logs add constraint contact_logs_trip_id_fkey FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE; end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.document_verifications'::regclass and conname = 'document_verifications_reviewed_by_fkey') then alter table public.document_verifications add constraint document_verifications_reviewed_by_fkey FOREIGN KEY (reviewed_by) REFERENCES profiles(id) ON DELETE SET NULL; end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.document_verifications'::regclass and conname = 'document_verifications_user_id_fkey') then alter table public.document_verifications add constraint document_verifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE; end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.document_verifications'::regclass and conname = 'document_verifications_vehicle_id_fkey') then alter table public.document_verifications add constraint document_verifications_vehicle_id_fkey FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE; end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.notifications'::regclass and conname = 'notifications_related_request_id_fkey') then alter table public.notifications add constraint notifications_related_request_id_fkey FOREIGN KEY (related_request_id) REFERENCES trip_requests(id) ON DELETE CASCADE; end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.notifications'::regclass and conname = 'notifications_related_trip_id_fkey') then alter table public.notifications add constraint notifications_related_trip_id_fkey FOREIGN KEY (related_trip_id) REFERENCES trips(id) ON DELETE CASCADE; end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.notifications'::regclass and conname = 'notifications_user_id_fkey') then alter table public.notifications add constraint notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE; end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.profiles'::regclass and conname = 'profiles_id_fkey') then alter table public.profiles add constraint profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE; end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.ratings'::regclass and conname = 'ratings_from_user_id_fkey') then alter table public.ratings add constraint ratings_from_user_id_fkey FOREIGN KEY (from_user_id) REFERENCES profiles(id) ON DELETE RESTRICT; end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.ratings'::regclass and conname = 'ratings_to_user_id_fkey') then alter table public.ratings add constraint ratings_to_user_id_fkey FOREIGN KEY (to_user_id) REFERENCES profiles(id) ON DELETE RESTRICT; end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.ratings'::regclass and conname = 'ratings_trip_id_fkey') then alter table public.ratings add constraint ratings_trip_id_fkey FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE; end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.return_trip_requests'::regclass and conname = 'return_trip_requests_driver_id_fkey') then alter table public.return_trip_requests add constraint return_trip_requests_driver_id_fkey FOREIGN KEY (driver_id) REFERENCES profiles(id) ON DELETE RESTRICT; end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.return_trip_requests'::regclass and conname = 'return_trip_requests_original_trip_id_fkey') then alter table public.return_trip_requests add constraint return_trip_requests_original_trip_id_fkey FOREIGN KEY (original_trip_id) REFERENCES trips(id) ON DELETE CASCADE; end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.return_trip_requests'::regclass and conname = 'return_trip_requests_passenger_id_fkey') then alter table public.return_trip_requests add constraint return_trip_requests_passenger_id_fkey FOREIGN KEY (passenger_id) REFERENCES profiles(id) ON DELETE RESTRICT; end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.route_prices'::regclass and conname = 'route_prices_pricing_rule_id_fkey') then alter table public.route_prices add constraint route_prices_pricing_rule_id_fkey FOREIGN KEY (pricing_rule_id) REFERENCES pricing_rules(id) ON DELETE SET NULL; end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.route_prices'::regclass and conname = 'route_prices_route_id_fkey') then alter table public.route_prices add constraint route_prices_route_id_fkey FOREIGN KEY (route_id) REFERENCES routes(id) ON DELETE RESTRICT; end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.routes'::regclass and conname = 'routes_destination_location_id_fkey') then alter table public.routes add constraint routes_destination_location_id_fkey FOREIGN KEY (destination_location_id) REFERENCES locations(id) ON DELETE RESTRICT; end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.routes'::regclass and conname = 'routes_start_location_id_fkey') then alter table public.routes add constraint routes_start_location_id_fkey FOREIGN KEY (start_location_id) REFERENCES locations(id) ON DELETE RESTRICT; end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.trip_reports'::regclass and conname = 'trip_reports_reported_user_id_fkey') then alter table public.trip_reports add constraint trip_reports_reported_user_id_fkey FOREIGN KEY (reported_user_id) REFERENCES profiles(id) ON DELETE RESTRICT; end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.trip_reports'::regclass and conname = 'trip_reports_reporter_id_fkey') then alter table public.trip_reports add constraint trip_reports_reporter_id_fkey FOREIGN KEY (reporter_id) REFERENCES profiles(id) ON DELETE RESTRICT; end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.trip_reports'::regclass and conname = 'trip_reports_reviewed_by_fkey') then alter table public.trip_reports add constraint trip_reports_reviewed_by_fkey FOREIGN KEY (reviewed_by) REFERENCES profiles(id) ON DELETE SET NULL; end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.trip_reports'::regclass and conname = 'trip_reports_trip_id_fkey') then alter table public.trip_reports add constraint trip_reports_trip_id_fkey FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE; end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.trip_requests'::regclass and conname = 'trip_requests_passenger_id_fkey') then alter table public.trip_requests add constraint trip_requests_passenger_id_fkey FOREIGN KEY (passenger_id) REFERENCES profiles(id) ON DELETE RESTRICT; end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.trip_requests'::regclass and conname = 'trip_requests_responded_by_fkey') then alter table public.trip_requests add constraint trip_requests_responded_by_fkey FOREIGN KEY (responded_by) REFERENCES profiles(id) ON DELETE SET NULL; end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.trip_requests'::regclass and conname = 'trip_requests_trip_id_fkey') then alter table public.trip_requests add constraint trip_requests_trip_id_fkey FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE; end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.trips'::regclass and conname = 'trips_accepted_passenger_id_fkey') then alter table public.trips add constraint trips_accepted_passenger_id_fkey FOREIGN KEY (accepted_passenger_id) REFERENCES profiles(id) ON DELETE SET NULL; end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.trips'::regclass and conname = 'trips_accepted_request_id_fkey') then alter table public.trips add constraint trips_accepted_request_id_fkey FOREIGN KEY (accepted_request_id) REFERENCES trip_requests(id) ON DELETE SET NULL; end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.trips'::regclass and conname = 'trips_cancelled_by_fkey') then alter table public.trips add constraint trips_cancelled_by_fkey FOREIGN KEY (cancelled_by) REFERENCES profiles(id) ON DELETE SET NULL; end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.trips'::regclass and conname = 'trips_driver_id_fkey') then alter table public.trips add constraint trips_driver_id_fkey FOREIGN KEY (driver_id) REFERENCES profiles(id) ON DELETE RESTRICT; end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.trips'::regclass and conname = 'trips_pickup_location_id_fkey') then alter table public.trips add constraint trips_pickup_location_id_fkey FOREIGN KEY (pickup_location_id) REFERENCES locations(id) ON DELETE RESTRICT; end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.trips'::regclass and conname = 'trips_route_id_fkey') then alter table public.trips add constraint trips_route_id_fkey FOREIGN KEY (route_id) REFERENCES routes(id) ON DELETE RESTRICT; end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.trips'::regclass and conname = 'trips_vehicle_id_fkey') then alter table public.trips add constraint trips_vehicle_id_fkey FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE RESTRICT; end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.vehicles'::regclass and conname = 'vehicles_owner_id_fkey') then alter table public.vehicles add constraint vehicles_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES profiles(id) ON DELETE CASCADE; end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.vehicles'::regclass and conname = 'vehicles_verified_by_fkey') then alter table public.vehicles add constraint vehicles_verified_by_fkey FOREIGN KEY (verified_by) REFERENCES profiles(id) ON DELETE SET NULL; end if; end $$;

do $$ begin if not exists (select 1 from pg_constraint where conrelid = 'public.verified_student_records'::regclass and conname = 'verified_student_records_imported_by_fkey') then alter table public.verified_student_records add constraint verified_student_records_imported_by_fkey FOREIGN KEY (imported_by) REFERENCES profiles(id) ON DELETE SET NULL; end if; end $$;

create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public, pg_temp as $$ select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin' and account_status = 'active'); $$;

create or replace function public.is_verified_user() returns boolean language sql stable security definer set search_path = public, pg_temp as $$ select exists (select 1 from public.profiles where id = auth.uid() and verification_status = 'verified' and account_status = 'active'); $$;
alter table public.admin_actions enable row level security;
alter table public.cancellations enable row level security;
alter table public.contact_logs enable row level security;
alter table public.document_verifications enable row level security;
alter table public.locations enable row level security;
alter table public.notifications enable row level security;
alter table public.pricing_rules enable row level security;
alter table public.profiles enable row level security;
alter table public.ratings enable row level security;
alter table public.return_trip_requests enable row level security;
alter table public.route_prices enable row level security;
alter table public.routes enable row level security;
alter table public.trip_reports enable row level security;
alter table public.trip_requests enable row level security;
alter table public.trips enable row level security;
alter table public.vehicles enable row level security;
alter table public.verified_student_records enable row level security;
commit;
