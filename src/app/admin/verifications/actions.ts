'use server';
import { getSession, actionError } from '@/lib/session';
import { UUID_PATTERN } from '@/lib/domain';
import { revalidatePath } from 'next/cache';

export async function reviewDocument(formData: FormData) {
  const { supabase, user, error } = await getSession({ admin: true });
  if (!user) return { error: error! };
  const documentId = String(formData.get('documentId') || ''), approve = formData.get('decision') === 'approve', note = String(formData.get('note') || '').trim();
  if (!UUID_PATTERN.test(documentId) || (!approve && note.length < 5) || note.length > 1000) return { error: 'Nhập lý do từ chối ít nhất 5 ký tự.' };
  const { error: rpcError } = await supabase.rpc('ktx_review_document', { p_document_id: documentId, p_approve: approve, p_note: note });
  if (rpcError) return { error: actionError(rpcError) };
  revalidatePath('/admin/verifications'); revalidatePath('/profile');
  return { success: true };
}
