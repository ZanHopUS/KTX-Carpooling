import Link from 'next/link';
import {requireSession} from '@/lib/session';
import CreateTripClient from './CreateTripClient';
import {PageShell,Card} from '@/components/PageShell';
import {getTripCatalog} from '@/lib/routeCatalog';
export default async function CreateTripPage(){
  const {supabase,user,profile}=await requireSession();
  if(profile.verification_status!=='verified'||profile.account_status!=='active'||!user.email_confirmed_at)return <PageShell title="Xác minh trước khi đăng chuyến"><Card><p>Bạn cần xác minh email và thẻ KTX để đăng chuyến.</p><Link className="btn btn-primary" href="/profile/verify">Xác minh thẻ KTX</Link><Link className="btn btn-secondary" href="/check-email">Xác nhận email</Link></Card></PageShell>;
  const {data,error}=await supabase.from('vehicles').select('id,license_plate,brand').eq('owner_id',user.id).eq('is_active',true);
  if(error)throw new Error('Không tải được phương tiện.');
  if(!data?.length)return <PageShell title="Thêm xe trước khi đăng chuyến"><Card><p>Khai báo phương tiện thật để hành khách nhận diện khi đón.</p><Link className="btn btn-primary" href="/profile/vehicles">Thêm phương tiện</Link></Card></PageShell>;
  const catalog=await getTripCatalog(supabase);
  if(!catalog.length)return <PageShell title="Chưa có tuyến đường"><Card><p>Quản trị viên cần cấu hình tuyến KTX đến trường trước khi đăng chuyến.</p></Card></PageShell>;
  return <CreateTripClient vehicles={data} catalog={catalog}/>;
}
