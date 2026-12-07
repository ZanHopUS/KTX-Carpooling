import {requireSession} from '@/lib/session';
import {PageShell,Card,Empty} from '@/components/PageShell';
export default async function AuditPage(){
  const {supabase}=await requireSession({admin:true});
  const {data,error}=await supabase.from('admin_actions').select('*').order('created_at',{ascending:false}).limit(100);
  if(error)throw new Error('Không tải được nhật ký.');
  return <PageShell title="Nhật ký quản trị" description="100 thao tác quản trị gần nhất.">{!data?.length&&<Empty>Chưa có thao tác quản trị.</Empty>}{data?.map(a=><Card key={a.id}><h2 className="font-bold">{a.action_type}</h2><p className="text-sm">{a.note}</p><p className="break-all text-xs text-slate-600">{a.target_table} / {a.target_id} · Admin: {a.admin_id} · {new Date(a.created_at).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})}</p></Card>)}</PageShell>;
}
