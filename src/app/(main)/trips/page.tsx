import {requireSession} from '@/lib/session';
import {localDate,isCalendarDate} from '@/lib/domain';
import {toAppTripDTO} from '@/lib/mappers/tripMapper';
import TripsSearchClient from './TripsSearchClient';
import {getTripCatalog} from '@/lib/routeCatalog';
export default async function TripsPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
  const params=await searchParams;
  const raw=Object.fromEntries(Object.entries(params).map(([key,value])=>[key,Array.isArray(value)?value[0]:value]));
  const {supabase}=await requireSession();
  const catalog=await getTripCatalog(supabase);
  const university=catalog.find(r=>r.university===raw.university)?.university||catalog.find(r=>r.university==='HCMUS')?.university||catalog[0]?.university||'HCMUS';
  const date=isCalendarDate(raw.date||'')&&raw.date!>=localDate()?raw.date!:localDate();
  const time=/^([01]\d|2[0-3]):[0-5]\d$/.test(raw.time||'')?raw.time!:'07:00';
  const dormArea=raw.dormArea==='KHU_A'?'KHU_A':'KHU_B';
  const campus=raw.campus?.slice(0,150)||'',q=raw.q?.trim().slice(0,100)||'';
  const page=Math.min(10000,Math.max(1,Math.floor(Number(raw.page)||1)));
  const [hour,minute]=time.split(':').map(Number);const total=hour*60+minute;
  const format=(n:number)=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
  let query=supabase.from('trips').select('*,driver:profiles!driver_id(*)',{count:'exact'}).eq('status','open').eq('trip_date',date).eq('pickup_area',dormArea).eq('destination_university',university).gt('available_seats',0)
    .gte('departure_time',format(Math.max(0,total-5))).lte('departure_time',format(Math.min(1439,total+5))+':59');
  if(date===localDate())query=query.gt('departure_time',new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit',second:'2-digit'}).format(new Date()));
  if(campus)query=query.eq('destination_campus',campus);
  if(q)query=query.ilike('pickup_point','%'+q+'%');
  const {data,error,count}=await query.order('departure_time').order('id').range((page-1)*20,page*20-1);
  if(error)throw new Error('Không tải được danh sách chuyến đi.');
  return <div className="mx-auto max-w-6xl px-4 sm:px-6"><TripsSearchClient key={[date,time,university,dormArea,campus,q,page].join('|')} initialTrips={(data||[]).map(toAppTripDTO)} filters={{date,time,university,dormArea,campus,q}} catalog={catalog} page={page} total={count||0}/></div>;
}
