import Link from 'next/link';
import { requireSession } from '@/lib/session';
import { toAppTripDTO } from '@/lib/mappers/tripMapper';
import { PageShell,Card,Empty } from '@/components/PageShell';
import TripControls from '@/components/TripControls';
import { formatVND } from '@/lib/pricing';
const labels:Record<string,string>={OPEN:'Đang nhận yêu cầu',ACCEPTED:'Đã ghép xe',IN_PROGRESS:'Đang đi',COMPLETED:'Hoàn thành',CANCELLED:'Đã hủy',EXPIRED:'Hết hạn'};
export default async function HistoryPage() {
  const {supabase,user}=await requireSession();
  const [owned,requests]=await Promise.all([
    supabase.from('trips').select('*,driver:profiles!driver_id(*)').eq('driver_id',user.id).order('trip_date',{ascending:false}).limit(100),
    supabase.from('trip_requests').select('trip:trips!trip_id(*,driver:profiles!driver_id(*))').eq('passenger_id',user.id).order('created_at',{ascending:false}).limit(100),
  ]);
  if(owned.error || requests.error) throw new Error('Không tải được lịch sử chuyến.');
  const rows=new Map<string,ReturnType<typeof toAppTripDTO>>();
  const joinedTrips=new Set<string>();
  for(const row of owned.data||[]) { rows.set(row.id,toAppTripDTO(row)); joinedTrips.add(row.id); }
  for(const row of requests.data||[]) { const raw=row.trip as unknown as Record<string,unknown>|null; if(raw) { const trip=toAppTripDTO(raw);rows.set(trip.id,trip);if(raw.accepted_passenger_id===user.id)joinedTrips.add(trip.id); } }
  const trips=[...rows.values()].sort((a,b)=>(b.date+b.pickup_time).localeCompare(a.date+a.pickup_time));
  return <PageShell title="Chuyến đi của tôi" description="Tối đa 100 chuyến gần nhất ở mỗi vai trò, gồm cả chuyến đã gửi yêu cầu.">
    {!trips.length && <Empty>Chưa có chuyến đi. <Link href="/trips" className="text-blue-700">Tìm chuyến đầu tiên</Link></Empty>}
    {trips.map(trip=><Card key={trip.id}><div className="flex flex-wrap justify-between gap-2"><h2 className="font-bold">{trip.pickup_point} → {trip.destination_university}</h2><span className="text-sm text-blue-700">{labels[trip.status]}</span></div>
      <p className="text-sm">{trip.date} · {trip.pickup_time} · {trip.driver_id===user.id?'Tài xế':joinedTrips.has(trip.id)?'Hành khách':'Đã gửi yêu cầu'} · {formatVND(trip.suggested_price)}</p>
      <div className="flex flex-wrap gap-3"><Link href={'/trips/'+trip.id} className="text-blue-700">Chi tiết</Link>{joinedTrips.has(trip.id)&&['ACCEPTED','IN_PROGRESS','COMPLETED'].includes(trip.status)&&<Link href={'/trips/'+trip.id+'/chat'} className="text-blue-700">Chat / Đánh giá</Link>}<Link href={'/reports?trip='+trip.id} className="text-slate-600">Báo cáo sự cố</Link></div>
      {trip.driver_id===user.id&&<TripControls tripId={trip.id} status={trip.status}/>}
    </Card>)}
  </PageShell>;
}
