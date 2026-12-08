import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,mkdirSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import ts from 'typescript';
// Compile the real source without changing the Next.js project or installing a test runtime.
const temporary=mkdtempSync(join(tmpdir(),'ktx-tests-'));
const modules=['utils/constants','lib/searchIntent','lib/domain','lib/authErrors','lib/uploads','lib/matching','lib/routeCatalog','lib/mappers/profileMapper','lib/mappers/tripMapper'];
for(const name of modules){
  const filename=join(temporary,name+'.mjs');mkdirSync(dirname(filename),{recursive:true});
  const source=readFileSync(resolve('src',name+'.ts'),'utf8');
  let code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
  code=code.replace(/from ['"]([^'"]+)['"]/g,(whole,specifier)=>{
    const target=specifier.startsWith('@/')?join(temporary,specifier.slice(2)+'.mjs'):specifier.startsWith('.')?resolve(dirname(filename),specifier+'.mjs'):null;
    return target?"from '"+pathToFileURL(target).href+"'":whole;
  });writeFileSync(filename,code);
}
after(()=>rmSync(temporary,{recursive:true,force:true}));
const domain=await import(pathToFileURL(join(temporary,'lib/domain.mjs')));
const {toAppTripDTO,toAppRequest}=await import(pathToFileURL(join(temporary,'lib/mappers/tripMapper.mjs')));
const {toAppProfile}=await import(pathToFileURL(join(temporary,'lib/mappers/profileMapper.mjs')));
const {filterCompatibleTrips}=await import(pathToFileURL(join(temporary,'lib/matching.mjs')));
const {validateDormCard,DORM_CARD_MAX_BYTES}=await import(pathToFileURL(join(temporary,'lib/uploads.mjs')));
const {buildTripCatalog}=await import(pathToFileURL(join(temporary,'lib/routeCatalog.mjs')));
const {passwordRecoveryError,safeAuthDiagnostic}=await import(pathToFileURL(join(temporary,'lib/authErrors.mjs')));
const {parseSearchText,sanitizeSearchIntent}=await import(pathToFileURL(join(temporary,'lib/searchIntent.mjs')));

test('Vietnamese search matches whole school codes and the active database catalog',()=>{
  for(const school of ['HIU','HUIT','IU','HCMUTE','FPTU','EIU']) {
    assert.equal(parseSearchText('Mai đi '+school+' lúc 8 rưỡi',['HIU','HUIT','IU','HCMUTE','FPTU','EIU']).destination_school,school);
  }
  assert.equal(parseSearchText('đi UTE lúc 7h05').destination_school,'HCMUTE');
  assert.equal(parseSearchText('đi HCM_UATUNI').destination_school,undefined);
  assert.equal(parseSearchText('đi UATUNI',['UATUNI']).destination_school,'UATUNI');
  assert.equal(parseSearchText('đi HCMUS',['UATUNI']).destination_school,undefined);
});
test('Vietnamese search parses time, valid dorm buildings and dates without substring guesses',()=>{
  const now=new Date('2026-12-08T18:00:00Z');
  assert.equal(parseSearchText('Mai đi A15 lúc 8 rưỡi',undefined,now).date,'2026-12-10');
  assert.equal(parseSearchText('Mai đi A15 lúc 8 rưỡi').pickup_building,'A15');
  for(const [text,time] of [['8 rưỡi','08:30'],['8 giờ rưỡi','08:30'],['7h05','07:05'],['23:59','23:59'],['7 giờ','07:00']])assert.equal(parseSearchText(text).pickup_time,time);
  for(const text of ['25h00','8h75','A99'])assert.equal(parseSearchText(text).pickup_time,undefined);
  assert.equal(parseSearchText('A99').pickup_building,undefined);
  assert.equal(parseSearchText('đường Maihọc',undefined,now).date,undefined);
  assert.equal(parseSearchText('ngày 29/02/2028').date,'2028-02-29');
  assert.equal(parseSearchText('ngày 30/02/2026').date,undefined);
});
test('AI search output rejects objects, unknown schools and invalid dates or times',()=>{
  const malformed={date:'2026-02-30',pickup_time:'25:00',pickup_building:{code:'B2'},destination_school:['HCMUS'],class_period:1.5};
  assert.deepEqual(sanitizeSearchIntent(malformed,'query'),{raw_query:'query'});
  assert.deepEqual(sanitizeSearchIntent(null,'query'),{raw_query:'query'});
  assert.deepEqual(sanitizeSearchIntent({date:'2028-02-29',pickup_time:'07:30',pickup_building:'b2',destination_school:'UTE',class_period:1},'query'),{raw_query:'query',date:'2028-02-29',pickup_time:'07:30',pickup_building:'B2',destination_school:'HCMUTE',class_period:1});
  assert.deepEqual(sanitizeSearchIntent({destination_school:'HCMUS'},'query',['UATUNI']),{raw_query:'query'});
});

