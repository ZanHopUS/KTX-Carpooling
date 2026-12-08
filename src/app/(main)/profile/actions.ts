'use server';
import { getSession, actionError } from '@/lib/session';
import { DORM_BUILDINGS } from '@/utils/constants';
import { revalidatePath } from 'next/cache';
import { validateDormCard } from '@/lib/uploads';

export async function uploadDormCardAction(formData: FormData) {
  const { supabase, user, error } = await getSession();
  if (!user) return { error: error! };
  const validation = await validateDormCard(formData.get('dormCardFile'));
  if ('error' in validation) return validation;
  const { file, mime, extension } = validation;
  const studentId = String(formData.get('studentId') || '').trim(), dormArea = String(formData.get('dormArea') || ''), dormBuilding = String(formData.get('dormBuilding') || '');
  const buildings = DORM_BUILDINGS[dormArea as keyof typeof DORM_BUILDINGS] as readonly string[] | undefined;
  if (!studentId || studentId.length > 40 || !buildings?.includes(dormBuilding)) return { error: 'Nhập MSSV, khu KTX và tòa nhà hợp lệ.' };
  const path = user.id + '/' + crypto.randomUUID() + extension;
  const { error: uploadError } = await supabase.storage.from('verification_docs').upload(path, file, { contentType: mime, upsert: false });
  if (uploadError) return { error: 'Không tải được ảnh lên. Vui lòng thử lại.' };
  const { error: submitError } = await supabase.rpc('ktx_submit_document', { p_path: path, p_student_id: studentId, p_area: dormArea, p_building: dormBuilding });
  if (submitError) {
    await supabase.storage.from('verification_docs').remove([path]);
    return { error: actionError(submitError) };
  }
  for (const page of ['/profile','/profile/verify','/admin/verifications']) revalidatePath(page);
  return { success: true, message: 'Hồ sơ đã được gửi. Ảnh thẻ chỉ hiển thị cho bạn và quản trị viên.' };
}
export async function updateProfileAction(formData: FormData) {
  const { supabase, user, error } = await getSession();
  if (!user) return { error: error! };
  const fullName = String(formData.get('fullName') || '').trim(), phone = String(formData.get('phone') || '').trim();
  if (fullName.length < 2 || fullName.length > 120 || !/^[+0-9 ()-]{9,20}$/.test(phone)) return { error: 'Nhập họ tên và số điện thoại hợp lệ.' };
  const { error: updateError } = await supabase.from('profiles').update({ full_name: fullName, phone }).eq('id', user.id);
  if (updateError) return { error: actionError(updateError) };
  revalidatePath('/profile'); revalidatePath('/dashboard');
  return { success: true };
}
