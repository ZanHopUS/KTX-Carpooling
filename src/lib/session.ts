import { createClient } from '@/utils/supabase/server';
import { redirect } from 'next/navigation';

export async function getSession(options: { verified?: boolean; admin?: boolean } = {}) {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return { error: 'Bạn cần đăng nhập.', supabase, user: null, profile: null };
  const { data: profile, error: profileError } = await supabase.from('profiles').select('*').eq('id', user.id).single();
  if (profileError || !profile) return { error: 'Không tải được hồ sơ. Vui lòng thử lại.', supabase, user: null, profile: null };
  if (['suspended', 'banned'].includes(profile.account_status)) return { error: 'Tài khoản đang bị khóa.', supabase, user: null, profile: null };
  if (options.admin && profile.role !== 'admin') return { error: 'Bạn không có quyền quản trị.', supabase, user: null, profile: null };
  if (options.verified && (!user.email_confirmed_at || profile.verification_status !== 'verified' || profile.account_status !== 'active')) {
    return { error: 'Vui lòng xác minh email và thẻ KTX trước khi ghép chuyến.', supabase, user: null, profile: null };
  }
  return { error: null, supabase, user, profile };
}
export async function requireSession(options: { verified?: boolean; admin?: boolean } = {}) {
  const session = await getSession(options);
  if (!session.user) {
    if (session.error === 'Bạn không có quyền quản trị.') redirect('/dashboard');
    if (session.error === 'Tài khoản đang bị khóa.') redirect('/account-unavailable');
    if (session.error === 'Bạn cần đăng nhập.') redirect('/login');
    if (options.verified) redirect('/profile/verify');
    throw new Error(session.error || 'Không tải được hồ sơ.');
  }
  return { ...session, user: session.user, profile: session.profile! };
}
export function actionError(error: { code?: string; message?: string }) {
  if (error.code === 'PGRST202') return 'Hệ thống chưa cập nhật dữ liệu nghiệp vụ. Vui lòng liên hệ quản trị viên.';
  if (error.code === '23505') return 'Thông tin này đã tồn tại.';
  if (error.code === '42501') return 'Bạn không có quyền thực hiện thao tác này.';
  return error.message || 'Không thể xử lý. Vui lòng thử lại.';
}
