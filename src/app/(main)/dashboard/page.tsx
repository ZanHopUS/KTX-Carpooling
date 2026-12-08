import Link from 'next/link';
import Icon from '@/components/Icon';
import {requireSession} from '@/lib/session';
import {PageShell,Card,Empty} from '@/components/PageShell';
import {localDate} from '@/lib/domain';
export default async function DashboardPage(){
  const {supabase,user,profile}=await requireSession();
  const [trips,pending,notifications]=await Promise.all([
    supabase.from('trips').select('id,pickup_point,destination_university,trip_date,departure_time,status').or('driver_id.eq.'+user.id+',accepted_passenger_id.eq.'+user.id).gte('trip_date',localDate()).in('status',['open','full','in_progress']).order('trip_date').order('departure_time').limit(8),
    supabase.from('trip_requests').select('id',{count:'exact',head:true}).eq('passenger_id',user.id).eq('status','pending'),
    supabase.from('notifications').select('id',{count:'exact',head:true}).eq('user_id',user.id).eq('is_read',false),
  ]);
  if(trips.error||pending.error||notifications.error)throw new Error('Không tải được tổng quan.');
  return <PageShell title={'Xin chào, '+profile.full_name+'!'} description="Theo dõi lịch trình, yêu cầu và thông báo của bạn.">
    <section className="dashboard-hero"><div><span className="eyebrow text-blue-100">HÔM NAY BẠN ĐI ĐÂU?</span><h2>Một chuyến đi, thêm một kết nối.</h2><p>Tìm bạn cùng tuyến đến trường, hoặc chia sẻ chỗ ngồi còn trống.</p></div><Link className="btn" href="/trips">Tìm chuyến <Icon name="arrow" size={18}/></Link></section>
    {(!user.email_confirmed_at||profile.verification_status!=='verified')&&<Card><h2 className="font-bold">Hoàn tất xác minh để ghép xe</h2><p className="text-sm">Xác nhận email sinh viên và gửi ảnh thẻ KTX để quản trị viên kiểm tra.</p><Link className="btn btn-primary" href="/profile/verify">Xác minh thẻ KTX</Link>{!user.email_confirmed_at&&<Link className="btn btn-secondary" href="/check-email">Xác nhận email</Link>}</Card>}
    <div className="dashboard-stats grid gap-4 sm:grid-cols-3">{[['/history','Chuyến hoàn thành',profile.completed_trip_count],['/requests','Yêu cầu đang chờ',pending.count||0],['/notifications','Thông báo chưa đọc',notifications.count||0]].map(([href,label,value])=><Card key={String(href)}><Link className="flex items-center justify-between" href={String(href)}>{label}<Icon name="arrow" size={16}/></Link><p>{value}</p></Card>)}</div>
    <div className="flex flex-wrap gap-3"><Link className="btn btn-primary" href="/trips">Tìm chuyến</Link><Link className="btn btn-secondary" href="/trips/create">Đăng chuyến</Link><Link className="btn btn-secondary" href="/profile/vehicles">Phương tiện</Link></div>
    <h2 className="font-bold">Lịch trình sắp tới</h2>{!trips.data?.length&&<Empty>Chưa có chuyến sắp tới.</Empty>}
    {trips.data?.map(t=><Card key={t.id}><Link className="font-bold text-blue-700" href={'/trips/'+t.id}>{t.pickup_point} → {t.destination_university}</Link><p className="text-sm">{t.trip_date} · {t.departure_time.slice(0,5)} · {t.status==='open'?'Đang nhận yêu cầu':t.status==='full'?'Đã ghép xe':'Đang di chuyển'}</p></Card>)}
  </PageShell>;
}
