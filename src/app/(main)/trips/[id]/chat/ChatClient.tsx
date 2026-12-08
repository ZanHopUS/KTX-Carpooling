'use client';
import {useEffect,useRef,useState,useTransition} from 'react';
import Link from 'next/link';
import Avatar from '@/components/Avatar';
import {createClient} from '@/utils/supabase/client';
import type {Trip,Message,UserProfile} from '@/types/database';
import {sendMessageAction,submitRatingAction} from './actions';
import TripControls from '@/components/TripControls';
function mergeMessages(previous:Message[],incoming:Message[]){
  const map=new Map(previous.map(m=>[m.id,m]));for(const m of incoming)map.set(m.id,m);
  return [...map.values()].sort((a,b)=>a.created_at.localeCompare(b.created_at)||a.id.localeCompare(b.id));
}
export default function ChatClient({trip,currentUser,otherUser,initialMessages,rated=false}:{trip:Trip;currentUser:UserProfile;otherUser:UserProfile;initialMessages:Message[];rated?:boolean}){
  const [messages,setMessages]=useState(initialMessages),[input,setInput]=useState(''),[error,setError]=useState(''),[connection,setConnection]=useState('Đang kết nối…');
  const [pending,start]=useTransition();const [score,setScore]=useState(5),[comment,setComment]=useState(''),[ratingDone,setRatingDone]=useState(rated);
  const bottom=useRef<HTMLDivElement>(null);
  const writable=['ACCEPTED','IN_PROGRESS','COMPLETED'].includes(trip.status);
  useEffect(()=>{bottom.current?.scrollIntoView({block:'nearest'});},[messages]);
  useEffect(()=>{
    const supabase=createClient();let disposed=false;let syncing=false;let postgresReady=false;
    async function sync(){
      if(syncing)return;syncing=true;
      const {data,error:readError}=await supabase.from('messages').select('*').eq('trip_id',trip.id).order('created_at',{ascending:false}).limit(200);
      if(!disposed){if(readError)setConnection('Mất kết nối. Đang thử lại…');else setMessages(prev=>mergeMessages(prev,(data||[]).reverse()));}
      syncing=false;
    }
    let channel:ReturnType<typeof supabase.channel>|undefined;
    async function connect(){
      const {data:{session},error:sessionError}=await supabase.auth.getSession();
      if(disposed)return;
      if(sessionError||!session){setConnection('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');return;}
      // Bind the user's JWT before joining; a connected anonymous channel can
      // otherwise report SUBSCRIBED while RLS filters out every message.
      await supabase.realtime.setAuth(session.access_token);
      if(disposed)return;
      channel=supabase.channel('trip:'+trip.id).on('system',{},payload=>{
        if(disposed||payload.extension!=='postgres_changes')return;
        postgresReady=payload.status==='ok';
        setConnection(postgresReady?'Đã kết nối trực tiếp':'Đang kết nối lại; tự kiểm tra tin mới…');
        if(postgresReady)void sync();
      }).on('postgres_changes',{event:'INSERT',schema:'public',table:'messages',filter:'trip_id=eq.'+trip.id},payload=>{
      if(!disposed)setMessages(prev=>mergeMessages(prev,[payload.new as Message]));
    }).subscribe(status=>{
      if(disposed)return;
      if(status!=='SUBSCRIBED')postgresReady=false;
      setConnection(status==='SUBSCRIBED'&&postgresReady?'Đã kết nối trực tiếp':'Đang kết nối lại; tự kiểm tra tin mới…');
      if(status==='SUBSCRIBED')void sync();
      });
    }
    void connect().catch(()=>{if(!disposed)setConnection('Đang kết nối lại; tự kiểm tra tin mới…');});
    void sync();
    const timer=window.setInterval(()=>void sync(),15000);
    const onOnline=()=>void sync();window.addEventListener('online',onOnline);
    return ()=>{disposed=true;window.clearInterval(timer);window.removeEventListener('online',onOnline);if(channel)void supabase.removeChannel(channel);};
  },[trip.id]);
  function send(content:string){
    if(!content.trim()||pending)return;
    start(async()=>{setError('');try{const result=await sendMessageAction(trip.id,content);if(result.error)setError(result.error);else if(result.message){setMessages(prev=>mergeMessages(prev,[result.message as Message]));setInput('');}}catch{setError('Không gửi được tin nhắn. Nội dung của bạn vẫn được giữ lại.');}});
  }
  return <div className="space-y-4"><header className="surface-card space-y-4"><Link className="text-xs text-blue-700" href={'/trips/'+trip.id}>← Chi tiết chuyến</Link><div className="flex items-center gap-4"><Avatar name={otherUser.full_name} size={48}/><div><h1 className="text-xl font-bold">Trò chuyện với {otherUser.full_name}</h1><p className="mt-2 text-xs text-slate-600" role="status">{connection}</p></div></div></header>
    {currentUser.id===trip.driver_id&&<TripControls tripId={trip.id} status={trip.status}/>}
    {error&&<p role="alert" className="rounded-xl bg-red-50 p-3 text-red-700">{error}</p>}
    <div role="log" aria-label="Tin nhắn chuyến đi" aria-live="polite" className="chat-messages h-96 space-y-3 overflow-y-auto rounded-3xl border bg-white p-4">
      {!messages.length&&<p className="text-center text-sm text-slate-500">Trao đổi điểm đón và đặc điểm xe tại đây.</p>}
      {messages.map(m=><div key={m.id} className={'flex '+(m.sender_id===currentUser.id?'justify-end':'justify-start')}><div className={'max-w-[85%] rounded-2xl px-4 py-2 '+(m.sender_id===currentUser.id?'bg-blue-600 text-white':'bg-slate-100 text-slate-900')}><p className="whitespace-pre-wrap break-words text-sm">{m.content}</p><time className="text-[10px] opacity-75">{new Date(m.created_at).toLocaleTimeString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit'})}</time></div></div>)}
      <div ref={bottom}/>
    </div>
    {writable?<><div className="flex flex-wrap gap-2">{['Tôi đã đến điểm đón.','Mình sẽ trễ khoảng 5 phút.'].map(text=><button key={text} disabled={pending} className="btn btn-secondary" onClick={()=>send(text)}>{text}</button>)}</div>
    <form onSubmit={e=>{e.preventDefault();send(input);}} className="flex items-end gap-2"><label className="field-label min-w-0 flex-1">Tin nhắn<input className="field" value={input} onChange={e=>setInput(e.target.value)} maxLength={2000} required/></label><button className="btn btn-primary" disabled={pending||!input.trim()}>Gửi</button></form></>:<p className="text-sm text-slate-600">Chuyến đã kết thúc hoặc bị hủy. Bạn vẫn có thể đọc tin nhắn.</p>}
    {trip.status==='COMPLETED'&&<section className="rounded-3xl border bg-white p-5 space-y-3"><h2 className="font-bold">Đánh giá chuyến đi</h2>{ratingDone?<p role="status">Bạn đã gửi đánh giá. Cảm ơn bạn!</p>:<form onSubmit={e=>{e.preventDefault();start(async()=>{setError('');try{const result=await submitRatingAction(trip.id,otherUser.id,score,comment);if(result.error)setError(result.error);else setRatingDone(true);}catch{setError('Không lưu được đánh giá. Vui lòng thử lại.');}});}} className="space-y-3"><label className="field-label">Số sao<select className="field" value={score} onChange={e=>setScore(Number(e.target.value))}>{[5,4,3,2,1].map(n=><option key={n} value={n}>{n} sao</option>)}</select></label><label className="field-label">Nhận xét<textarea className="field" value={comment} onChange={e=>setComment(e.target.value)} maxLength={1000}/></label><button className="btn btn-primary" disabled={pending}>Gửi đánh giá</button></form>}</section>}
  </div>;
}
