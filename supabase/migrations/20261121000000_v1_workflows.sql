-- V1 workflows: all sensitive writes run atomically through checked RPCs.
-- Requires the 2026-09-22 schema contract. Apply on staging first.
begin;

create or replace function public.is_admin() returns boolean language sql stable security definer set search_path=public,pg_temp as $$
  select exists(select 1 from public.profiles where id=auth.uid() and role='admin' and account_status='active');
$$;
create or replace function public.is_verified_user() returns boolean language sql stable security definer set search_path=public,pg_temp as $$
  select exists(select 1 from public.profiles p join auth.users u on u.id=p.id where p.id=auth.uid() and p.verification_status='verified' and p.account_status='active' and u.email_confirmed_at is not null and u.email ~* '^[^@[:space:]]+@[^@[:space:]]+[.]edu[.]vn$');
$$;

create or replace function public.ktx_require_user(p_verified boolean default false) returns uuid
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare v_id uuid := auth.uid(); v_profile public.profiles;
begin
  select * into v_profile from public.profiles where id = v_id;
  if v_id is null or v_profile.id is null or v_profile.account_status in ('banned','suspended') then
    raise exception 'Bạn cần đăng nhập bằng tài khoản đang hoạt động.' using errcode = '42501';
  end if;
  if p_verified and (v_profile.verification_status <> 'verified' or v_profile.account_status <> 'active'
      or not exists (select 1 from auth.users where id = v_id and email_confirmed_at is not null and email ~* '^[^@[:space:]]+@[^@[:space:]]+[.]edu[.]vn$')) then
    raise exception 'Vui lòng xác minh email và thẻ KTX trước khi ghép chuyến.' using errcode = '42501';
  end if;
  return v_id;
end $$;

create or replace function public.ktx_request_trip(p_trip_id uuid, p_pickup_time text, p_message text default '') returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_user uuid := public.ktx_require_user(true); v_trip public.trips; v_request uuid;
begin
  select * into v_trip from public.trips where id = p_trip_id for update;
  if v_trip.id is null or v_trip.driver_id = v_user then raise exception 'Chuyến đi không hợp lệ.'; end if;
  if v_trip.status <> 'open' or v_trip.available_seats < 1 or
      (v_trip.trip_date + v_trip.departure_time) <= timezone('Asia/Ho_Chi_Minh', now()) then
    raise exception 'Chuyến đi không còn nhận yêu cầu.';
  end if;
  if p_pickup_time is null or p_message is null or length(p_message) > 1000 or p_pickup_time !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then raise exception 'Thông tin yêu cầu không hợp lệ.'; end if;
  if abs(extract(epoch from (p_pickup_time::time - v_trip.departure_time))) > 300 then raise exception 'Giờ đón phải trong khoảng 5 phút so với chuyến đi.'; end if;
  select id into v_request from public.trip_requests where trip_id = p_trip_id and passenger_id = v_user and status in ('pending','accepted') limit 1;
  if v_request is not null then return v_request; end if;
  insert into public.trip_requests(trip_id, passenger_id, message, status)
    values(p_trip_id, v_user, 'Giờ đón đề nghị: ' || p_pickup_time || E'\n' || trim(p_message), 'pending') returning id into v_request;
  insert into public.notifications(user_id,type,title,content,related_trip_id,related_request_id)
    values(v_trip.driver_id,'trip_request_received','Có yêu cầu đi cùng mới','Một sinh viên vừa gửi yêu cầu ghép chuyến.',p_trip_id,v_request);
  return v_request;
end $$;

