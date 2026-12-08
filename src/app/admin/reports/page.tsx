import {requireSession} from '@/lib/session';
import {PageShell,Card,Empty} from '@/components/PageShell';
import ActionForm from '@/components/ActionForm';
import {reviewReport} from '../actions';
export default async function AdminReportsPage(){
  const {supabase}=await requireSession({admin:true});
  const {data,error}=await supabase.from('trip_reports').select('*').order('created_at',{ascending:false}).limit(100);
  if(error)throw new Error('Không tải được báo cáo.');
  return <PageShell title="Xử lý báo cáo" description="Ghi rõ kết quả xử lý để sinh viên theo dõi.">{!data?.length&&<Empty>Không có báo cáo.</Empty>}{data?.map(r=><Card key={r.id}><h2 className="font-bold">{r.reason}</h2><p className="whitespace-pre-wrap text-sm">{r.description}</p><p className="text-xs text-slate-600">Chuyến: {r.trip_id} · Người gửi: {r.reporter_id} · Trạng thái: {r.status}</p><ActionForm action={reviewReport} label="Lưu kết quả xử lý"><input type="hidden" name="reportId" value={r.id}/><label className="field-label">Kết quả<select className="field" name="status" defaultValue={r.status==='pending'?'reviewing':r.status}><option value="reviewing">Đang xem xét</option><option value="resolved">Đã xử lý</option><option value="rejected">Không chấp nhận</option></select></label><label className="field-label">Phản hồi<textarea className="field" name="note" defaultValue={r.resolution_note||''} required minLength={5} maxLength={1000}/></label></ActionForm></Card>)}</PageShell>;
}
