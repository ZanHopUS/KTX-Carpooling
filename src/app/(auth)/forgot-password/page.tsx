import Link from 'next/link';
import ActionForm from '@/components/ActionForm';
import {requestPasswordReset} from '../actions';
export default function ForgotPasswordPage(){return <main className="mx-auto my-12 max-w-md space-y-5 rounded-3xl border bg-white p-7"><h1 className="text-2xl font-bold">Quên mật khẩu</h1><p className="text-sm text-slate-600">Nhập email đã đăng ký để nhận liên kết khôi phục.</p><ActionForm action={requestPasswordReset} label="Gửi liên kết"><label className="field-label">Email<input className="field" type="email" name="email" required maxLength={254}/></label></ActionForm><Link className="text-blue-700" href="/login">Quay lại đăng nhập</Link></main>;}
