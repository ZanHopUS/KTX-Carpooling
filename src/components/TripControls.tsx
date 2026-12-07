'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { updateTripStatusAction } from '@/app/(main)/trips/[id]/chat/actions';
import type { TripStatus } from '@/types/database';
export default function TripControls({tripId,status}:{tripId:string;status:TripStatus}) {
  const [error,setError]=useState(''); const [pending,start]=useTransition(); const router=useRouter();
  function update(next:TripStatus) {
    if(next==='CANCELLED' && !window.confirm('Hủy chuyến đi này? Hành khách sẽ nhận được thông báo.')) return;
    start(async()=>{setError('');try {const result=await updateTripStatusAction(tripId,next);if(result.error)setError(result.error);else router.refresh();}catch{setError('Không thể cập nhật. Vui lòng thử lại.');}});
  }
  return <div className="space-y-2"><div className="flex flex-wrap gap-2">
    {status==='ACCEPTED' && <button className="btn btn-primary" disabled={pending} onClick={()=>update('IN_PROGRESS')}>Bắt đầu chuyến</button>}
    {status==='IN_PROGRESS' && <button className="btn btn-primary" disabled={pending} onClick={()=>update('COMPLETED')}>Hoàn thành chuyến</button>}
    {['OPEN','ACCEPTED','IN_PROGRESS'].includes(status) && <button className="btn btn-secondary" disabled={pending} onClick={()=>update('CANCELLED')}>Hủy chuyến</button>}
    </div>{error && <p role="alert" className="text-sm text-red-700">{error}</p>}</div>;
}
