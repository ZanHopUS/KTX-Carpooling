'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { loginAction } from '../actions';
import { useHydrated } from '@/lib/useHydrated';

export default function LoginPage() {
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const hydrated = useHydrated();

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    try {
      const result = await loginAction(formData);
      if (result?.error) setErrorMsg(result.error);
    } catch { setErrorMsg('Không kết nối được. Vui lòng thử lại.'); }
    finally { setLoading(false); }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50/50 text-slate-800 font-sans selection:bg-blue-100 selection:text-blue-700">
      <div className="w-full max-w-md p-6 sm:p-8 bg-white rounded-3xl border border-slate-200/80 shadow-xl space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <Link href="/" className="inline-flex items-center gap-3 mb-1 group">
            <div className="relative w-10 h-10 rounded-xl overflow-hidden bg-blue-50 border border-blue-100 p-0.5 flex items-center justify-center shrink-0">
              <Image width={40} height={40} src="/Logo.png" alt="KTX Carpooling Logo" className="w-full h-full object-contain" />
            </div>
            <div className="text-left">
              <div className="font-black text-slate-900 leading-tight group-hover:text-blue-600 transition">KTX Carpooling</div>
              <div className="text-[10px] font-medium text-slate-500 tracking-normal">ĐHQG-HCM</div>
            </div>
          </Link>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">Đăng nhập tài khoản</h1>
          <p className="text-xs sm:text-sm text-slate-500 font-medium">
            Kết nối sinh viên KTX Khu A &amp; Khu B đi học cùng tuyến đường
          </p>
        </div>

        {errorMsg && (
          <div role="alert" className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium flex items-center gap-2">
            <svg className="w-5 h-5 flex-shrink-0 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Form */}
        <form method="post" onSubmit={handleSubmit}><fieldset disabled={!hydrated||loading} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
              Email sinh viên
            </label>
            <input
              id="login-email"
              autoComplete="username"
              name="email"
              type="email"
              required
              placeholder="sinhvien@student.hcmus.edu.vn"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-gray-300 text-gray-900 placeholder-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent transition"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="login-password" className="block text-xs font-semibold text-gray-700 uppercase tracking-wider">
                Mật khẩu
              </label>
            </div>
            <input
              id="login-password"
              autoComplete="current-password"
              name="password"
              type="password"
              required
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-gray-300 text-gray-900 placeholder-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent transition"
            />
            <div className="mt-3 text-right"><Link className="text-xs text-blue-700" href="/forgot-password">Quên mật khẩu?</Link></div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl shadow-sm transition disabled:opacity-50 text-sm flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span>Đang đăng nhập...</span>
              </>
            ) : (
              'Đăng nhập'
            )}
          </button>
        </fieldset></form>

        {/* Footer Link */}
        <div className="text-center text-xs text-gray-500 pt-4 border-t border-gray-100">
          Chưa có tài khoản?{' '}
          <Link href="/register" className="font-semibold text-blue-600 hover:text-blue-700 hover:underline">
            Đăng ký tài khoản sinh viên
          </Link>
        </div>
        <div className="text-center"><Link className="text-xs text-slate-500 hover:text-blue-700" href="/check-email">Gửi lại email xác nhận</Link></div>
      </div>
    </div>
  );
}
