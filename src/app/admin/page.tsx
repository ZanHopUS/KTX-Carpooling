import Link from 'next/link';
import {requireSession} from '@/lib/session';
import {PageShell,Card} from '@/components/PageShell';
export default async function AdminPage(){
  const {supabase}=await requireSession({admin:true});
  const results=await Promise.all(['profiles','trips','trip_reports','document_verifications'].map(table=>supabase.from(table).select('id',{count:'exact',head:true})));
  if(results.some(r=>r.error))throw new Error('Không tải được thống kê quản trị.');
  const links=[['users','Người dùng'],['trips','Chuyến đi'],['reports','Báo cáo sự cố'],['verifications','Hồ sơ xác minh']];
  return <PageShell title="Quản trị KTX Carpooling" description="Duyệt hồ sơ, theo dõi chuyến và xử lý các báo cáo từ sinh viên."><div className="grid gap-5 sm:grid-cols-2">{links.map(([path,label],i)=><Card key={path}><Link className="text-lg font-bold text-blue-700" href={'/admin/'+path}>{label} →</Link><p className="text-3xl font-bold">{results[i].count||0}</p></Card>)}</div></PageShell>;
}
