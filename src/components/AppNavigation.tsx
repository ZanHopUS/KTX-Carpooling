'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Icon, { type IconName } from './Icon';
const links: { href: string; label: string; icon: IconName }[] = [
  { href: '/dashboard', label: 'Tổng quan', icon: 'grid' },
  { href: '/trips', label: 'Tìm chuyến', icon: 'search' },
  { href: '/trips/create', label: 'Đăng chuyến', icon: 'plus' },
  { href: '/requests', label: 'Yêu cầu', icon: 'chat' },
  { href: '/history', label: 'Chuyến của tôi', icon: 'route' },
  { href: '/notifications', label: 'Thông báo', icon: 'bell' },
];
export default function AppNavigation({ mobile = false, admin = false }: { mobile?: boolean; admin?: boolean }) {
  const pathname = usePathname();
  const items = admin ? ['/admin|Tổng quan', '/admin/verifications|Xác minh', '/admin/users|Người dùng', '/admin/trips|Chuyến đi', '/admin/reports|Báo cáo', '/admin/audit|Nhật ký', '/profile|Về website'].map(item => { const [href, label] = item.split('|'); return { href, label, icon: 'grid' as IconName }; }) : mobile ? [links[0], links[1], links[3], { href: '/profile', label: 'Hồ sơ', icon: 'user' as IconName }] : links;
  return <nav aria-label={admin ? 'Quản trị' : mobile ? 'Điều hướng di động' : 'Điều hướng chính'} className={mobile ? 'mobile-navigation' : 'app-navigation'}>{items.map(item => {
    const active = pathname === item.href ||
      (item.href === '/profile' && pathname.startsWith('/profile/')) ||
      (item.href === '/trips' && pathname.startsWith('/trips/') && !pathname.startsWith('/trips/create')) ||
      (admin && item.href !== '/admin' && pathname.startsWith(item.href + '/'));
    return <Link key={item.href} href={item.href} aria-current={active ? 'page' : undefined} className={active ? 'is-active' : ''}><Icon name={item.icon} size={mobile ? 21 : 17} /><span>{item.label}</span></Link>;
  })}</nav>;
}