test('password recovery distinguishes email configuration and rate limits without leaking provider details',()=>{
  assert.match(passwordRecoveryError({code:'email_address_not_authorized',status:403}),/liên hệ quản trị/);
  assert.match(passwordRecoveryError({code:'over_email_send_rate_limit',status:429}),/giới hạn/);
  const provider={code:'unexpected_failure',status:500,message:'secret-token admin@example.com'};
  assert.deepEqual(safeAuthDiagnostic(provider),{event:'password_recovery_failed',code:'unexpected_failure',status:500});
  assert.doesNotMatch(passwordRecoveryError(provider),/secret-token|admin@example/);
  assert.equal(safeAuthDiagnostic({code:'token=secret',status:200}).code,'unknown');
});

test('live route catalog preserves all configured routes and exact campuses without substring collisions',()=>{
  const fixture=JSON.parse(readFileSync('tests/fixtures/production-reference-20261207.json','utf8'));
  const catalog=buildTripCatalog(fixture.locations,fixture.routes);
  assert.equal(catalog.length,120);
  assert.equal(catalog.find(r=>r.pickupArea==='KHU_A'&&r.destinationCode==='HCM_HCMUS_CS1').campus,'Cơ sở 1 (Nguyễn Văn Cừ)');
  assert.equal(catalog.find(r=>r.destinationCode==='BD_HCMUT_CS2').university,'HCMUT');
  assert.equal(catalog.find(r=>r.destinationCode==='HCM_HIU').university,'HIU');
  assert.equal(catalog.find(r=>r.destinationCode==='HCM_IU').university,'IU');
  assert.equal(catalog.find(r=>r.destinationCode==='HCM_UTE').university,'HCMUTE');
  assert.equal(buildTripCatalog(fixture.locations,fixture.routes.map(r=>({...r,status:'inactive'}))).length,0);
});

