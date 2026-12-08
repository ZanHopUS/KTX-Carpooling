'use client';
import Avatar from '@/components/Avatar';
import {useState,useTransition} from 'react';
import {useRouter} from 'next/navigation';
import Link from 'next/link';
import type {Trip} from '@/types/database';
import {rankTrips} from '@/lib/matching';
import {DORM_AREAS,DORM_BUILDINGS} from '@/utils/constants';
import type {TripRouteOption} from '@/lib/routeCatalog';
import {formatVND} from '@/lib/pricing';
import {localDate} from '@/lib/domain';
import {useHydrated} from '@/lib/useHydrated';
type Filters={date:string;time:string;university:string;dormArea:string;campus:string;q:string};
export default function TripsSearchClient({initialTrips,filters,catalog,page,total}:{initialTrips:Trip[];filters:Filters;catalog:TripRouteOption[];page:number;total:number}){
  const [draft,setDraft]=useState(filters),[intent,setIntent]=useState(''),[error,setError]=useState('');const [pending,start]=useTransition();const router=useRouter();
  const hydrated=useHydrated();
  const schools=[...new Map(catalog.map(r=>[r.university,{id:r.university,name:r.universityName}])).values()];
  const campuses=[...new Set(catalog.filter(r=>r.university===draft.university&&r.pickupArea===draft.dormArea).map(r=>r.campus))];
  const results=rankTrips(initialTrips,{date:filters.date,pickup_time:filters.time,passenger_university:filters.university,passenger_campus:filters.campus||undefined,dorm_area:filters.dormArea});
  const url=(target:number)=>'/trips?'+new URLSearchParams({...filters,page:String(target)}).toString();
  function submit(e:React.FormEvent){e.preventDefault();const params=new URLSearchParams({...draft,page:'1'});start(()=>router.push('/trips?'+params.toString()));}
  async function parse(){setError('');start(async()=>{try{const response=await fetch('/api/ai/search',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({query:intent})});const data=await response.json();if(!response.ok){setError(data.error||'Không phân tích được câu tìm kiếm.');return;}const parsed=data.intent;setDraft(prev=>{
        const dormArea = parsed.pickup_building ? (Object.entries(DORM_BUILDINGS).find(([,buildings])=>(buildings as readonly string[]).includes(parsed.pickup_building))?.[0] || prev.dormArea) : prev.dormArea;
        const university = schools.some(s=>s.id===parsed.destination_school) ? parsed.destination_school : prev.university;
        return {...prev,date:parsed.date||prev.date,time:parsed.pickup_time||prev.time,dormArea,university,campus:university!==prev.university||dormArea!==prev.dormArea?'':prev.campus,q:parsed.pickup_building||prev.q};
      });}catch{setError('Không phân tích được câu tìm kiếm. Bạn có thể chọn bộ lọc bên dưới.');}});}
  return <div className="space-y-6"><header className="page-heading flex flex-wrap justify-between gap-4"><div><span className="eyebrow">TÌM BẠN ĐỒNG HÀNH</span><h1 className="text-2xl font-extrabold">Tìm chuyến đi học</h1><p className="mt-2 text-sm text-slate-600">Chọn trường, cơ sở và giờ đón trong khoảng 5 phút.</p></div><Link href="/trips/create" className="btn btn-primary">Đăng chuyến</Link></header>
    <section className="surface-card space-y-5">
      <div className="flex flex-wrap items-end gap-3"><label className="field-label min-w-0 flex-1">Mô tả nhu cầu bằng tiếng Việt<input className="field" disabled={!hydrated||pending} value={intent} onChange={e=>setIntent(e.target.value)} maxLength={500} placeholder="Mai đi HCMUS lúc 7 giờ, đón ở B2"/></label><button className="btn btn-secondary" disabled={pending||!intent.trim()} onClick={parse}>Điền bộ lọc</button></div><p className="text-xs text-slate-500">Kiểm tra và điều chỉnh bộ lọc sau khi phân tích, rồi bấm Tìm chuyến.</p>
      {error&&<p role="alert" className="text-sm text-red-700">{error}</p>}
      <form onSubmit={submit}><fieldset disabled={!hydrated||pending} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <label className="field-label">Ngày đi<input className="field" type="date" min={localDate()} value={draft.date} required onChange={e=>setDraft(prev=>({...prev,date:e.target.value}))}/></label>
        <label className="field-label">Giờ đón<input className="field" type="time" value={draft.time} required onChange={e=>setDraft(prev=>({...prev,time:e.target.value}))}/></label>
        <label className="field-label">Khu KTX<select aria-label="Khu KTX" className="field" value={draft.dormArea} onChange={e=>setDraft(prev=>({...prev,dormArea:e.target.value,campus:''}))}>{DORM_AREAS.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
        <label className="field-label">Trường<select aria-label="Trường" className="field" value={draft.university} onChange={e=>setDraft(prev=>({...prev,university:e.target.value,campus:''}))}>{schools.map(u=><option key={u.id} value={u.id}>{u.name}</option>)}</select></label>
        <label className="field-label">Cơ sở<select aria-label="Cơ sở" className="field" value={draft.campus} onChange={e=>setDraft(prev=>({...prev,campus:e.target.value}))}><option value="">Tất cả cơ sở</option>{campuses.map(c=><option key={c} value={c}>{c}</option>)}</select></label>
        <label className="field-label">Điểm đón<input className="field" value={draft.q} maxLength={100} onChange={e=>setDraft(prev=>({...prev,q:e.target.value}))}/></label>
        <button className="btn btn-primary" disabled={pending}>{pending?'Đang tìm…':'Tìm chuyến'}</button>
      </fieldset></form>
    </section>
    <p role="status" className="text-sm text-slate-600">{total} chuyến phù hợp · Trang {page}. Xếp hạng theo độ phù hợp trong trang.</p>
    {!results.length&&<div className="rounded-3xl border border-dashed bg-white p-10 text-center text-slate-600">Chưa tìm thấy chuyến phù hợp. Thử giờ đón hoặc cơ sở khác.</div>}
    <div className="grid gap-5 md:grid-cols-2">{results.map(({trip,match_score})=><article key={trip.id} className="surface-card space-y-4"><div className="flex flex-wrap justify-between gap-2"><h2 className="font-bold">{trip.pickup_point} → {trip.destination_university}</h2><span className="text-xs text-blue-700">Phù hợp {match_score}/100</span></div><p className="text-sm text-slate-600">{trip.destination_campus}</p><p className="font-semibold">{trip.date} · {trip.pickup_time} · {formatVND(trip.suggested_price)}</p><p className="flex flex-wrap items-center gap-2 text-xs text-slate-500"><Avatar name={trip.driver?.full_name || 'Sinh viên'} size={32}/>{trip.driver?.full_name} · {trip.driver?.dorm_card_verified==='VERIFIED'?'Đã xác minh KTX':'Chưa xác minh'} · {trip.driver?.rating.toFixed(1)||'0.0'} sao</p><Link className="btn btn-primary" href={'/trips/'+trip.id}>Xem chuyến</Link></article>)}</div>
    <nav aria-label="Phân trang" className="flex gap-3">{page>1&&<Link className="btn btn-secondary" href={url(page-1)}>← Trang trước</Link>}{page*20<total&&<Link className="btn btn-secondary" href={url(page+1)}>Trang sau →</Link>}</nav>
  </div>;
}
