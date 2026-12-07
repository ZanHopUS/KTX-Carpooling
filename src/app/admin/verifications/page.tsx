import { requireSession } from '@/lib/session';
import ActionForm from '@/components/ActionForm';
import { PageShell, Card, Empty } from '@/components/PageShell';
import { reviewDocument } from './actions';
import Link from 'next/link';

export default async function AdminVerificationsPage() {
  const { supabase } = await requireSession({ admin: true });
  const { data, error } = await supabase.from('document_verifications').select('*,profile:profiles!user_id(full_name,email,student_id,university,dorm_area,dorm_building)').eq('document_type','dorm_card').eq('status','pending').order('created_at');
  if (error) throw new Error('Không tải được hồ sơ xác minh.');
  const documents = await Promise.all((data || []).map(async doc => {
    const { data: signed } = await supabase.storage.from('verification_docs').createSignedUrl(doc.document_url, 300);
    return { ...doc, signedUrl: signed?.signedUrl };
  }));
  return <PageShell title="Duyệt thẻ KTX" description="Kiểm tra thông tin và ảnh thẻ trước khi duyệt. Liên kết ảnh có hiệu lực 5 phút.">
    <Link href="/admin" className="text-blue-700">← Quản trị</Link>
    {!documents.length && <Empty>Không có hồ sơ chờ duyệt.</Empty>}
    <div className="grid gap-5 md:grid-cols-2">{documents.map(doc => <Card key={doc.id}>
      <h2 className="font-bold">{doc.profile?.full_name}</h2><p className="text-sm">{doc.profile?.email} · {doc.profile?.university}</p>
      <p className="text-sm">MSSV: {doc.profile?.student_id} · {doc.profile?.dorm_area} / {doc.profile?.dorm_building}</p>
      {doc.signedUrl ? <a href={doc.signedUrl} target="_blank" rel="noreferrer" className="btn btn-secondary">Mở ảnh thẻ riêng tư</a> : <p role="alert" className="text-red-700">Không mở được ảnh. Vui lòng tải lại trang trước khi duyệt.</p>}
      <ActionForm action={reviewDocument} label="Lưu kết quả">
        <input type="hidden" name="documentId" value={doc.id} />
        <label className="field-label">Kết quả<select name="decision" className="field" required><option value="approve">Chấp nhận</option><option value="reject">Từ chối</option></select></label>
        <label className="field-label">Lý do (bắt buộc khi từ chối)<textarea className="field" name="note" maxLength={1000} /></label>
      </ActionForm>
    </Card>)}</div>
  </PageShell>;
}