test('document upload checks image bytes, media type and size before uploading',async()=>{
  assert.ok('error' in await validateDormCard(null));
  assert.ok('error' in await validateDormCard(new File(['fake image'],'card.jpg',{type:'image/jpeg'})));
  const png=new Uint8Array([137,80,78,71,13,10,26,10]);
  assert.ok('error' in await validateDormCard(new File([png],'card.jpg',{type:'image/jpeg'})));
  const valid=await validateDormCard(new File([png],'card.png',{type:'image/png'}));
  assert.equal(valid.mime,'image/png');
  const large=new Uint8Array(DORM_CARD_MAX_BYTES+1);large.set(png);
  assert.ok('error' in await validateDormCard(new File([large],'large.png',{type:'image/png'})));
});
test('Vietnam local date crosses midnight correctly',()=>{assert.equal(domain.localDate(new Date('2026-11-21T18:00:00Z')),'2026-11-22');});
test('departure rejects invalid dates, times and departures in the past',()=>{
  const now=Date.parse('2026-11-21T16:00:00Z');
  assert.equal(domain.isFutureDeparture('2026-11-22','00:01',now),true);
  for(const [date,time] of [['2026-02-30','07:00'],['2026-13-01','07:00'],['2026-11-22','24:01'],['2026-11-21','22:59'],['invalid','07:00']])assert.equal(domain.isFutureDeparture(date,time,now),false,date+' '+time);
});
test('search date validation rejects rolled-over or malformed calendar dates',()=>{
  assert.equal(domain.isCalendarDate('2028-02-29'),true);
  for(const date of ['2026-02-29','2026-02-30','2026-13-01','not-a-date']) assert.equal(domain.isCalendarDate(date),false);
});
test('callback blocks external and backslash redirects',()=>{
  for(const input of ['https://evil.example','//evil.example','/\\evil.example','/\r\nevil'])assert.equal(domain.safeNext(input),'/dashboard');
  assert.equal(domain.safeNext('/reset-password'),'/reset-password');
});
test('trip cannot skip start or reopen a completed trip',()=>{
  assert.equal(domain.canTransition('full','in_progress'),true);
  assert.equal(domain.canTransition('in_progress','completed'),true);
  assert.equal(domain.canTransition('open','completed'),false);
  assert.equal(domain.canTransition('completed','open'),false);
});
test('ratings reject fractional, zero and out of range scores',()=>{for(const n of [0,6,2.5,NaN])assert.equal(domain.validScore(n),false);assert.equal(domain.validScore(5),true);});
test('profile maps canonical fields without inventing a five-star rating',()=>{
  const profile=toAppProfile({id:'p',role:'user',verification_status:'verified',account_status:'active',average_rating:0});
  assert.equal(profile.role,'USER');assert.equal(profile.dorm_card_verified,'VERIFIED');assert.equal(profile.rating,0);
  assert.equal(toAppProfile({id:'p',account_status:'banned'}).status,'BLOCKED');
});
test('normalized trip uses joined driver alias, canonical date and persisted price',()=>{
  const trip=toAppTripDTO({id:'t',driver_id:'d',driver:{id:'d',full_name:'Tài xế',verification_status:'verified'},status:'full',trip_date:'2027-01-01',date:'2026-01-01',departure_time:'07:30:00',distance_meters_snapshot:2500,price_snapshot:0,available_seats:0});
  assert.equal(trip.driver.full_name,'Tài xế');assert.equal(trip.status,'ACCEPTED');assert.equal(trip.date,'2027-01-01');
  assert.equal(trip.pickup_time,'07:30');assert.equal(trip.available_seats,0);assert.equal(trip.suggested_price,0);assert.equal(trip.distance_km,2.5);
});
test('request mapping normalizes nested trip and lowercase request status',()=>{
  const request=toAppRequest({id:'r',status:'accepted',message:'Đi cùng',trip:{id:'t',status:'full',departure_time:'06:30:00'}});
  assert.equal(request.status,'ACCEPTED');assert.equal(request.trip.status,'ACCEPTED');assert.equal(request.message,'Đi cùng');
});
test('matching excludes a different dorm, campus, full trip or departed trip',()=>{
  const date=domain.localDate(new Date(Date.now()+86400000));
  const base={id:'t',date,pickup_time:'07:00',available_seats:1,status:'OPEN',destination_university:'HCMUS',destination_campus:'CS2',pickup_area:'KHU_B'};
  const criteria={date,pickup_time:'07:02',passenger_university:'HCMUS',passenger_campus:'CS2',dorm_area:'KHU_B'};
  const trips=[base,{...base,id:'area',pickup_area:'KHU_A'},{...base,id:'campus',destination_campus:'CS1'},{...base,id:'full',available_seats:0},{...base,id:'past',date:'2020-01-01'}];
  assert.deepEqual(filterCompatibleTrips(trips,criteria).map(t=>t.id),['t']);
});
