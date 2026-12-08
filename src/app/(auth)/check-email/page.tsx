import Link from 'next/link';
import ActionForm from '@/components/ActionForm';
import {resendConfirmation} from '../actions';
export default function CheckEmailPage(){return <main className="mx-auto my-12 max-w-md space-y-5 rounded-3xl border bg-white p-7"><h1 className="text-2xl font-bold">Xác nhận email sinh viên</h1><p className="text-sm text-slate-600">Mở email từ KTX Carpooling và bấm liên kết xác nhận. Kiểm tra cả thư rác. Nếu liên kết hết hạn, gửi lại bên dưới.</p><ActionForm action={resendConfirmation} label="Gửi lại email"><label className="field-label">Email sinh viên<input className="field" type="email" name="email" required maxLength={254}/></label></ActionForm><Link className="text-blue-700" href="/login">Đăng nhập</Link></main>;}
