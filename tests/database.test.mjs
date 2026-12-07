import {test,before,after,describe} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PGlite} from '@electric-sql/pglite';

// Real PostgreSQL/PLpgSQL in memory; auth/storage schemas below only emulate Supabase plumbing.
let db;
const users={driver:'10000000-0000-4000-8000-000000000001',passenger:'10000000-0000-4000-8000-000000000002',other:'10000000-0000-4000-8000-000000000003',admin:'10000000-0000-4000-8000-000000000004',unverified:'10000000-0000-4000-8000-000000000005'};
let sequence=0;
async function asUser(id,run){
  await db.exec('reset role; set role authenticated;');
  await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id]);
  try{return await run();}finally{await db.exec("reset role; select set_config('request.jwt.claim.sub','',false);");}
}
async function makeTrip(){
  sequence++;
  const id='20000000-0000-4000-8000-'+String(sequence).padStart(12,'0');
  await db.query(`insert into public.trips(id,driver_id,vehicle_id,route_id,pickup_location_id,trip_date,departure_time,class_start_time,class_end_time,distance_meters_snapshot,duration_seconds_snapshot,price_snapshot,pickup_area,pickup_point,destination_university)
    select $1,$2,v.id,r.id,r.start_location_id,current_date+30,'07:00','08:00','12:00',r.distance_meters,r.duration_seconds,5000,'KHU_B','Cổng B1','HCMUS'
    from public.vehicles v cross join public.routes r join public.locations l on l.id=r.destination_location_id
    where v.owner_id=$2 and l.area_code in ('HCMUS','HCM_HCMUS_CS1') limit 1`,[id,users.driver]);
  return id;
}
async function request(trip,user=users.passenger){return asUser(user,async()=>{const {rows}=await db.query('select public.ktx_request_trip($1,$2,$3) as id',[trip,'07:00','Đón ở cổng']);return rows[0].id;});}
for(const schemaMode of ['fresh','existing'])describe('PostgreSQL workflows ('+schemaMode+' schema)',()=>{
before(async()=>{
  db=new PGlite();
  await db.exec(`create role anon;create role authenticated;create role service_role;create schema auth;create schema storage;
    create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,raw_user_meta_data jsonb default '{}');
    create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
    create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
    create table storage.objects(id uuid default gen_random_uuid(),bucket_id text,name text,owner_id text);
    alter table storage.objects enable row level security;
    create function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name,'/'))[1:array_length(string_to_array(name,'/'),1)-1] $$;
    grant usage on schema public,auth,storage to authenticated,anon;
    grant select,insert,delete on storage.objects to authenticated;`);
  // Hosted Supabase's defaults grant EXECUTE directly as well as via PUBLIC.
  await db.exec('alter default privileges in schema public grant execute on functions to anon,authenticated;');
  if(schemaMode==='existing'){
    const ddl=JSON.parse(readFileSync('tests/fixtures/production-ddl-20261207.json','utf8'));
    const metadata=JSON.parse(readFileSync('tests/fixtures/production-schema-20261207.json','utf8'));
    const ident=s=>'"'+s.replaceAll('"','""')+'"';
    for(const type of ddl.enums)await db.exec('create type public.'+ident(type.typname)+' as enum ('+type.labels.map(s=>"'"+s.replaceAll("'","''")+"'").join(',')+');');
    for(const table of ddl.tables)await db.exec('create table public.'+ident(table.name)+' ('+table.columns+');');
    for(const c of ddl.constraints.filter(c=>!c.definition.startsWith('FOREIGN KEY')))await db.exec('alter table '+c.table_name+' add constraint '+ident(c.conname)+' '+c.definition+';');
    for(const c of ddl.constraints.filter(c=>c.definition.startsWith('FOREIGN KEY')))await db.exec('alter table '+c.table_name+' add constraint '+ident(c.conname)+' '+c.definition+';');
    for(const f of metadata.functions)await db.exec(f.definition);
    for(const table of ddl.tables)await db.exec('alter table public.'+ident(table.name)+' enable row level security;');
    for(const p of metadata.policies)await db.exec('create policy '+ident(p.policyname)+' on public.'+ident(p.tablename)+' for '+p.cmd+' to '+p.roles.slice(1,-1)+(p.qual?' using ('+p.qual+')':'')+(p.with_check?' with check ('+p.with_check+')':'')+';');
    for(const g of ddl.table_grants)await db.exec('grant '+g.privilege_type+' on public.'+ident(g.table_name)+' to '+g.grantee+';');
    for(const t of ddl.triggers)await db.exec(t+';');
  }
  const files=schemaMode==='fresh'?['20260920000000_baseline.sql','20260921_create_messages.sql']:[];
  files.push('20261121000000_v1_workflows.sql','20261207135641_existing_database_compatibility.sql');
  for(const file of files){
    try{await db.exec(readFileSync('supabase/migrations/'+file,'utf8'));}
    catch(error){throw new Error('Migration failed: '+file+' — '+error.message);}
  }
  if(schemaMode==='existing'){
    const reference=JSON.parse(readFileSync('tests/fixtures/production-reference-20261207.json','utf8'));
    for(const table of ['locations','routes'])await db.query('insert into public.'+table+' select * from jsonb_populate_recordset(null::public.'+table+',$1::jsonb)',[JSON.stringify(reference[table])]);
  }else await db.exec(readFileSync('supabase/seed.sql','utf8'));
  for(const [name,id] of Object.entries(users))await db.query("insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data) values($1,$2,now(),jsonb_build_object('full_name',$3::text))",[id,name+'@student.hcmus.edu.vn',name]);
  await db.exec("update public.profiles set account_status='active',verification_status='verified';");
  await db.query("update public.profiles set role='admin' where id=$1",[users.admin]);
  await db.query("update public.profiles set verification_status='unverified' where id=$1",[users.unverified]);
  await db.query("insert into public.vehicles(owner_id,vehicle_type,license_plate) values($1,'motorbike','59-A1 12345')",[users.driver]);
});
after(async()=>{await db.close();});

test('database: migrations preserve configured routes and fresh seed is idempotent',async()=>{
  const expected=schemaMode==='existing'?120:18;
  const {rows}=await db.query('select count(*)::int as count from public.routes');assert.equal(rows[0].count,expected);
  if(schemaMode==='fresh')await db.exec(readFileSync('supabase/seed.sql','utf8'));
  const again=await db.query('select count(*)::int as count from public.routes');assert.equal(again.rows[0].count,expected);
});
test('database: direct profile role escalation and self-verification are denied',async()=>{
  await asUser(users.passenger,async()=>{
    await assert.rejects(()=>db.exec("update public.profiles set role='admin'"),/permission denied/);
    await assert.rejects(()=>db.exec("update public.profiles set verification_status='verified'"),/permission denied/);
    const {rows}=await db.query('update public.profiles set full_name=$1 where id=$2 returning id',['Tên mới',users.passenger]);assert.equal(rows.length,1);
  });
});
test('database: unverified accounts cannot request a trip',async()=>{
  const trip=await makeTrip();await assert.rejects(()=>request(trip,users.unverified),/xác minh/);
});
test('database: own-trip request denied and duplicate requests are idempotent',async()=>{
  const trip=await makeTrip();await assert.rejects(()=>request(trip,users.driver),/không hợp lệ/);
  const first=await request(trip),second=await request(trip);assert.equal(first,second);
});
test('database: request must belong to the supplied trip and only its driver can respond',async()=>{
  const a=await makeTrip(),b=await makeTrip(),r=await request(a);
  await asUser(users.driver,()=>assert.rejects(()=>db.query('select public.ktx_respond_request($1,$2,$3)',[r,b,'accepted']),/không có quyền/));
  await asUser(users.other,()=>assert.rejects(()=>db.query('select public.ktx_respond_request($1,$2,$3)',[r,a,'accepted']),/không có quyền/));
});
test('database: accepting a request atomically fills the seat and rejects competing requests',async()=>{
  const trip=await makeTrip(),a=await request(trip),b=await request(trip,users.other);
  await asUser(users.driver,()=>db.query('select public.ktx_respond_request($1,$2,$3)',[a,trip,'accepted']));
  await asUser(users.driver,()=>assert.rejects(()=>db.query('select public.ktx_respond_request($1,$2,$3)',[b,trip,'accepted']),/đã thay đổi/));
  const {rows}=await db.query('select status,available_seats,accepted_passenger_id from public.trips where id=$1',[trip]);assert.equal(rows[0].status,'full');assert.equal(rows[0].available_seats,0);assert.equal(rows[0].accepted_passenger_id,users.passenger);
});
test('database: cancellation reopens the seat and retries do not double count',async()=>{
  const trip=await makeTrip(),r=await request(trip);await asUser(users.driver,()=>db.query('select public.ktx_respond_request($1,$2,$3)',[r,trip,'accepted']));
  const before=await db.query('select cancelled_trip_count from public.profiles where id=$1',[users.passenger]);
  for(let i=0;i<2;i++)await asUser(users.passenger,()=>db.query('select public.ktx_cancel_request($1,$2)',[r,trip]));
  const {rows}=await db.query('select status,available_seats,accepted_passenger_id from public.trips where id=$1',[trip]);assert.equal(rows[0].status,'open');assert.equal(rows[0].available_seats,1);assert.equal(rows[0].accepted_passenger_id,null);
  const after=await db.query('select cancelled_trip_count from public.profiles where id=$1',[users.passenger]);assert.equal(after.rows[0].cancelled_trip_count,before.rows[0].cancelled_trip_count+1);
});
test('database: chat denies unrelated reads and forged senders',async()=>{
  const trip=await makeTrip(),r=await request(trip);await asUser(users.driver,()=>db.query('select public.ktx_respond_request($1,$2,$3)',[r,trip,'accepted']));
  await asUser(users.passenger,()=>db.query('insert into public.messages(trip_id,sender_id,content) values($1,$2,$3)',[trip,users.passenger,'Đã đến']));
  await asUser(users.other,async()=>{const result=await db.query('select * from public.messages where trip_id=$1',[trip]);assert.equal(result.rows.length,0);await assert.rejects(()=>db.query('insert into public.messages(trip_id,sender_id,content) values($1,$2,$3)',[trip,users.passenger,'Giả mạo']),/row-level security/);});
});
test('database: ratings require completion and membership; stats change once on retry',async()=>{
  const trip=await makeTrip(),r=await request(trip);await asUser(users.driver,()=>db.query('select public.ktx_respond_request($1,$2,$3)',[r,trip,'accepted']));
  await asUser(users.passenger,()=>assert.rejects(()=>db.query('select public.ktx_rate_trip($1,$2,5,$3)',[trip,users.driver,'Tốt']),/hoàn thành/));
  await asUser(users.driver,()=>assert.rejects(()=>db.query('select public.ktx_change_trip_status($1,$2)',[trip,'completed']),/không hợp lệ/));
  const before=await db.query('select completed_trip_count from public.profiles where id=$1',[users.driver]);
  await asUser(users.driver,()=>db.query('select public.ktx_change_trip_status($1,$2)',[trip,'in_progress']));
  for(let i=0;i<2;i++)await asUser(users.driver,()=>db.query('select public.ktx_change_trip_status($1,$2)',[trip,'completed']));
  await asUser(users.other,()=>assert.rejects(()=>db.query('select public.ktx_rate_trip($1,$2,5,$3)',[trip,users.driver,'Tốt']),/thành viên/));
  await asUser(users.passenger,()=>db.query('select public.ktx_rate_trip($1,$2,4,$3)',[trip,users.driver,'Tốt']));
  await asUser(users.passenger,()=>assert.rejects(()=>db.query('select public.ktx_rate_trip($1,$2,5,$3)',[trip,users.driver,'Lặp']),/unique constraint/));
  const after=await db.query('select completed_trip_count,average_rating,rating_count from public.profiles where id=$1',[users.driver]);assert.equal(after.rows[0].completed_trip_count,before.rows[0].completed_trip_count+1);assert.equal(Number(after.rows[0].average_rating),4);assert.equal(after.rows[0].rating_count,1);
});
test('database: reports hide reporter data from the reported user',async()=>{
  const trip=await makeTrip();await request(trip);
  await asUser(users.passenger,()=>db.query('select public.ktx_report_trip($1,$2,$3)',[trip,'Không đến đón','Mô tả sự việc']));
  await asUser(users.driver,async()=>{const {rows}=await db.query('select id from public.trip_reports where trip_id=$1',[trip]);assert.equal(rows.length,0);});
  const report=await db.query('select id from public.trip_reports where trip_id=$1',[trip]);
  await asUser(users.admin,()=>db.query('select public.ktx_review_report($1,$2,$3)',[report.rows[0].id,'reviewing','Đang kiểm tra sự việc']));
});
test('database: users cannot call an admin RPC or forge vehicle verification',async()=>{
  await asUser(users.passenger,async()=>{
    await assert.rejects(()=>db.query('select public.ktx_admin_account($1,$2,$3)',[users.driver,'suspended','Tự ý khóa']),/không hợp lệ/);
    await assert.rejects(()=>db.query("insert into public.vehicles(owner_id,vehicle_type,license_plate,verification_status) values($1,'motorbike','FAKE','verified')",[users.passenger]),/permission denied/);
  });
});
test('database: trip distance and price cannot be forged by bypassing the UI',async()=>{
  const trip=await makeTrip();
  const {rows}=await db.query('select t.price_snapshot,t.distance_meters_snapshot,r.distance_meters from public.trips t join public.routes r on r.id=t.route_id where t.id=$1',[trip]);
  assert.equal(rows[0].distance_meters_snapshot,rows[0].distance_meters);
  assert.equal(rows[0].price_snapshot,Math.max(rows[0].distance_meters*2,5000));
});
test('database: trip labels follow the route and cannot advertise a different university',async()=>{
  const trip=await makeTrip();
  const result=await db.query('select t.pickup_area,t.destination_campus,l.area_code,l.campus_name from public.trips t join public.routes r on r.id=t.route_id join public.locations l on l.id=r.start_location_id where t.id=$1',[trip]);
  assert.equal(result.rows[0].pickup_area,result.rows[0].area_code.replace('KTX_','KHU_'));
  await assert.rejects(()=>db.query(`insert into public.trips(driver_id,vehicle_id,route_id,pickup_location_id,trip_date,departure_time,class_start_time,class_end_time,distance_meters_snapshot,duration_seconds_snapshot,price_snapshot,pickup_point,destination_university)
    select driver_id,vehicle_id,route_id,pickup_location_id,trip_date,departure_time,class_start_time,class_end_time,1,1,1,'Cổng KTX','FAKE_SCHOOL' from public.trips where id=$1`,[trip]),/không khớp tuyến/);
});
test('database: a null pickup time cannot bypass request validation',async()=>{
  const trip=await makeTrip();
  await asUser(users.passenger,()=>assert.rejects(()=>db.query('select public.ktx_request_trip($1,null,$2)',[trip,'Nội dung']),/không hợp lệ/));
});
test('database: profile creation preserves signup metadata and exposes no privileged fields',async()=>{
  const id='10000000-0000-4000-8000-000000000099';
  await db.query("insert into auth.users(id,email,raw_user_meta_data) values($1,'new@student.hcmus.edu.vn',$2)",[id,JSON.stringify({full_name:'New student',phone:'0900000000',university:'HCMUS',role:'admin',account_status:'active',verification_status:'verified'})]);
  const {rows}=await db.query('select full_name,phone,role,account_status,verification_status from public.profiles where id=$1',[id]);
  assert.deepEqual(rows[0],{full_name:'New student',phone:'0900000000',role:'user',account_status:'pending',verification_status:'unverified'});
});
test('database: legacy mutation RPCs cannot bypass the new workflow',async()=>{
  if(schemaMode!=='existing')return;
  for(const role of ['anon','authenticated']){
    await db.exec('set role '+role);
    try{for(const signature of ['accept_trip_request(uuid)','cancel_trip(uuid,cancellation_reason,text)','expire_unfilled_trips()']){
      const {rows}=await db.query('select has_function_privilege(current_user,$1,\'execute\') as allowed',[signature]);assert.equal(rows[0].allowed,false,role+' '+signature);
    }}finally{await db.exec('reset role;');}
  }
});
test('database: trigger handlers and scheduler stay private despite hosted default grants',async()=>{
  for(const role of ['anon','authenticated'])for(const signature of ['ktx_new_user()','ktx_prepare_trip()','ktx_notify_message()','ktx_expire_open_trips()']){
    const {rows}=await db.query('select has_function_privilege($1,$2,\'execute\') as allowed',[role,'public.'+signature]);assert.equal(rows[0].allowed,false,role+' '+signature);
  }
});
test('database: private document submission and admin review update canonical verification fields',async()=>{
  const path=users.unverified+'/card.png';
  await asUser(users.unverified,()=>db.query('insert into storage.objects(bucket_id,name,owner_id) values($1,$2,$3)',['verification_docs',path,users.unverified]));
  await asUser(users.unverified,()=>db.query('select public.ktx_submit_document($1,$2,$3,$4)',[path,'22123456','KHU_B','B1']));
  await asUser(users.other,async()=>{const {rows}=await db.query('select name from storage.objects where name=$1',[path]);assert.equal(rows.length,0);});
  const {rows}=await db.query('select id from public.document_verifications where user_id=$1 and status=$2',[users.unverified,'pending']);
  await asUser(users.other,()=>assert.rejects(()=>db.query('select public.ktx_review_document($1,true,$2)',[rows[0].id,'Duyệt giả']),/quyền quản trị/));
  await asUser(users.admin,()=>db.query('select public.ktx_review_document($1,true,$2)',[rows[0].id,'Ảnh hợp lệ']));
  const profile=await db.query('select verification_status from public.profiles where id=$1',[users.unverified]);assert.equal(profile.rows[0].verification_status,'verified');
  const logs=await db.query('select count(*)::int as count from public.admin_actions where target_id=$1',[rows[0].id]);assert.equal(logs.rows[0].count,1);
});
test('database: anonymous callers cannot invoke workflow RPCs',async()=>{
  const trip=await makeTrip();
  await db.exec('set role anon;');
  try{await assert.rejects(()=>db.query('select public.ktx_request_trip($1,$2,$3)',[trip,'07:00','Giả mạo']),/permission denied/);}finally{await db.exec('reset role;');}
});
test('database: expired open trips close pending requests and scheduler retries are idempotent',async()=>{
  const trip=await makeTrip();await request(trip);
  await db.query('update public.trips set trip_date=current_date-1 where id=$1',[trip]);
  await asUser(users.other,()=>assert.rejects(()=>db.exec('select public.ktx_expire_open_trips()'),/permission denied/));
  await db.exec('select public.ktx_expire_open_trips();select public.ktx_expire_open_trips();');
  const {rows}=await db.query('select status,available_seats from public.trips where id=$1',[trip]);assert.equal(rows[0].status,'expired');assert.equal(rows[0].available_seats,0);
  const requests=await db.query('select status from public.trip_requests where trip_id=$1',[trip]);assert.equal(requests.rows[0].status,'expired');
});
});
