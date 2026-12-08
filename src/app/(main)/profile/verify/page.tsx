import { requireSession } from '@/lib/session';
import { PageShell, Card } from '@/components/PageShell';
import ActionForm from '@/components/ActionForm';
import { uploadDormCardAction } from '../actions';
import DormFields from '@/components/DormFields';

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
        <DormFields initialArea={profile.dorm_area} initialBuilding={profile.dorm_building}/>
        <label className="field-label">Ảnh thẻ KTX<input className="field" type="file" name="dormCardFile" accept="image/jpeg,image/png,image/webp" required/></label>
      </ActionForm>}
    </Card>
  </PageShell>;
}
