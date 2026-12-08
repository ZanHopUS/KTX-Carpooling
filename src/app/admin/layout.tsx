import Link from 'next/link';
import { requireSession } from '@/lib/session';
import AppNavigation from '@/components/AppNavigation';
import Icon from '@/components/Icon';
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireSession({ admin: true });
  return <div className="admin-shell"><header className="admin-header"><Link href="/admin" className="brand"><Icon name="shield" /><span>KTX Carpooling<small>KHÔNG GIAN QUẢN TRỊ</small></span></Link><AppNavigation admin /></header><main className="py-8">{children}</main></div>;
}
