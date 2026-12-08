import { requireSession } from '@/lib/session';
import { PageShell,Card,Empty } from '@/components/PageShell';
import ActionForm from '@/components/ActionForm';
import { createVehicle,toggleVehicle } from './actions';

export default async function VehiclesPage() {
  const { supabase,user } = await requireSession();
  const {data,error} = await supabase.from('vehicles').select('*').eq('owner_id',user.id).order('created_at',{ascending:false});
  if(error) throw new Error('Không tải được phương tiện.');
  return <PageShell title="Phương tiện của tôi" description="Khai báo thông tin xe thật để người đi cùng dễ nhận diện. Chỉ xe đang sử dụng mới xuất hiện trong form đăng chuyến.">
    {!data?.length && <Empty>Bạn chưa khai báo phương tiện.</Empty>}
    <div className="grid gap-4 sm:grid-cols-2">{data?.map(v=><Card key={v.id}><h2 className="font-bold">{v.license_plate}</h2><p>{v.brand} · {v.color}</p><p className="text-sm">Giấy tờ: {v.verification_status === 'verified' ? 'Đã xác minh' : 'Chưa xác minh'} · {v.is_active?'Đang sử dụng':'Ngừng sử dụng'}</p><ActionForm action={toggleVehicle} label={v.is_active?'Ngừng sử dụng':'Sử dụng xe này'}><input type="hidden" name="id" value={v.id}/><input type="hidden" name="active" value={String(!v.is_active)}/></ActionForm></Card>)}</div>
    <Card><h2 className="font-bold">Thêm phương tiện</h2><ActionForm action={createVehicle} label="Thêm xe">
      <label className="field-label">Loại xe<select className="field" name="vehicleType"><option value="motorbike">Xe máy</option><option value="electric_motorbike">Xe máy điện</option></select></label>
      <label className="field-label">Biển số<input className="field" name="licensePlate" required maxLength={20}/></label>
      <label className="field-label">Hãng xe<input className="field" name="brand" required maxLength={60}/></label>
      <label className="field-label">Màu xe<input className="field" name="color" maxLength={40}/></label>
    </ActionForm></Card>
  </PageShell>;
}
