'use server';
import { createClient } from '@/utils/supabase/server';
import { DORM_BUILDINGS, isValidStudentEmailDomain } from '@/utils/constants';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { passwordRecoveryError, safeAuthDiagnostic } from '@/lib/authErrors';

async function siteUrl() {
  if (process.env.NEXT_PUBLIC_SITE_URL) {
    const configured = new URL(process.env.NEXT_PUBLIC_SITE_URL);
    if (!['http:', 'https:'].includes(configured.protocol)) throw new Error('NEXT_PUBLIC_SITE_URL không hợp lệ.');
    return configured.origin;
  }
  const origin = (await headers()).get('origin');
  if (process.env.NODE_ENV !== 'production' && origin && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return origin;
  if (process.env.NODE_ENV === 'production') throw new Error('Chưa cấu hình NEXT_PUBLIC_SITE_URL để gửi email.');
  return 'http://localhost:3000';
}
export async function loginAction(formData: FormData) {
  const email = String(formData.get('email') || '').trim().toLowerCase(), password = String(formData.get('password') || '');
  if (!email || !password) return { error: 'Vui lòng nhập email và mật khẩu.' };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: 'Email hoặc mật khẩu không đúng, hoặc email chưa được xác nhận.' };
  redirect('/dashboard');
}
export async function registerAction(data: { fullName: string; email: string; phone: string; university: string; dormArea: string; dormBuilding: string; password: string }) {
  const email = data.email?.trim().toLowerCase();
  const buildings = DORM_BUILDINGS[data.dormArea as keyof typeof DORM_BUILDINGS] as readonly string[] | undefined;
  if (!isValidStudentEmailDomain(email || '') || !data.fullName?.trim() || data.fullName.trim().length < 2 || data.fullName.length > 120 || !/^[+0-9 ()-]{9,20}$/.test(data.phone || '') || !/^[A-Z0-9]{2,20}$/.test(data.university || '') || !buildings?.includes(data.dormBuilding) || !data.password || data.password.length < 8) return { error: 'Kiểm tra họ tên, số điện thoại, trường, tòa nhà, email sinh viên và mật khẩu ít nhất 8 ký tự.' };
  const supabase = await createClient();
  const { data: result, error } = await supabase.auth.signUp({ email, password: data.password, options: {
    emailRedirectTo: await siteUrl() + '/auth/callback',
    data: { full_name: data.fullName.trim(), phone: data.phone.trim(), university: data.university, dorm_area: data.dormArea, dorm_building: data.dormBuilding },
  } });
  if (error) return { error: 'Không thể đăng ký. Vui lòng thử lại hoặc đăng nhập nếu đã có tài khoản.' };
  if (result.session) redirect('/dashboard');
  redirect('/check-email');
}
export async function requestPasswordReset(formData: FormData) {
  const email = String(formData.get('email') || '').trim();
  if (!email || email.length > 254) return { error: 'Vui lòng nhập email hợp lệ.' };
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: await siteUrl() + '/auth/callback?next=/reset-password' });
  if (error) {
    console.error(safeAuthDiagnostic(error));
    return { error: passwordRecoveryError(error) };
  }
  return { success: true, message: 'Nếu email đã đăng ký, bạn sẽ nhận được liên kết đặt lại mật khẩu.' };
}
export async function resendConfirmation(formData: FormData) {
  const email = String(formData.get('email') || '').trim();
  if (!email || !isValidStudentEmailDomain(email)) return { error: 'Vui lòng nhập email sinh viên.' };
  const supabase = await createClient();
  const { error } = await supabase.auth.resend({ type: 'signup', email, options: { emailRedirectTo: await siteUrl() + '/auth/callback' } });
  if (error) return { error: 'Không thể gửi lại lúc này. Vui lòng thử lại sau.' };
  return { success: true, message: 'Kiểm tra hộp thư và thư rác để xác nhận email.' };
}
export async function resetPassword(formData: FormData) {
  const password = String(formData.get('password') || '');
  if (password.length < 8 || password !== formData.get('confirmPassword')) return { error: 'Mật khẩu phải có ít nhất 8 ký tự và trùng khớp.' };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Liên kết không hợp lệ hoặc đã hết hạn. Vui lòng yêu cầu liên kết mới.' };
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: 'Không thể đặt lại mật khẩu. Vui lòng thử liên kết mới.' };
  await supabase.auth.signOut();
  redirect('/login');
}
export async function signOutAction() { const supabase = await createClient(); await supabase.auth.signOut(); redirect('/login'); }