create or replace function public.ktx_respond_request(p_request_id uuid, p_trip_id uuid, p_decision text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_user uuid := public.ktx_require_user(true); v_trip public.trips; v_request public.trip_requests;
begin
  select * into v_trip from public.trips where id = p_trip_id for update;
  select * into v_request from public.trip_requests where id = p_request_id and trip_id = p_trip_id for update;
  if v_trip.id is null or v_request.id is null or v_trip.driver_id <> v_user then raise exception 'Bạn không có quyền xử lý yêu cầu này.' using errcode = '42501'; end if;
  if p_decision not in ('accepted','rejected') then raise exception 'Quyết định không hợp lệ.'; end if;
  if v_request.status::text = p_decision then return; end if;
  if v_request.status <> 'pending' or v_trip.status <> 'open' or
      (v_trip.trip_date + v_trip.departure_time) <= timezone('Asia/Ho_Chi_Minh',now()) then raise exception 'Yêu cầu hoặc chuyến đi đã thay đổi.'; end if;
  if p_decision = 'accepted' then
    if not exists(select 1 from public.profiles where id=v_request.passenger_id and account_status='active' and verification_status='verified') then raise exception 'Hành khách không còn đủ điều kiện ghép xe.'; end if;
    update public.trips set status='full', available_seats=0, accepted_request_id=v_request.id, accepted_passenger_id=v_request.passenger_id, updated_at=now() where id=p_trip_id;
    insert into public.notifications(user_id,type,title,content,related_trip_id,related_request_id)
      select passenger_id,'trip_request_rejected','Chuyến đã có người đi cùng','Tài xế đã chọn hành khách khác.',p_trip_id,id from public.trip_requests where trip_id=p_trip_id and id<>p_request_id and status='pending';
    update public.trip_requests set status='rejected',responded_by=v_user,responded_at=now() where trip_id=p_trip_id and id<>p_request_id and status='pending';
  end if;
  update public.trip_requests set status=p_decision::public.trip_request_status,responded_by=v_user,responded_at=now() where id=p_request_id;
  insert into public.notifications(user_id,type,title,content,related_trip_id,related_request_id)
    values(v_request.passenger_id,case when p_decision='accepted' then 'trip_request_accepted'::public.notification_type else 'trip_request_rejected'::public.notification_type end,
      case when p_decision='accepted' then 'Yêu cầu đã được chấp nhận' else 'Yêu cầu đã bị từ chối' end,'Xem chi tiết chuyến đi để biết thêm.',p_trip_id,p_request_id);
end $$;

create or replace function public.ktx_cancel_request(p_request_id uuid, p_trip_id uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_user uuid := public.ktx_require_user(); v_trip public.trips; v_request public.trip_requests;
begin
  select * into v_trip from public.trips where id=p_trip_id for update;
  select * into v_request from public.trip_requests where id=p_request_id and trip_id=p_trip_id for update;
  if v_request.id is null or v_request.passenger_id<>v_user then raise exception 'Bạn không có quyền hủy yêu cầu này.' using errcode='42501'; end if;
  if v_request.status='cancelled' then return; end if;
  if v_request.status not in ('pending','accepted') or v_trip.status not in ('open','full') then raise exception 'Không thể hủy yêu cầu ở trạng thái hiện tại.'; end if;
  update public.trip_requests set status='cancelled',responded_at=now(),responded_by=v_user where id=p_request_id;
  if v_trip.accepted_request_id=p_request_id then
    update public.trips set status=case when (trip_date+departure_time)>timezone('Asia/Ho_Chi_Minh',now()) then 'open'::public.trip_status else 'expired'::public.trip_status end,
      accepted_request_id=null,accepted_passenger_id=null,available_seats=1,updated_at=now() where id=p_trip_id;
    update public.profiles set cancelled_trip_count=cancelled_trip_count+1 where id=v_user;
  end if;
  insert into public.notifications(user_id,type,title,content,related_trip_id) values(v_trip.driver_id,'system','Hành khách đã hủy yêu cầu','Vui lòng kiểm tra lại lịch trình.',p_trip_id);
end $$;

create or replace function public.ktx_change_trip_status(p_trip_id uuid,p_status text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_user uuid := public.ktx_require_user(); v_trip public.trips;
begin
  select * into v_trip from public.trips where id=p_trip_id for update;
  if v_trip.id is null or v_trip.driver_id<>v_user then raise exception 'Chỉ tài xế được cập nhật chuyến đi.' using errcode='42501'; end if;
  if v_trip.status::text=p_status then return; end if;
  if not ((v_trip.status='full' and p_status='in_progress') or (v_trip.status='in_progress' and p_status='completed') or (v_trip.status in ('open','full','in_progress') and p_status='cancelled')) then raise exception 'Chuyển trạng thái không hợp lệ.'; end if;
  update public.trips set status=p_status::public.trip_status,updated_at=now(),
    started_at=case when p_status='in_progress' then now() else started_at end,
    completed_at=case when p_status='completed' then now() else completed_at end,
    cancelled_at=case when p_status='cancelled' then now() else cancelled_at end,
    cancelled_by=case when p_status='cancelled' then v_user else cancelled_by end,
    cancellation_reason=case when p_status='cancelled' then 'driver_cancelled'::public.cancellation_reason else cancellation_reason end
    where id=p_trip_id;
  if p_status='completed' then
    update public.profiles set completed_trip_count=completed_trip_count+1 where id in (v_user,v_trip.accepted_passenger_id);
  elsif p_status='cancelled' then
    update public.profiles set cancelled_trip_count=cancelled_trip_count+1 where id=v_user;
    insert into public.notifications(user_id,type,title,content,related_trip_id)
      select passenger_id,'trip_cancelled','Chuyến đi đã bị hủy','Tài xế đã hủy chuyến đi. Vui lòng tìm chuyến khác.',p_trip_id from public.trip_requests where trip_id=p_trip_id and status in ('pending','accepted');
    update public.trip_requests set status='cancelled',responded_by=v_user,responded_at=now() where trip_id=p_trip_id and status in ('pending','accepted');
  end if;
  if v_trip.accepted_passenger_id is not null and p_status<>'cancelled' then
    insert into public.notifications(user_id,type,title,content,related_trip_id) values(v_trip.accepted_passenger_id,
      case when p_status='completed' then 'rating_available'::public.notification_type else 'trip_starting'::public.notification_type end,
      case when p_status='completed' then 'Chuyến đi đã hoàn thành' else 'Chuyến đi đã bắt đầu' end,'Xem chi tiết chuyến đi.',p_trip_id);
  end if;
end $$;

create or replace function public.ktx_rate_trip(p_trip_id uuid,p_to_user_id uuid,p_score integer,p_comment text default '') returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_user uuid := public.ktx_require_user(); v_trip public.trips;
begin
  select * into v_trip from public.trips where id=p_trip_id;
  if v_trip.id is null or v_trip.status<>'completed' or not (
    (v_user=v_trip.driver_id and p_to_user_id=v_trip.accepted_passenger_id) or
    (v_user=v_trip.accepted_passenger_id and p_to_user_id=v_trip.driver_id)) or v_user=p_to_user_id then
    raise exception 'Chỉ thành viên chuyến đã hoàn thành được đánh giá nhau.' using errcode='42501';
  end if;
  if p_score not between 1 and 5 or length(p_comment)>1000 then raise exception 'Điểm đánh giá phải từ 1 đến 5.'; end if;
  perform 1 from public.profiles where id=p_to_user_id for update;
  insert into public.ratings(trip_id,from_user_id,to_user_id,score,comment,available_at) values(p_trip_id,v_user,p_to_user_id,p_score,nullif(trim(p_comment),''),now());
  update public.profiles set average_rating=(select round(avg(score),2) from public.ratings where to_user_id=p_to_user_id),
    rating_count=(select count(*) from public.ratings where to_user_id=p_to_user_id) where id=p_to_user_id;
end $$;

create or replace function public.ktx_submit_document(p_path text,p_student_id text,p_area text,p_building text) returns void
language plpgsql security definer set search_path=public,pg_temp as $$
declare v_user uuid:=public.ktx_require_user();
begin
  perform 1 from public.profiles where id=v_user for update;
  if split_part(p_path,'/',1)<>v_user::text or p_path like '%..%' or length(p_student_id) not between 1 and 40 or p_area not in ('KHU_A','KHU_B') or length(p_building) not between 1 and 20 then raise exception 'Thông tin xác minh không hợp lệ.'; end if;
  if not exists(select 1 from storage.objects where bucket_id='verification_docs' and name=p_path and owner_id=v_user::text) then raise exception 'Không tìm thấy ảnh đã tải lên.'; end if;
  if exists(select 1 from public.profiles where id=v_user and verification_status='verified') then raise exception 'Hồ sơ đã được xác minh. Liên hệ quản trị viên nếu cần thay đổi.'; end if;
  update public.document_verifications set status='expired',updated_at=now() where user_id=v_user and document_type='dorm_card' and status='pending';
  insert into public.document_verifications(user_id,document_type,document_url,status) values(v_user,'dorm_card',p_path,'pending');
  update public.profiles set student_id=trim(p_student_id),dorm_area=p_area,dorm_building=p_building,verification_status='pending' where id=v_user;
end $$;

create or replace function public.ktx_review_document(p_document_id uuid,p_approve boolean,p_note text default '') returns void
language plpgsql security definer set search_path=public,pg_temp as $$
declare v_admin uuid:=public.ktx_require_user(); v_doc public.document_verifications;
begin
  if not public.is_admin() then raise exception 'Yêu cầu quyền quản trị.' using errcode='42501'; end if;
  select * into v_doc from public.document_verifications where id=p_document_id for update;
  if v_doc.id is null or v_doc.status<>'pending' then raise exception 'Hồ sơ không còn chờ duyệt.'; end if;
  if p_approve and not exists(select 1 from storage.objects where bucket_id='verification_docs' and name=v_doc.document_url and owner_id=v_doc.user_id::text) then raise exception 'Không tìm thấy ảnh thẻ hợp lệ để duyệt.'; end if;
  update public.document_verifications set status=case when p_approve then 'verified'::public.verification_status else 'rejected'::public.verification_status end,
    rejection_reason=case when p_approve then null else left(p_note,1000) end,reviewed_by=v_admin,reviewed_at=now(),updated_at=now() where id=p_document_id;
  if v_doc.document_type='dorm_card' then
    update public.profiles set verification_status=case when p_approve then 'verified'::public.verification_status else 'rejected'::public.verification_status end,
      account_status=case when p_approve and account_status='pending' then 'active'::public.account_status else account_status end where id=v_doc.user_id;
  end if;
  insert into public.admin_actions(admin_id,action_type,target_table,target_id,note) values(v_admin,'review_document','document_verifications',p_document_id,left(p_note,1000));
  insert into public.notifications(user_id,type,title,content) values(v_doc.user_id,'verification_result','Kết quả xác minh thẻ KTX',case when p_approve then 'Hồ sơ đã được duyệt.' else 'Hồ sơ bị từ chối: '||left(p_note,1000) end);
end $$;

create or replace function public.ktx_admin_account(p_user_id uuid,p_status text,p_note text) returns void
language plpgsql security definer set search_path=public,pg_temp as $$
declare v_admin uuid:=public.ktx_require_user();
begin
  if not public.is_admin() or v_admin=p_user_id or p_status not in ('active','suspended') or length(trim(p_note))<5 then raise exception 'Thao tác quản trị không hợp lệ.' using errcode='42501'; end if;
  if not exists(select 1 from public.profiles where id=p_user_id and role<>'admin') then raise exception 'Không thể thay đổi tài khoản quản trị.'; end if;
  update public.profiles set account_status=p_status::public.account_status where id=p_user_id;
  insert into public.admin_actions(admin_id,action_type,target_table,target_id,note) values(v_admin,'account_'||p_status,'profiles',p_user_id,left(p_note,1000));
end $$;

create or replace function public.ktx_report_trip(p_trip_id uuid,p_reason text,p_description text default '') returns void
language plpgsql security definer set search_path=public,pg_temp as $$
declare v_user uuid:=public.ktx_require_user(); v_trip public.trips; v_target uuid;
begin
  select * into v_trip from public.trips where id=p_trip_id;
  if v_user=v_trip.driver_id then v_target:=v_trip.accepted_passenger_id;
  elsif exists(select 1 from public.trip_requests where trip_id=p_trip_id and passenger_id=v_user) then v_target:=v_trip.driver_id;
  end if;
  if v_target is null or length(trim(p_reason)) not between 5 and 200 or length(p_description)>2000 then raise exception 'Không thể gửi báo cáo này.'; end if;
  insert into public.trip_reports(trip_id,reporter_id,reported_user_id,reason,description,status) values(p_trip_id,v_user,v_target,trim(p_reason),trim(p_description),'pending');
end $$;

create or replace function public.ktx_review_report(p_report_id uuid,p_status text,p_note text) returns void
language plpgsql security definer set search_path=public,pg_temp as $$
declare v_admin uuid:=public.ktx_require_user();
begin
  if not public.is_admin() or p_status not in ('reviewing','resolved','rejected') or length(trim(p_note))<5 then raise exception 'Thông tin xử lý không hợp lệ.' using errcode='42501'; end if;
  update public.trip_reports set status=p_status::public.report_status,reviewed_by=v_admin,reviewed_at=now(),resolution_note=left(p_note,1000) where id=p_report_id;
  if not found then raise exception 'Không tìm thấy báo cáo.'; end if;
  insert into public.admin_actions(admin_id,action_type,target_table,target_id,note) values(v_admin,'review_report','trip_reports',p_report_id,left(p_note,1000));
end $$;

-- Create profiles from trusted Auth metadata; confirmation remains owned by Supabase Auth.
create or replace function public.ktx_new_user() returns trigger
language plpgsql security definer set search_path=public,pg_temp as $$
begin
  insert into public.profiles(id,email,full_name,phone,university,dorm_area,dorm_building)
    values(new.id,new.email,left(coalesce(new.raw_user_meta_data->>'full_name','Sinh viên'),120),
      left(new.raw_user_meta_data->>'phone',20),left(new.raw_user_meta_data->>'university',150),
      left(new.raw_user_meta_data->>'dorm_area',20),left(new.raw_user_meta_data->>'dorm_building',20))
    on conflict(id) do nothing;
  return new;
end $$;
drop trigger if exists ktx_auth_profile on auth.users;
create trigger ktx_auth_profile after insert on auth.users for each row execute function public.ktx_new_user();

-- Derive authoritative distance/price snapshots even when an authenticated client bypasses the UI.
create or replace function public.ktx_prepare_trip() returns trigger
language plpgsql security definer set search_path=public,pg_temp as $$
declare v_route public.routes; v_pickup public.locations; v_destination public.locations;
begin
  if auth.uid() is not null then
    perform public.ktx_require_user(true);
    if new.driver_id<>auth.uid() then raise exception 'Không được đăng chuyến cho người khác.' using errcode='42501'; end if;
  end if;
  select * into v_route from public.routes where id=new.route_id and status='active';
  if v_route.id is null or new.pickup_location_id<>v_route.start_location_id or
      not exists(select 1 from public.vehicles where id=new.vehicle_id and owner_id=new.driver_id and is_active) then
    raise exception 'Phương tiện hoặc tuyến đường không hợp lệ.';
  end if;
  select * into v_pickup from public.locations where id=v_route.start_location_id and is_active;
  select * into v_destination from public.locations where id=v_route.destination_location_id and is_active;
  if v_pickup.id is null or v_destination.id is null or (new.trip_date+new.departure_time)<=timezone('Asia/Ho_Chi_Minh',now()) then raise exception 'Điểm đi, điểm đến hoặc thời gian không hợp lệ.'; end if;
  if v_pickup.area_code in ('KHU_A','KHU_B') then
    new.pickup_area:=v_pickup.area_code;
  elsif lower(v_pickup.name) like '%khu a%' then new.pickup_area:='KHU_A';
  elsif lower(v_pickup.name) like '%khu b%' then new.pickup_area:='KHU_B';
  else raise exception 'Tuyến chưa được chuẩn hóa khu KTX.'; end if;
  if new.pickup_point is null or length(trim(new.pickup_point)) not between 1 and 200 or length(coalesce(new.notes,''))>1000 then raise exception 'Thông tin điểm đón không hợp lệ.'; end if;
  if new.destination_university is null or new.destination_university !~ '^[A-Z0-9]{2,20}$' or
      new.destination_university is distinct from
      (case split_part(regexp_replace(v_destination.area_code,'^(HCM|BD)_',''),'_',1)
        when 'FPT' then 'FPTU' when 'UTE' then 'HCMUTE' when 'NTT' then 'NTTU'
        else split_part(regexp_replace(v_destination.area_code,'^(HCM|BD)_',''),'_',1) end) then
    raise exception 'Trường đến không khớp tuyến đường.';
  end if;
  new.destination_campus:=v_destination.campus_name;
  if new.payment_method not in ('CASH','BANK_TRANSFER') then raise exception 'Phương thức thanh toán không hợp lệ.'; end if;
  new.distance_meters_snapshot:=v_route.distance_meters;
  new.duration_seconds_snapshot:=v_route.duration_seconds;
  new.price_snapshot:=greatest(v_route.distance_meters*2,5000);
  new.currency:='VND';new.status:='open';new.available_seats:=1;
  new.accepted_request_id:=null;new.accepted_passenger_id:=null;
  new.date:=new.trip_date;new.pickup_time:=to_char(new.departure_time,'HH24:MI');
  new.distance_km:=v_route.distance_meters/1000.0;new.suggested_price:=new.price_snapshot;
  new.created_at:=now();new.updated_at:=now();
  return new;
end $$;
drop trigger if exists ktx_trip_snapshots on public.trips;
create trigger ktx_trip_snapshots before insert on public.trips for each row execute function public.ktx_prepare_trip();

create or replace function public.ktx_notify_message() returns trigger
language plpgsql security definer set search_path=public,pg_temp as $$
declare v_trip public.trips;v_recipient uuid;
begin
  select * into v_trip from public.trips where id=new.trip_id;
  v_recipient:=case when new.sender_id=v_trip.driver_id then v_trip.accepted_passenger_id else v_trip.driver_id end;
  if v_recipient is not null then
    insert into public.notifications(user_id,type,title,content,related_trip_id) values(v_recipient,'system','Tin nhắn mới trong chuyến đi','Mở phòng chat để xem tin nhắn.',new.trip_id);
  end if;
  return new;
end $$;
drop trigger if exists ktx_message_notification on public.messages;
create trigger ktx_message_notification after insert on public.messages for each row execute function public.ktx_notify_message();

-- Intended for a trusted scheduler, not a browser. Batches and SKIP LOCKED bound each run.
create or replace function public.ktx_expire_open_trips() returns integer
language plpgsql security definer set search_path=public,pg_temp as $$
declare v_trip public.trips;v_count integer:=0;
begin
  for v_trip in select * from public.trips where status='open' and (trip_date+departure_time)<=timezone('Asia/Ho_Chi_Minh',now()) order by trip_date,departure_time limit 200 for update skip locked loop
    insert into public.notifications(user_id,type,title,content,related_trip_id)
      select passenger_id,'trip_expired','Chuyến đi đã hết hạn','Chuyến chưa ghép xe đã qua giờ khởi hành.',v_trip.id from public.trip_requests where trip_id=v_trip.id and status='pending';
    update public.trip_requests set status='expired',responded_at=now() where trip_id=v_trip.id and status='pending';
    update public.trips set status='expired',available_seats=0,expired_at=now(),updated_at=now() where id=v_trip.id;
    v_count:=v_count+1;
  end loop;
  return v_count;
end $$;

-- Replace broad mutation policies: direct REST calls must not bypass checked workflows.
do $$ declare r record; begin
  for r in select tablename,policyname from pg_policies where schemaname='public' and tablename in
    ('profiles','trips','trip_requests','vehicles','document_verifications','ratings','notifications','trip_reports','messages','admin_actions')
  loop execute format('drop policy %I on public.%I',r.policyname,r.tablename); end loop;
end $$;
create policy profiles_read on public.profiles for select to authenticated using(id=auth.uid() or public.is_admin() or account_status='active');
create policy profiles_edit on public.profiles for update to authenticated using(id=auth.uid()) with check(id=auth.uid());
revoke insert,update,delete on public.profiles from public,anon,authenticated;
grant update(full_name,phone) on public.profiles to authenticated;
create policy trips_read on public.trips for select to authenticated using(true);
create policy trips_create on public.trips for insert to authenticated with check(driver_id=auth.uid() and public.is_verified_user()
  and status='open' and available_seats=1 and accepted_passenger_id is null and accepted_request_id is null
  and (trip_date+departure_time)>timezone('Asia/Ho_Chi_Minh',now())
  and exists(select 1 from public.vehicles where id=vehicle_id and owner_id=auth.uid() and is_active));
revoke insert,update,delete on public.trips from public,anon,authenticated;
grant insert(driver_id,vehicle_id,route_id,pickup_location_id,trip_date,departure_time,class_start_time,class_end_time,distance_meters_snapshot,duration_seconds_snapshot,price_snapshot,currency,status,date,pickup_time,pickup_area,pickup_building,pickup_point,destination_university,destination_campus,destination_building,distance_km,suggested_price,available_seats,payment_method,notes) on public.trips to authenticated;
grant select on public.trips to authenticated;
create policy requests_read on public.trip_requests for select to authenticated using(passenger_id=auth.uid() or public.is_admin() or exists(select 1 from public.trips where id=trip_id and driver_id=auth.uid()));
revoke insert,update,delete on public.trip_requests from public,anon,authenticated;
create policy vehicles_read on public.vehicles for select to authenticated using(owner_id=auth.uid() or public.is_admin() or (verification_status='verified' and is_active));
create policy vehicles_create on public.vehicles for insert to authenticated with check(owner_id=auth.uid() and verification_status='unverified' and verified_by is null and verified_at is null);
create policy vehicles_edit on public.vehicles for update to authenticated using(owner_id=auth.uid()) with check(owner_id=auth.uid());
revoke insert,update,delete on public.vehicles from public,anon,authenticated;
grant insert(owner_id,vehicle_type,brand,model,license_plate,color,is_active),update(is_active) on public.vehicles to authenticated;
create policy documents_read on public.document_verifications for select to authenticated using(user_id=auth.uid() or public.is_admin());
revoke insert,update,delete on public.document_verifications from public,anon,authenticated;
create policy ratings_read on public.ratings for select to authenticated using(from_user_id=auth.uid() or to_user_id=auth.uid() or public.is_admin());
revoke insert,update,delete on public.ratings from public,anon,authenticated;
create policy notifications_read on public.notifications for select to authenticated using(user_id=auth.uid());
create policy notifications_edit on public.notifications for update to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
revoke insert,update,delete on public.notifications from public,anon,authenticated;
grant update(is_read) on public.notifications to authenticated;
create policy reports_read on public.trip_reports for select to authenticated using(reporter_id=auth.uid() or public.is_admin());
revoke insert,update,delete on public.trip_reports from public,anon,authenticated;
create policy admin_actions_read on public.admin_actions for select to authenticated using(public.is_admin());
revoke insert,update,delete on public.admin_actions from public,anon,authenticated;
create policy messages_read on public.messages for select to authenticated using(exists(select 1 from public.trips where id=trip_id and (driver_id=auth.uid() or accepted_passenger_id=auth.uid())) or public.is_admin());
create policy messages_send on public.messages for insert to authenticated with check(sender_id=auth.uid() and length(trim(content)) between 1 and 2000
  and exists(select 1 from public.profiles where id=auth.uid() and account_status='active')
  and exists(select 1 from public.trips where id=trip_id and status in ('full','in_progress','completed') and (driver_id=auth.uid() or accepted_passenger_id=auth.uid())));
revoke update,delete on public.messages from public,anon,authenticated;
grant select on public.profiles,public.trips,public.trip_requests,public.vehicles,public.document_verifications,public.ratings,public.notifications,public.trip_reports,public.admin_actions,public.messages,public.locations,public.routes to authenticated;
grant insert on public.messages to authenticated;
create policy locations_read_v1 on public.locations for select to authenticated using(is_active);
create policy routes_read_v1 on public.routes for select to authenticated using(status='active');

-- Private image storage. Do not turn an existing public bucket into a silent public document source.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
  values('verification_docs','verification_docs',false,3145728,array['image/jpeg','image/png','image/webp'])
  on conflict(id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
create policy ktx_documents_upload on storage.objects for insert to authenticated with check(bucket_id='verification_docs' and (storage.foldername(name))[1]=auth.uid()::text);
create policy ktx_documents_read on storage.objects for select to authenticated using(bucket_id='verification_docs' and ((storage.foldername(name))[1]=auth.uid()::text or public.is_admin()));
create policy ktx_documents_cleanup on storage.objects for delete to authenticated using(bucket_id='verification_docs' and (storage.foldername(name))[1]=auth.uid()::text
  and not exists(select 1 from public.document_verifications where document_url=name));

create index if not exists ktx_trips_departure on public.trips(trip_date,departure_time) where status='open';
create index if not exists ktx_requests_trip_status on public.trip_requests(trip_id,status);
create index if not exists ktx_notifications_user_created on public.notifications(user_id,created_at desc);
create index if not exists ktx_documents_user_created on public.document_verifications(user_id,created_at desc);

-- RPCs are callable only by authenticated sessions, never PUBLIC/anon.
do $$ declare r record; begin
  for r in select oid::regprocedure as signature from pg_proc where pronamespace='public'::regnamespace and proname like 'ktx_%'
  loop execute format('revoke all on function %s from public,anon,authenticated',r.signature);
    if r.signature::text not like '%ktx_new_user%' and r.signature::text not like '%ktx_prepare_trip%' and r.signature::text not like '%ktx_notify_message%' and r.signature::text not like '%ktx_expire_open_trips%' then execute format('grant execute on function %s to authenticated',r.signature); end if;
  end loop;
end $$;
grant execute on function public.ktx_expire_open_trips() to service_role;
do $$ begin
  if exists(select 1 from pg_publication where pubname='supabase_realtime') and not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='messages') then
    alter publication supabase_realtime add table public.messages;
  end if;
end $$;
commit;
