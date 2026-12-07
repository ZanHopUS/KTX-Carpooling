import {requireSession} from '@/lib/session';
import {PageShell,Card,Empty} from '@/components/PageShell';
import ActionForm from '@/components/ActionForm';
import {reportTrip} from './actions';
import {UUID_PATTERN} from '@/lib/domain';
export default async function ReportsPage({searchParams}:{searchParams:Promise<{trip?:string}>}){
  const params=await searchParams;const trip=UUID_PATTERN.test(params.trip||'')?params.trip!:'';
  const {supabase,user}=await requireSession();
  const {data,error}=await supabase.from('trip_reports').select('*').eq('reporter_id',user.id).order('created_at',{ascending:false}).limit(50);
  if(error)throw new Error('Không tải được báo cáo.');
  const labels:Record<string,string>={pending:'Chờ xử lý',reviewing:'Đang xem xét',resolved:'Đã xử lý',rejected:'Không chấp nhận'};
  return <PageShell title="Báo cáo sự cố" description="Gửi báo cáo từ trang chi tiết hoặc lịch sử chuyến. Chỉ báo cáo sự việc liên quan đến chuyến của bạn.">
    {trip&&<Card><ActionForm action={reportTrip} label="Gửi báo cáo"><input type="hidden" name="trip" value={trip}/><label className="field-label">Lý do<input className="field" name="reason" required minLength={5} maxLength={200}/></label><label className="field-label">Mô tả chi tiết<textarea className="field" name="description" maxLength={2000}/></label></ActionForm></Card>}
    {!data?.length&&<Empty>Bạn chưa gửi báo cáo nào.</Empty>}
    {data?.map(r=><Card key={r.id}><h2 className="font-bold">{r.reason}</h2><p className="text-sm">{r.description}</p><p className="text-sm text-blue-700">{labels[r.status]}</p>{r.resolution_note&&<p>Phản hồi: {r.resolution_note}</p>}</Card>)}
  </PageShell>;
}
