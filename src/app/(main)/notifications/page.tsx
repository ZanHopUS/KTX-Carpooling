import Link from 'next/link';
import {requireSession} from '@/lib/session';
import {PageShell,Card,Empty} from '@/components/PageShell';
import ActionForm from '@/components/ActionForm';
import {markRead} from './actions';
export default async function NotificationsPage(){
  const {supabase,user}=await requireSession();
  const {data,error}=await supabase.from('notifications').select('*').eq('user_id',user.id).order('created_at',{ascending:false}).limit(100);
  if(error)throw new Error('Không tải được thông báo.');
  return <PageShell title="Thông báo" description="Yêu cầu đi cùng, kết quả xác minh và cập nhật chuyến đi.">
    <ActionForm action={markRead} label="Đánh dấu tất cả đã đọc"/>
    {!data?.length&&<Empty>Chưa có thông báo.</Empty>}
    {data?.map(n=><Card key={n.id}><h2 className={'font-bold '+(!n.is_read?'text-blue-700':'')}>{!n.is_read?'● ':''}{n.title}</h2><p>{n.content}</p><time className="text-xs text-slate-500">{new Date(n.created_at).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})}</time><div className="flex flex-wrap gap-4">{n.related_trip_id&&<Link className="text-blue-700" href={'/trips/'+n.related_trip_id}>Xem chuyến đi</Link>}{!n.is_read&&<ActionForm action={markRead} label="Đã đọc"><input type="hidden" name="id" value={n.id}/></ActionForm>}</div></Card>)}
  </PageShell>;
}
