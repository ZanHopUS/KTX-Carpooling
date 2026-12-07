import { requireSession } from '@/lib/session';
import { PageShell, Card } from '@/components/PageShell';
import ActionForm from '@/components/ActionForm';
import { uploadDormCardAction } from '../actions';
import { DORM_AREAS, DORM_BUILDINGS } from '@/utils/constants';

export default async function VerifyPage() {
  const { supabase, profile, user } = await requireSession();
  const { data, error } = await supabase.from('document_verifications').select('status,rejection_reason,created_at').eq('user_id',user.id).eq('document_type','dorm_card').order('created_at',{ascending:false}).limit(1).maybeSingle();
  if (error) throw new Error('Không tải được trạng thái hồ sơ xác minh.');
  return <PageShell title="Xác minh thẻ KTX" description="Ảnh JPEG, PNG hoặc WebP, tối đa 3 MB. Chỉ bạn và quản trị viên được xem ảnh.">
    <Card>
      {data && <p role="status">Hồ sơ gần nhất: {data.status === 'pending' ? 'Đang chờ duyệt' : data.status === 'verified' ? 'Đã duyệt' : data.status === 'rejected' ? 'Bị từ chối' : 'Hết hiệu lực'}{data.rejection_reason && ' — ' + data.rejection_reason}</p>}
      {profile.verification_status === 'verified' ? <p>Hồ sơ đã được xác minh. Liên hệ quản trị viên nếu thông tin cần thay đổi.</p> :
      <ActionForm action={uploadDormCardAction} label="Gửi hồ sơ xác minh">
        <label className="field-label">Mã số sinh viên<input name="studentId" className="field" defaultValue={profile.student_id || ''} required maxLength={40}/></label>
        <label className="field-label">Khu KTX<select name="dormArea" className="field" defaultValue={profile.dorm_area || 'KHU_B'}>{DORM_AREAS.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
        <label className="field-label">Tòa nhà<select name="dormBuilding" className="field" defaultValue={profile.dorm_building || 'B1'}>{Object.entries(DORM_BUILDINGS).map(([area,buildings])=><optgroup key={area} label={area}>{buildings.map(b=><option key={area+b} value={b}>{b}</option>)}</optgroup>)}</select></label>
        <label className="field-label">Ảnh thẻ KTX<input className="field" type="file" name="dormCardFile" accept="image/jpeg,image/png,image/webp" required/></label>
      </ActionForm>}
    </Card>
  </PageShell>;
}
