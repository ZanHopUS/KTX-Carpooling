import Link from 'next/link';
import Image from 'next/image';
import { signOutAction } from '../(auth)/actions';
import { requireSession } from '@/lib/session';
import Avatar from '@/components/Avatar';
import AppNavigation from '@/components/AppNavigation';
export default async function MainLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireSession();
  return <div className="app-shell">
    <a href="#main-content" className="sr-only focus:not-sr-only focus:block focus:bg-white focus:p-3">Đến nội dung chính</a>
    <header className="app-header"><div className="app-header-inner">
      <Link href="/dashboard" className="brand"><Image src="/Logo.png" alt="" width={42} height={42} /><span>KTX Carpooling<small>CÙNG TUYẾN · CÙNG ĐI</small></span></Link>
      <AppNavigation />
      <div className="flex shrink-0 items-center gap-3"><Link href="/profile" title="Hồ sơ cá nhân" className="profile-shortcut"><Avatar name={profile.full_name} size={36} /><span className="hidden xl:block max-w-28 truncate text-xs font-semibold">{profile.full_name}</span></Link><form action={signOutAction}><button className="hidden xl:block text-xs text-slate-500 hover:text-blue-700">Đăng xuất</button></form></div>
    </div></header>
    <main id="main-content" className="app-content">{children}</main>
    <footer className="app-footer"><span>© {new Date().getFullYear()} KTX Carpooling <span className="hidden sm:inline">· Một hành trình, thêm kết nối.</span></span><div><Link href="/help">Hướng dẫn</Link><Link href="/privacy">Quyền riêng tư</Link><Link href="/reports">Báo cáo</Link></div></footer>
    <AppNavigation mobile />
  </div>;
}
