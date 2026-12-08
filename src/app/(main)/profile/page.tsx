import Link from 'next/link';
import Avatar from '@/components/Avatar';
import { requireSession } from '@/lib/session';
import { PageShell, Card } from '@/components/PageShell';
import ActionForm from '@/components/ActionForm';
import { updateProfileAction } from './actions';
import { signOutAction } from '@/app/(auth)/actions';

export default async function ProfilePage() {
  const { profile, user } = await requireSession();
  return <PageShell title="Hồ sơ cá nhân" description="Thông tin liên hệ, xác minh cư dân KTX và phương tiện.">
    <Card><div className="profile-identity"><Avatar name={profile.full_name} size={72}/><div><span className="eyebrow">HỒ SƠ SINH VIÊN</span><h2 className="font-bold">{profile.full_name}</h2><p>{user.email}</p></div></div>
      <p className="text-sm">Email: {user.email_confirmed_at ? 'Đã xác nhận' : 'Chưa xác nhận'} · Thẻ KTX: {({unverified:'Chưa xác minh',pending:'Chờ duyệt',verified:'Đã xác minh',rejected:'Bị từ chối',expired:'Hết hạn'} as Record<string,string>)[profile.verification_status]}</p>
      <div className="profile-metrics grid grid-cols-3 gap-4"><p>Điểm đánh giá<br/><strong>{Number(profile.average_rating).toFixed(1)} / 5</strong></p><p>Chuyến hoàn thành<br/><strong>{profile.completed_trip_count}</strong></p><p>Chuyến đã hủy<br/><strong>{profile.cancelled_trip_count}</strong></p></div>
      <div className="flex flex-wrap gap-3"><Link className="btn btn-primary" href="/profile/verify">Xác minh thẻ KTX</Link><Link className="btn btn-secondary" href="/profile/vehicles">Phương tiện</Link><Link className="btn btn-secondary" href="/history">Lịch sử chuyến</Link>{profile.role === 'admin' && <Link className="btn btn-secondary" href="/admin">Quản trị</Link>}</div>
    </Card>
    <Card><h2 className="font-bold">Thông tin liên hệ</h2><ActionForm action={updateProfileAction}>
      <label className="field-label">Họ và tên<input className="field" name="fullName" defaultValue={profile.full_name} required minLength={2} maxLength={120} /></label>
      <label className="field-label">Số điện thoại<input className="field" type="tel" name="phone" defaultValue={profile.phone || ''} required maxLength={20} /></label>
    </ActionForm><form action={signOutAction}><button className="btn btn-secondary">Đăng xuất</button></form></Card>
  </PageShell>;
}
