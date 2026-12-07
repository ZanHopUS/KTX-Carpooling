import Link from 'next/link';
import {requireSession} from '@/lib/session';
export default async function AdminLayout({children}:{children:React.ReactNode}){
  await requireSession({admin:true});
  return <div className="min-h-screen bg-slate-50 pb-12"><nav aria-label="Quản trị" className="mb-8 flex flex-wrap gap-4 border-b bg-white p-4 text-sm">{[['/admin','Tổng quan'],['/admin/verifications','Xác minh'],['/admin/users','Người dùng'],['/admin/trips','Chuyến đi'],['/admin/reports','Báo cáo'],['/admin/audit','Nhật ký'],['/profile','Về website']].map(([href,label])=><Link key={href} href={href} className="text-blue-700">{label}</Link>)}</nav>{children}</div>;
}
