import Link from 'next/link';
import {requireSession} from '@/lib/session';
import {PageShell,Card,Empty} from '@/components/PageShell';
export default async function AdminTripsPage(){
  const {supabase}=await requireSession({admin:true});
  const {data,error}=await supabase.from('trips').select('id,trip_date,departure_time,pickup_point,destination_university,status').order('created_at',{ascending:false}).limit(100);
  if(error)throw new Error('Không tải được chuyến đi.');
  return <PageShell title="Theo dõi chuyến đi" description="100 chuyến mới nhất.">{!data?.length&&<Empty>Chưa có chuyến đi.</Empty>}{data?.map(t=><Card key={t.id}><Link className="font-bold text-blue-700" href={'/trips/'+t.id}>{t.pickup_point} → {t.destination_university}</Link><p className="text-sm">{t.trip_date} · {t.departure_time} · {t.status}</p></Card>)}</PageShell>;
}
